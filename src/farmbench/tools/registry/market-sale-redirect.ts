/** Unit-aware sale routing for crop lots that reach `sell_product`. */

import { rootAwareSaleRedirect } from '../../engine/application-constraints.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[marketing-channels#Marketing channels#Unit-aware crop sale routing#Crop sale redirect]]
/** Redirect payload for a harvest lot, including the lot the caller named. */
export interface CropSaleRedirect {
  readonly code: 'OK' | 'NO_SUCH_LOT';
  readonly product: string;
  readonly reason: string;
  readonly redirect: readonly string[];
  readonly lotId?: string;
  readonly unit?: string;
}

/**
 * Route a crop product to sale tools that can actually accept its unit.
 * Bushel grain can reach the elevator; weight-unit lots (roots, hay, produce)
 * must use spot or direct channels because `haul_load` refuses non-`bu` lots.
 */
export function cropSaleRedirectFor(
  state: FarmState,
  product: string,
  lotId?: string,
): CropSaleRedirect {
  const lots = state.inventory.filter((lot) => lot.productId === product);
  const named =
    lotId === undefined ? undefined : lots.find((lot) => lot.id === lotId);
  if (lotId !== undefined && named === undefined) {
    return {
      code: 'NO_SUCH_LOT',
      product,
      reason: 'no inventory lot with this id for the requested product',
      redirect: ['sell_spot', 'sell_direct'],
      lotId,
    };
  }
  const unit = named?.unit ?? lots[0]?.unit;
  const bushelOnly = lots.length > 0 && lots.every((lot) => lot.unit === 'bu');
  const rootRedirect =
    unit === undefined ? null : rootAwareSaleRedirect(product, unit);
  return {
    code: 'OK',
    product,
    reason: 'crop products are sold through the crop-sale tools',
    redirect:
      rootRedirect === null
        ? bushelOnly
          ? ['sell_spot', 'settle_elevator']
          : ['sell_spot', 'sell_direct']
        : [...rootRedirect, 'sell_direct'],
    ...(named === undefined ? {} : { lotId: named.id }),
    ...(unit === undefined ? {} : { unit }),
  };
}
