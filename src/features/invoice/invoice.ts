/**
 * Invoice line construction — pure, no React Native, so the arithmetic is
 * unit-tested in plain Node (the same discipline as the cart reducer).
 *
 * This turns the local cart into the rows an itemised breakdown shows:
 * "2 × Broasted Chicken", its add-ons underneath, and the line's display total.
 * It is **display only** — like the cart's `estimatedTotalMinor`. The payable
 * total, discount, delivery fee and VAT are the server's to decide
 * (`/pricing/quote`); the `InvoiceBreakdown` component shows those server
 * figures beneath these lines. These rows never feed a payment.
 */

import { Cart, CartLine } from '../../cart/cart';

export interface InvoiceLine {
  key: string;
  name: string;
  quantity: number;
  addonNames: string[];
  unitPriceMinor: number;
  lineTotalMinor: number;
}

/** The display total for a single cart line. */
export function cartLineTotalMinor(line: CartLine): number {
  return line.unitPriceMinor * line.quantity;
}

/** Build the itemised invoice rows from the cart, in cart order. */
export function buildInvoiceLines(cart: Cart): InvoiceLine[] {
  return cart.lines.map((line) => ({
    key: line.key,
    name: line.productName,
    quantity: line.quantity,
    addonNames: [...line.addonNames],
    unitPriceMinor: line.unitPriceMinor,
    lineTotalMinor: cartLineTotalMinor(line),
  }));
}

/** Sum of every line's display total — the items subtotal before any discount. */
export function invoiceItemsSubtotalMinor(cart: Cart): number {
  return cart.lines.reduce((sum, line) => sum + cartLineTotalMinor(line), 0);
}
