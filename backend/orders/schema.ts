import { z } from "zod";

export const checkout = z.strictObject({
  items: z
    .array(
      z.strictObject({
        productId: z.int().positive().max(2147483647),
        quantity: z.int().min(1).max(99),
      }),
    )
    .min(1)
    .max(50)
    .refine(
      (items) => new Set(items.map((i) => i.productId)).size === items.length,
    ),
});

export type Checkout = z.infer<typeof checkout>;
