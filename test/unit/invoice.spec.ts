import type { Cart } from '../../src/cart/cart';
import {
  buildInvoiceLines,
  cartLineTotalMinor,
  invoiceItemsSubtotalMinor,
} from '../../src/features/invoice/invoice';

const cart: Cart = {
  branchId: 'b1',
  lines: [
    { key: 'p1', productId: 'p1', productName: 'Broasted Chicken', unitPriceMinor: 3500, quantity: 2, addonIds: [], addonNames: [] },
    {
      key: 'p2|a1',
      productId: 'p2',
      productName: 'Zinger',
      unitPriceMinor: 2500,
      quantity: 1,
      addonIds: ['a1'],
      addonNames: ['Extra garlic'],
    },
  ],
};

describe('invoice lines', () => {
  it('a line total is quantity × unit price', () => {
    expect(cartLineTotalMinor(cart.lines[0]!)).toBe(7000);
    expect(cartLineTotalMinor(cart.lines[1]!)).toBe(2500);
  });

  it('builds one row per cart line, in order, carrying add-on names', () => {
    const lines = buildInvoiceLines(cart);
    expect(lines).toHaveLength(2);
    expect(lines[0]!).toEqual({
      key: 'p1',
      name: 'Broasted Chicken',
      quantity: 2,
      addonNames: [],
      unitPriceMinor: 3500,
      lineTotalMinor: 7000,
    });
    expect(lines[1]!.addonNames).toEqual(['Extra garlic']);
    expect(lines[1]!.lineTotalMinor).toBe(2500);
  });

  it('copies add-on names rather than sharing the array reference', () => {
    const lines = buildInvoiceLines(cart);
    expect(lines[1]!.addonNames).not.toBe(cart.lines[1]!.addonNames);
  });

  it('sums every line into the items subtotal', () => {
    expect(invoiceItemsSubtotalMinor(cart)).toBe(9500);
  });

  it('is empty for an empty cart', () => {
    expect(buildInvoiceLines({ branchId: null, lines: [] })).toEqual([]);
    expect(invoiceItemsSubtotalMinor({ branchId: null, lines: [] })).toBe(0);
  });
});
