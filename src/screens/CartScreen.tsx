import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { Menu, MenuProduct } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { useCart } from '../cart/CartProvider';
import { estimatedTotalMinor } from '../cart/cart';
import { useOrderMode } from '../order/OrderModeProvider';
import { Card, LinkButton, PrimaryButton, Screen } from '../components/ui';
import { QuickAddStrip } from '../features/upsell/QuickAddStrip';
import { selectQuickAddProducts } from '../features/upsell/upsell';
import { useAsync } from '../hooks/useAsync';
import { EmptyState, PressableScale, QuantityStepper, Toast } from '../motion';
import { RootStackParamList } from '../navigation/types';
import { formatSar } from '../util/money';
import { useTheme } from '../theme/theme';

/** The cart: adjust quantities, remove, quick-add a drink/sauce, and go to checkout. */
export function CartScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Cart'>): React.JSX.Element {
  const theme = useTheme();
  const { api } = useAuth();
  const { cart, count, dispatch } = useCart();
  const { mode } = useOrderMode();
  const [added, setAdded] = useState<string | null>(null);

  // The branch menu, for the quick-add strip. Resolves null when the cart has
  // no branch, so the hook runs unconditionally (rules of hooks) even though
  // the empty-cart path renders before the list.
  const menu = useAsync<Menu | null>(
    () => (cart.branchId ? api.menu(cart.branchId) : Promise.resolve(null)),
    [cart.branchId],
  );
  const quickAdd = menu.data ? selectQuickAddProducts(menu.data, cart) : [];

  const addQuick = (product: MenuProduct): void => {
    if (!cart.branchId) {
      return;
    }
    dispatch({
      type: 'ADD',
      branchId: cart.branchId,
      line: {
        productId: product.id,
        productName: product.name,
        unitPriceMinor: product.priceMinor,
        addonIds: [],
        addonNames: [],
      },
    });
    setAdded(product.name);
  };

  if (count === 0) {
    return (
      <Screen title="Your cart" onBack={() => navigation.goBack()}>
        <EmptyState
          glyph="🛍️"
          title="Your cart is empty"
          message="Add something from the menu to get started."
          actionLabel="Browse menu"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  return (
    <Screen title="Your cart" subtitle={`${count} item${count === 1 ? '' : 's'}`} onBack={() => navigation.goBack()}>
      <Toast visible={!!added} message={`${added ?? ''} added`} tone="success" onHide={() => setAdded(null)} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 24, gap: 10 }}>
        {cart.lines.map((line) => (
          <Card key={line.key}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '800' }}>{line.productName}</Text>
                {line.addonNames.length > 0 ? (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 13, marginTop: 2 }}>
                    {line.addonNames.map((a) => `+ ${a}`).join('  ')}
                  </Text>
                ) : null}
                <Text style={{ color: theme.colors.textMuted, ...theme.type.caption, marginTop: 2 }}>
                  {formatSar(line.unitPriceMinor)} each
                </Text>
                <Text style={{ color: theme.colors.primary, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                  {formatSar(line.unitPriceMinor * line.quantity)}
                </Text>
              </View>
              <QuantityStepper
                value={line.quantity}
                onChange={(q) => dispatch({ type: 'SET_QTY', key: line.key, quantity: q })}
                min={0}
              />
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, marginTop: 12, paddingTop: 10 }}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Remove ${line.productName}`}
                onPress={() => dispatch({ type: 'REMOVE', key: line.key })}
              >
                <Text style={{ color: theme.colors.danger, fontWeight: '700', fontSize: 14 }}>Remove</Text>
              </PressableScale>
            </View>
          </Card>
        ))}

        {/* 1-tap upsell: drinks, sauces, sides the owner marked (isUpsell). */}
        <QuickAddStrip title="Add something to your order" products={quickAdd} onAdd={addQuick} />

        <LinkButton label="+ Add more items" onPress={() => navigation.goBack()} style={{ alignSelf: 'center', marginTop: 4 }} />
      </ScrollView>

      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.surface }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 15 }}>Estimated subtotal</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '800', fontSize: 16 }}>{formatSar(estimatedTotalMinor(cart))}</Text>
        </View>
        <Text style={{ color: theme.colors.textMuted, ...theme.type.caption, marginBottom: 12 }}>
          Final total, VAT and any delivery fee are confirmed at checkout.
        </Text>
        <PrimaryButton label="Checkout" onPress={() => navigation.navigate('Checkout', { type: mode })} />
      </View>
    </Screen>
  );
}
