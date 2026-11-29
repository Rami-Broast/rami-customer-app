import React from 'react';
import { Text, View } from 'react-native';

import { ApiError } from '../../api/http';
import type { PriceQuote } from '../../api/types';
import { Card } from '../../components/ui';
import { ErrorState, Skeleton } from '../../motion';
import { formatSar } from '../../util/money';
import { useTheme } from '../../theme/theme';
import type { InvoiceLine } from './invoice';

export interface InvoiceBreakdownProps {
  lines: InvoiceLine[];
  quote: PriceQuote | null;
  loading?: boolean;
  error?: ApiError | null;
  onRetry?: () => void;
}

/**
 * The itemised invoice shown at checkout: what you are buying, then what it
 * costs.
 *
 *   1. **Items** — one row per cart line ("2 × Broasted Chicken"), its add-ons
 *      beneath, and the line's display total, from the local cart so they
 *      render instantly while the quote loads.
 *   2. **Totals** — subtotal, discount, delivery and the final total, from the
 *      **server quote**. The app never computes a payable amount.
 *
 * Prices are VAT-inclusive, so VAT is shown as "included in the total", never
 * as an additive row — a VAT line level with subtotal and delivery reads as
 * "+ VAT" and overstates the bill by the whole of the tax. Mirrors the admin
 * `OrderBreakdown` and the POS report so one order reads the same everywhere.
 */
export function InvoiceBreakdown({ lines, quote, loading, error, onRetry }: InvoiceBreakdownProps): React.JSX.Element {
  const theme = useTheme();

  const totalRow = (label: string, value: string, opts?: { bold?: boolean; save?: boolean }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
      <Text
        style={{
          color: theme.colors.text,
          fontWeight: opts?.bold ? '800' : '400',
          fontSize: opts?.bold ? 17 : 15,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: opts?.save ? theme.colors.success : theme.colors.text,
          fontWeight: opts?.bold ? '800' : '600',
          fontSize: opts?.bold ? 17 : 15,
        }}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <Card>
      <Text style={{ color: theme.colors.text, fontWeight: '800', fontSize: 16, marginBottom: 14 }}>Order summary</Text>

      <View style={{ gap: 10, marginBottom: 12 }}>
        {lines.map((line) => (
          <View key={line.key} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: theme.colors.text, fontWeight: '600', fontSize: 15 }}>
                <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>{line.quantity}×</Text> {line.name}
              </Text>
              {line.addonNames.length > 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 13, marginTop: 2 }}>
                  {line.addonNames.map((a) => `+ ${a}`).join('  ')}
                </Text>
              ) : null}
            </View>
            <Text style={{ color: theme.colors.text, fontWeight: '600', fontSize: 15 }}>{formatSar(line.lineTotalMinor)}</Text>
          </View>
        ))}
      </View>

      <View style={{ height: 1, backgroundColor: theme.colors.border, marginBottom: 12 }} />

      {loading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={16} />
          <Skeleton width="70%" height={16} />
          <Skeleton width="50%" height={20} />
        </View>
      ) : error ? (
        <ErrorState title="Couldn’t price your order" message={error.message} actionLabel="Retry" onAction={onRetry} />
      ) : quote ? (
        <>
          {totalRow('Subtotal', formatSar(quote.subtotalMinor))}
          {quote.discountMinor > 0 ? totalRow('Discount', `− ${formatSar(quote.discountMinor)}`, { save: true }) : null}
          {quote.deliveryFeeMinor > 0 ? totalRow('Delivery', formatSar(quote.deliveryFeeMinor)) : null}
          <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 8 }} />
          {totalRow('Total', formatSar(quote.totalMinor), { bold: true })}
          <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 4 }}>
            Includes VAT {formatSar(quote.vatMinor)} — prices are VAT-inclusive, so this is already in the total.
          </Text>
        </>
      ) : null}
    </Card>
  );
}
