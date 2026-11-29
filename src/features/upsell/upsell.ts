/**
 * Quick-add selection — pure, no React Native, so it is unit-tested in Node.
 *
 * The cart offers an "add something quick" strip: a drink, a sauce, a side you
 * tap once and it is in. Which items appear is the **owner's decision**: each
 * product carries an `isUpsell` marketing flag, set per product in the admin
 * panel, and the backend sends it on the menu.
 *
 * Two constraints survive that flag, both deliberate:
 *
 *   - **Only one-tap-able items can appear.** An item that needs a size or a
 *     required modifier cannot be a complete order line in one tap, so it is
 *     left out even if flagged. Flag drinks, sauces and sides — not a
 *     "build-your-own box".
 *   - **A pre-flag backend still works.** If the menu omits `isUpsell` entirely
 *     (an older server), there is nothing to read, so the strip falls back to
 *     any one-tap-able item, cheapest first. Once the backend sends the flag —
 *     even with every product `false` — the owner is in control and an
 *     unflagged menu correctly shows nothing.
 *
 * Items are surfaced cheapest-first, name as a stable tiebreak so the strip does
 * not reshuffle between renders.
 */

import type { Menu, MenuProduct } from '../../api/types';
import type { Cart } from '../../cart/cart';

/** Default cap on how many quick-add items to show, so the strip stays short. */
export const QUICK_ADD_LIMIT = 10;

/**
 * Whether a product can be added in a single tap — no variant choice, no
 * required modifier group, and currently available.
 */
export function isOneTapProduct(product: MenuProduct): boolean {
  if (product.isAvailable === false) {
    return false;
  }
  const needsVariantChoice = product.variants.length > 1;
  const needsModifierChoice = product.modifierGroups.some(
    (group) => group.isRequired || group.minSelections > 0,
  );
  return !needsVariantChoice && !needsModifierChoice;
}

/** Whether the menu carries the `isUpsell` flag at all (a new-enough backend). */
export function menuHasUpsellFlag(menu: Menu): boolean {
  return menu.categories.some((category) =>
    category.products.some((product) => product.isUpsell !== undefined),
  );
}

/**
 * Pick the quick-add candidates for a cart. Owner-flagged (`isUpsell`) one-tap
 * items not already in the cart, cheapest first — or, when the backend does not
 * send the flag at all, any one-tap item as a fallback.
 */
export function selectQuickAddProducts(menu: Menu, cart: Cart, max: number = QUICK_ADD_LIMIT): MenuProduct[] {
  const inCart = new Set(cart.lines.map((line) => line.productId));
  const hasFlag = menuHasUpsellFlag(menu);
  const seen = new Set<string>();
  const candidates: MenuProduct[] = [];

  for (const category of menu.categories) {
    for (const product of category.products) {
      if (inCart.has(product.id) || seen.has(product.id) || !isOneTapProduct(product)) {
        continue;
      }
      if (hasFlag && product.isUpsell !== true) {
        continue;
      }
      seen.add(product.id);
      candidates.push(product);
    }
  }

  candidates.sort((a, b) => a.priceMinor - b.priceMinor || a.name.localeCompare(b.name));
  return candidates.slice(0, Math.max(0, max));
}
