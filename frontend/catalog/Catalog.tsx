import { useState } from "react";
import type { CatalogState } from "./useCatalog";
import type { Cart } from "../cart/useCart";
import { maxQuantity } from "../cart/model";
import { Cover } from "../Cover";
import { usd } from "../money";

type Props = Pick<Cart, "bag" | "change"> & { catalog: CatalogState };


export function Catalog({ catalog, bag, change }: Props) {
  const { products, status, refresh } = catalog;
  const [genre, filter] = useState("All");
  return (
    <main>
      <h1>
        Record store<span>.</span>
      </h1>
      <nav>
        {["All", ...new Set(products.map((p) => p.genre))].map((g) => (
          <button key={g} aria-pressed={genre === g} onClick={() => filter(g)}>
            {g}
          </button>
        ))}
      </nav>
      {status === "offline" ? (
        <button onClick={refresh}>Catalog unavailable · Retry</button>
      ) : (
        !products.length &&
        (status === "loading" ? "Loading records…" : "No records available.")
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
                  disabled={!p.stock || bag[p.id] >= maxQuantity(p)}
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
  );
}
