import { useState, type RefObject } from "react";
import { placeOrder, OrderError, type Receipt } from "../api";
import type { Cart } from "./useCart";
import { maxQuantity } from "./model";
import { Cover } from "../Cover";
import { usd } from "../money";

type Props = {
  dialog: RefObject<HTMLDialogElement | null>;
  cart: Cart;
  refresh: () => Promise<void>;
};
export function CartDialog({ dialog, cart, refresh }: Props) {
  const { lines, bag, count, total } = cart;
  const [order, setOrder] = useState<Receipt>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function change(id: number, quantity: number) {
    setError("");
    cart.change(id, quantity);
  }
  async function checkout() {
    setBusy(true);
    setError("");
    try {
      setOrder(await placeOrder(cart.items));
      cart.clear();
    } catch (e) {
      setError(
        e instanceof OrderError
          ? e.message
          : "Unable to confirm your order. Check your connection.",
      );
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      onClose={() => {
        setOrder(undefined);
        setError("");
      }}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
    >
      <div className="row">
        <h2>{order ? "Order confirmed" : "Your bag (" + count + ")"}</h2>
        <button
          disabled={busy}
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
      </div>
      {order ? (
        <p>
          Thank you! Your order of {usd(order.total)} has been placed.
          <br />
          <br />
          Order ID
          <br />
          {order.id}
        </p>
      ) : !count ? (
        <p>Your bag is empty.</p>
      ) : (
        <>
          {lines.map((p) => (
            <div className="line" key={p.id}>
              <Cover p={p} />
              <div>
                <b>{p.title}</b>
                <p>{usd(p.price * bag[p.id])}</p>
                <button
                  disabled={busy || bag[p.id] <= 1}
                  onClick={() => change(p.id, bag[p.id] - 1)}
                >
                  −
                </button>{" "}
                {bag[p.id]}{" "}
                <button
                  disabled={busy || bag[p.id] >= maxQuantity(p)}
                  onClick={() => change(p.id, bag[p.id] + 1)}
                >
                  +
                </button>
                <button disabled={busy} onClick={() => change(p.id, 0)}>
                  Remove
                </button>
                {bag[p.id] > p.stock && <p>Available: {p.stock}</p>}
              </div>
            </div>
          ))}
          <p className="row">
            Subtotal <span>{usd(total)}</span>
          </p>
          <p className="row">
            Shipping <span>Free</span>
          </p>
          <h2 className="row">
            Total <span>{usd(total)}</span>
          </h2>
          <p role="alert">{error}</p>
          <button
            className="dark place"
            disabled={busy || !cart.canCheckout}
            onClick={checkout}
          >
            {busy ? "Placing order…" : "Place order →"}
          </button>
        </>
      )}
    </dialog>
  );
}
