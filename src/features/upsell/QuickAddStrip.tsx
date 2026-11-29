import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { MenuProduct } from '../../api/types';
import { PressableScale } from '../../motion';
import { formatSar } from '../../util/money';
import { useTheme } from '../../theme/theme';

export interface QuickAddStripProps {
  title: string;
  products: MenuProduct[];
  onAdd: (product: MenuProduct) => void;
}

/**
 * A horizontal strip of one-tap items — the "add a drink or a sauce?" upsell on
 * the cart. Each card is a single tap: the product name, its price, and a `+`.
 * `selectQuickAddProducts` only ever offers items that need no choices, so
 * there is no options screen in the way.
 *
 * Presentational only: the screen that owns it adds to the cart and shows the
 * confirmation. Renders nothing when there is nothing to suggest, so an
 * exhausted or unflagged menu leaves no empty heading behind.
 */
export function QuickAddStrip({ title, products, onAdd }: QuickAddStripProps): React.JSX.Element | null {
  const theme = useTheme();

  if (products.length === 0) {
    return null;
  }

  return (
    <View style={{ marginTop: 4 }}>
      <Text style={{ color: theme.colors.text, fontWeight: '800', fontSize: 15, marginBottom: 8, paddingHorizontal: 2 }}>
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
        {products.map((product) => (
          <PressableScale
            key={product.id}
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name}, ${formatSar(product.priceMinor)}`}
            onPress={() => onAdd(product)}
            style={{
              width: 150,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: 12,
            }}
          >
            <View>
              <Text numberOfLines={2} style={{ color: theme.colors.text, fontWeight: '700', minHeight: 38 }}>
                {product.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>{formatSar(product.priceMinor)}</Text>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: theme.colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: theme.colors.onPrimary, fontSize: 18, fontWeight: '800' }}>+</Text>
                </View>
              </View>
            </View>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}
