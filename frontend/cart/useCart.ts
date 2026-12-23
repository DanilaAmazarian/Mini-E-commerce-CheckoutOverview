import { useState, useEffect } from "react";
import type { Product } from "../api";
import { summarize, type Bag } from "./model";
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

export function useCart(products: Product[]) {
  const [bag, setBag] = useState(readBag);
  useEffect(() => {
    try {
      localStorage.setItem("side-b", JSON.stringify(bag));
    } catch {
      /* Storage may be disabled. */
    }
  }, [bag]);

  function change(id: number, quantity: number) {
    setBag((previous) => {
      const next = { ...previous };
      if (quantity === 0) delete next[id];
      else next[id] = quantity;
      return next;
    });
  }
  function clear() {
    setBag({});
  }
  return { ...summarize(products, bag), bag, change, clear };
}
export type Cart = ReturnType<typeof useCart>;
