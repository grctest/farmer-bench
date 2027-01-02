/** Unit-aware sale routing for crop lots that reach `sell_product`. */

import marketsCatalog from '../../catalog/data/markets/markets.json' with {
  type: 'json',
};
import { rootAwareSaleRedirect } from '../../engine/application-constraints.ts';
import { channelSaleUnit } from '../../engine/direct-channels.ts';
import { isFlowerCropId } from '../../engine/flower-contract.ts';
import { persistedFlowerSaleGrade } from '../../engine/flower-quality.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { contractSaleMode } from '../../engine/timing-curves.ts';

// @lat: [[marketing-channels#Marketing channels#Unit-aware crop sale routing#Crop sale redirect]]
/** Redirect payload for a harvest lot, including the lot the caller named. */
export interface CropSaleRedirect {
  readonly code: 'OK' | 'NO_SUCH_LOT';
  readonly product: string;
  readonly reason: string;
  readonly redirect: readonly string[];
  readonly lotId?: string;
  readonly unit?: string;
  /** Recommended direct channel when the redirect fans out to `sell_direct`. */
  readonly channel?: string;
}

/** The market fields this router reads; the JSON catalog carries them per row. */
interface RedirectChannel {
  readonly channel_type: string;
  readonly crop_ids: readonly string[];
  readonly capacity_unit?: string | null;
  readonly unit_by_crop?: Readonly<Record<string, string>> | null;
}

function channels(): readonly RedirectChannel[] {
  return marketsCatalog.channels as unknown as readonly RedirectChannel[];
}

function channelAccepts(
  channel: RedirectChannel,
  product: string,
  unit: string | undefined,
): boolean {
  if (!channel.crop_ids.includes('*') && !channel.crop_ids.includes(product)) {
    return false;
  }
  // A declared unit is a real condition on the lot: do not advertise a
  // channel that would refuse it. An undeclared unit keeps the legacy
  // any-unit behaviour.
  const declared =
    channel.unit_by_crop?.[product] !== undefined ||
    channel.capacity_unit !== undefined;
  return (
    unit === undefined ||
    !declared ||
    channelSaleUnit(channel, product) === unit
  );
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
  const units = [...new Set(lots.map((lot) => lot.unit))];
  if (named === undefined && units.length > 1) {
    return {
      code: 'OK',
      product,
      reason:
        'crop lots mix bushel and non-bushel units; use sell_spot for bushel grain and sell_direct for weight-unit lots',
      redirect: ['sell_spot', 'sell_direct'],
    };
  }
  const unit = named?.unit ?? lots[0]?.unit;
  // A flower bunch lot cannot enter `sell_spot`: the ornamental gate rejects
  // it with NON_BUSHEL_LOT. Route the redirect to the two outlets that price
  // bunches instead, and name the cull channel when the lot is only cull.
  if (unit === 'bunch' && isFlowerCropId(product)) {
    const bunchLots =
      named === undefined
        ? lots.filter((lot) => lot.unit === 'bunch')
        : [named];
    const cullOnly =
      bunchLots.length > 0 &&
      bunchLots.every((lot) => persistedFlowerSaleGrade(lot) === 'cull');
    return {
      code: 'OK',
      product,
      reason: cullOnly
        ? 'cull flower bunches sell through sell_direct on the flower_cull channel'
        : 'flower bunches sell through settle_florist_demand or sell_direct',
      redirect: cullOnly
        ? ['sell_direct']
        : ['settle_florist_demand', 'sell_direct'],
      ...(cullOnly ? { channel: 'flower_cull' } : {}),
      ...(named === undefined ? {} : { lotId: named.id }),
      ...(unit === undefined ? {} : { unit }),
    };
  }
  const bushelOnly = lots.length > 0 && lots.every((lot) => lot.unit === 'bu');
  const rootRedirect =
    unit === undefined ? null : rootAwareSaleRedirect(product, unit);
  const rows = channels();
  const directAccepted = rows.some(
    (channel) =>
      (channel.channel_type === 'direct' ||
        channel.channel_type === 'contract') &&
      channelAccepts(channel, product, unit),
  );
  // A contract buyer can price a crop with no direct outlet (sugar beet at
  // the co-op); the redirect names that tool instead of a dead sell_direct.
  const contractAccepted = rows.some((channel) =>
    channelAccepts(channel, product, unit),
  );
  const saleTools = directAccepted
    ? ['sell_direct']
    : contractAccepted
      ? ['sign_marketing_contract']
      : [];
  // A strict-contract crop (e.g. potato/pumpkin) refuses spot and direct
  // without a signed open buyer (`NO_CONTRACT`), so the redirect must name the
  // enabling contract tool first instead of routing to a dead sale.
  const needsContract = contractSaleMode(product, false) === 'no_contract';
  const contractLead = needsContract ? ['sign_marketing_contract'] : [];
  return {
    code: 'OK',
    product,
    reason: 'crop products are sold through the crop-sale tools',
    redirect:
      rootRedirect === null
        ? bushelOnly
          ? [...contractLead, 'sell_spot', 'settle_elevator']
          : [...contractLead, 'sell_spot', ...saleTools]
        : [...contractLead, ...rootRedirect, ...saleTools],
    ...(named === undefined ? {} : { lotId: named.id }),
    ...(unit === undefined ? {} : { unit }),
  };
}
