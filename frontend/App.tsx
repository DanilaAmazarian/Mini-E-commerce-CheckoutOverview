import { useRef } from "react";
import { useCatalog } from "./catalog/useCatalog";
import { Catalog } from "./catalog/Catalog";
import { useCart } from "./cart/useCart";
import { CartDialog } from "./cart/CartDialog";
export function App() {

  const catalog = useCatalog();
  const cart = useCart(catalog.products);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <header>
        <b>
          <span className="record" /> Side B
        </b>
        <button
          className="dark"
          onClick={() => {
            dialog.current?.showModal();
          }}
        >
          Bag　{cart.count}
        </button>
      </header>

      <Catalog catalog={catalog} bag={cart.bag} change={cart.change} />
      <CartDialog dialog={dialog} cart={cart} refresh={catalog.refresh} />
    </>
  );
}
