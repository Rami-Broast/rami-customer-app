import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import type { MenuProduct, PriceQuote } from '../../src/api/types';
import { InvoiceBreakdown } from '../../src/features/invoice/InvoiceBreakdown';
import type { InvoiceLine } from '../../src/features/invoice/invoice';
import { QuickAddStrip } from '../../src/features/upsell/QuickAddStrip';

// These components need no safe-area frame; rendering them directly avoids
// SafeAreaProvider deferring its children until it has layout metrics (which
// never arrive in the test renderer).
const wrap = (ui: React.ReactElement) => render(ui);

const lines: InvoiceLine[] = [
  { key: 'p1', name: 'Broasted Chicken', quantity: 2, addonNames: [], unitPriceMinor: 3500, lineTotalMinor: 7000 },
  { key: 'p2', name: 'Zinger', quantity: 1, addonNames: ['Extra garlic'], unitPriceMinor: 2500, lineTotalMinor: 2500 },
];

const quote: PriceQuote = {
  currency: 'SAR',
  subtotalMinor: 9500,
  discountMinor: 500,
  deliveryFeeMinor: 1000,
  taxableBaseMinor: 9000,
  vatMinor: 1350,
  totalMinor: 10000,
  vatRate: '0.15',
};

describe('InvoiceBreakdown (mount)', () => {
  it('shows items while the quote is still loading', () => {
    const { getByText } = wrap(<InvoiceBreakdown lines={lines} quote={null} loading />);
    expect(getByText(/Broasted Chicken/)).toBeTruthy();
    expect(getByText('+ Extra garlic')).toBeTruthy();
  });

  it('shows the server totals, with VAT called out as included (not additive)', () => {
    const { getByText, queryByText } = wrap(<InvoiceBreakdown lines={lines} quote={quote} />);
    expect(getByText('Subtotal')).toBeTruthy();
    expect(getByText('Discount')).toBeTruthy();
    expect(getByText('Delivery')).toBeTruthy();
    expect(getByText('Total')).toBeTruthy();
    expect(queryByText('VAT')).toBeNull();
    expect(getByText(/Includes VAT/)).toBeTruthy();
  });

  it('renders error and loading states without throwing', () => {
    expect(() => wrap(<InvoiceBreakdown lines={lines} quote={null} />).unmount()).not.toThrow();
    expect(() =>
      wrap(
        <InvoiceBreakdown lines={lines} quote={null} error={{ message: 'nope' } as never} onRetry={() => undefined} />,
      ).unmount(),
    ).not.toThrow();
  });
});

describe('QuickAddStrip (mount)', () => {
  const products: MenuProduct[] = [
    {
      id: 'drink',
      name: 'Cola',
      nameAr: null,
      description: null,
      imageUrl: null,
      priceMinor: 500,
      taxClass: 'standard',
      isAvailable: true,
      variants: [],
      modifierGroups: [],
    },
  ];

  it('renders a card per product and adds on tap', () => {
    const onAdd = jest.fn();
    const { getByLabelText } = wrap(<QuickAddStrip title="Add something" products={products} onAdd={onAdd} />);
    fireEvent.press(getByLabelText(/Add Cola/));
    expect(onAdd).toHaveBeenCalledWith(products[0]);
  });

  it('renders nothing when there is nothing to suggest', () => {
    const { toJSON } = wrap(<QuickAddStrip title="Add something" products={[]} onAdd={() => undefined} />);
    expect(toJSON()).toBeNull();
  });
});
