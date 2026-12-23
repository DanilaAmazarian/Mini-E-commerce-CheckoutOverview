import { useState, useEffect, useCallback } from "react";
import { fetchProducts, type Product } from "../api";

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">(
    "loading",
  );
  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      setProducts(await fetchProducts());
      setStatus("ready");
    } catch {
      setStatus("offline");
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { products, status, refresh };
}
export type CatalogState = ReturnType<typeof useCatalog>;
