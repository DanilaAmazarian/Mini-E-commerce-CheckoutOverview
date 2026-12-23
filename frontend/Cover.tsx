import type { Product } from "./api";
export function Cover({ p }: { p: Product }) {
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
