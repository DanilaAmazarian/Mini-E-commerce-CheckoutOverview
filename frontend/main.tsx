import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import type { Product, Order } from "@prisma/client";
import "./style.css";

type Bag = Record<number, number>;

function readBag(): Bag {
  try {
    const data = JSON.parse(localStorage.getItem("side-b") || "{}");
    return Object.fromEntries(
      Object.entries(data).filter(
        ([, q]) =>
          typeof q === "number" && Number.isInteger(q) && q > 0 && q <= 99,
      ),
    ) as Bag;
  } catch {
    return {};
  }
}
const usd = (n: number) => "$" + (n / 100).toFixed(2);
function Cover({ p }: { p: Product }) {
  return (
    <div aria-hidden className={"cover c" + p.id}>
      <i />
      <strong>{p.title}</strong>
      <small>
        {p.artist}　/　SB–0{p.id}
      </small>
    </div>
  );
}
function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [genre, filter] = useState("All");
  const [bag, setBag] = useState(readBag);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [order, setOrder] = useState<Order>();
  const dialog = useRef<HTMLDialogElement>(null);
  async function refresh() {
    try {
      const r = await fetch("/api/products");
      if (!r.ok) throw Error();
      const rows: Product[] = await r.json();
      setProducts(rows);
      setBag((old) =>
        Object.fromEntries(
          rows.filter((p) => old[p.id]).map((p) => [p.id, old[p.id]]),
        ),
      );
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("side-b", JSON.stringify(bag));
    } catch {
      /* Storage may be disabled. */
    }
  }, [bag]);
  const lines = products.filter((p) => bag[p.id]);
  const total = lines.reduce((n, p) => n + bag[p.id] * p.price, 0);
  const count = lines.reduce((n, p) => n + bag[p.id], 0);
  function change(id: number, q: number) {
    setError("");
    setBag((old) => ({ ...old, [id]: q }));
  }
  async function checkout() {
    setBusy(true);
    setError("");
    try {
      const items = lines.map((p) => ({
        productId: p.id,
        quantity: bag[p.id],
      }));
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const body = await r.json();
      if (r.ok) {
        setOrder(body);
        setBag({});
      } else setError(body.error);
      await refresh();
    } catch {
      setError("Unable to confirm your order. Check your connection.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <b>
          <span className="record" /> Side B
        </b>
        <button
          className="dark"
          onClick={() => {
            setOrder(undefined);
            dialog.current?.showModal();
          }}
        >
          Bag　{count}
        </button>
      </header>
      <main>
        <h1>
          Record store<span>.</span>
        </h1>
        <nav>
          {["All", ...new Set(products.map((p) => p.genre))].map((g) => (
            <button
              key={g}
              aria-pressed={genre === g}
              onClick={() => filter(g)}
            >
              {g}
            </button>
          ))}
        </nav>
        {offline ? (
          <button onClick={refresh}>Catalog unavailable · Retry</button>
        ) : (
          !products.length && "Loading records…"
        )}
        <section>
          {products
            .filter((p) => genre === "All" || p.genre === genre)
            .map((p) => (
              <article key={p.id}>
                <Cover p={p} />
                <div className="row">
                  <h2>{p.title}</h2>
                  <b>{usd(p.price)}</b>
                </div>
                <div className="row">
                  <span>{p.artist}</span>
                  <button
                    disabled={!p.stock || bag[p.id] >= Math.min(99, p.stock)}
                    onClick={() => change(p.id, (bag[p.id] || 0) + 1)}
                  >
                    {!p.stock
                      ? "Sold out"
                      : bag[p.id]
                        ? "In bag (" + bag[p.id] + ") +"
                        : "+ Add"}
                  </button>
                </div>
              </article>
            ))}
        </section>
      </main>
      <dialog
        ref={dialog}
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
                    disabled={busy || bag[p.id] >= Math.min(99, p.stock)}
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
              disabled={busy || lines.some((p) => bag[p.id] > p.stock)}
              onClick={checkout}
            >
              {busy ? "Placing order…" : "Place order →"}
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

