import type { Menu, MenuModifierGroup, MenuProduct } from '../../src/api/types';
import type { Cart } from '../../src/cart/cart';
import { isOneTapProduct, menuHasUpsellFlag, selectQuickAddProducts } from '../../src/features/upsell/upsell';

function group(over: Partial<MenuModifierGroup>): MenuModifierGroup {
  return { id: 'g', name: 'Group', nameAr: null, minSelections: 0, maxSelections: 1, isRequired: false, addons: [], ...over };
}

function product(over: Partial<MenuProduct>): MenuProduct {
  return {
    id: 'p',
    name: 'Item',
    nameAr: null,
    description: null,
    imageUrl: null,
    priceMinor: 1000,
    taxClass: 'standard',
    isAvailable: true,
    variants: [],
    modifierGroups: [],
    ...over,
  };
}

function menu(products: MenuProduct[]): Menu {
  return {
    branch: { id: 'b1', name: 'Branch', nameAr: null },
    deliveryFeeMinor: 0,
    minOrderMinor: 0,
    categories: [{ id: 'c1', name: 'All', nameAr: null, imageUrl: null, products }],
  };
}

const emptyCart: Cart = { branchId: 'b1', lines: [] };

describe('isOneTapProduct', () => {
  it('is true for a plain, available item with no variants and no modifiers', () => {
    expect(isOneTapProduct(product({}))).toBe(true);
  });
  it('is false when the item is unavailable', () => {
    expect(isOneTapProduct(product({ isAvailable: false }))).toBe(false);
  });
  it('is true when a modifier group exists but is optional', () => {
    expect(isOneTapProduct(product({ modifierGroups: [group({ isRequired: false, minSelections: 0 })] }))).toBe(true);
  });
  it('is false when the item has more than one variant', () => {
    expect(
      isOneTapProduct(
        product({
          variants: [
            { id: 'v1', name: 'Can', priceMinor: 500, isDefault: true },
            { id: 'v2', name: 'Bottle', priceMinor: 800, isDefault: false },
          ],
        }),
      ),
    ).toBe(false);
  });
  it('is false when a modifier group is required or has a minimum', () => {
    expect(isOneTapProduct(product({ modifierGroups: [group({ isRequired: true })] }))).toBe(false);
    expect(isOneTapProduct(product({ modifierGroups: [group({ minSelections: 1 })] }))).toBe(false);
  });
});

describe('menuHasUpsellFlag', () => {
  it('is false when no product carries the flag (older backend)', () => {
    expect(menuHasUpsellFlag(menu([product({ id: 'a' }), product({ id: 'b' })]))).toBe(false);
  });
  it('is true as soon as any product carries it, even when false', () => {
    expect(menuHasUpsellFlag(menu([product({ id: 'a' }), product({ id: 'b', isUpsell: false })]))).toBe(true);
  });
});

describe('selectQuickAddProducts', () => {
  it('falls back to any one-tap item, cheapest first, when the flag is absent', () => {
    const result = selectQuickAddProducts(
      menu([
        product({ id: 'sauce', name: 'Garlic sauce', priceMinor: 300 }),
        product({ id: 'combo', name: 'Build-a-box', priceMinor: 100, modifierGroups: [group({ isRequired: true })] }),
        product({ id: 'drink', name: 'Cola', priceMinor: 500 }),
      ]),
      emptyCart,
    );
    expect(result.map((p) => p.id)).toEqual(['sauce', 'drink']);
  });

  it('offers only owner-flagged one-tap items when the flag is present', () => {
    const result = selectQuickAddProducts(
      menu([
        product({ id: 'drink', name: 'Cola', priceMinor: 500, isUpsell: true }),
        product({ id: 'sauce', name: 'Garlic sauce', priceMinor: 300, isUpsell: true }),
        product({ id: 'burger', name: 'Burger', priceMinor: 100, isUpsell: false }),
        product({ id: 'fries', name: 'Fries', priceMinor: 200 }),
      ]),
      emptyCart,
    );
    expect(result.map((p) => p.id)).toEqual(['sauce', 'drink']);
  });

  it('never surfaces a flagged item that still needs a choice', () => {
    const result = selectQuickAddProducts(
      menu([
        product({ id: 'combo', name: 'Box', priceMinor: 100, isUpsell: true, modifierGroups: [group({ isRequired: true })] }),
        product({ id: 'cola', name: 'Cola', priceMinor: 500, isUpsell: true }),
      ]),
      emptyCart,
    );
    expect(result.map((p) => p.id)).toEqual(['cola']);
  });

  it('shows nothing when the flag is present but the owner marked none', () => {
    expect(
      selectQuickAddProducts(menu([product({ id: 'a', isUpsell: false }), product({ id: 'b', isUpsell: false })]), emptyCart),
    ).toEqual([]);
  });

  it('excludes items already in the cart', () => {
    const cart: Cart = {
      branchId: 'b1',
      lines: [{ key: 'drink', productId: 'drink', productName: 'Cola', unitPriceMinor: 500, quantity: 1, addonIds: [], addonNames: [] }],
    };
    const result = selectQuickAddProducts(
      menu([product({ id: 'sauce', name: 'Garlic sauce', priceMinor: 300 }), product({ id: 'drink', name: 'Cola', priceMinor: 500 })]),
      cart,
    );
    expect(result.map((p) => p.id)).toEqual(['sauce']);
  });

  it('respects the max cap', () => {
    const many = Array.from({ length: 20 }, (_, i) => product({ id: `p${i}`, name: `P${i}`, priceMinor: i }));
    expect(selectQuickAddProducts(menu(many), emptyCart, 5)).toHaveLength(5);
  });
});
