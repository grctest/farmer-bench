import type { GameActionView } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Flower cull tray]]
/** One flower lot as the storage slice publishes it, narrowed for the tray. */
export interface FlowerCullLot {
  readonly lotId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit?: string;
  readonly flowerGrade?: string | null;
  readonly grade?: string | null;
}

/** One market quote row, as `context.marketPrices` publishes it. */
export interface FlowerCullPrice {
  readonly productId: string;
  readonly priceCents: number;
  readonly unit?: string;
}

/** One past disposal posting that carries a cost for a lot. */
export interface FlowerDisposalRecord {
  readonly lotId: string;
  readonly costCents: number;
}

/** One cull-tray row: the lot, its bunches and whatever cost is published. */
export interface FlowerCullRow {
  readonly lotId: string;
  readonly productId: string;
  readonly bunches: number;
  readonly unit: string;
  readonly valueCents?: number;
  readonly disposalCostCents?: number;
}

/**
 * Effective sale grade for a flower lot: the persisted flower stamp wins over
 * the generic lot grade, mirroring the engine's cull reader.
 */
export function flowerSaleGrade(lot: {
  readonly flowerGrade?: string | null;
  readonly grade?: string | null;
}): string | null {
  return lot.flowerGrade ?? lot.grade ?? null;
}

/** Cull lots as tray rows, one per lot, sorted by lot id. */
export function flowerCullRows(
  lots: readonly FlowerCullLot[],
  prices: readonly FlowerCullPrice[] = [],
  disposals: readonly FlowerDisposalRecord[] = [],
): readonly FlowerCullRow[] {
  const priceByProduct = new Map(
    prices.map((price) => [price.productId, price]),
  );
  const disposalByLot = new Map(
    disposals.map((record) => [record.lotId, record.costCents]),
  );
  return lots
    .filter((lot) => flowerSaleGrade(lot) === 'cull')
    .map((lot) => {
      const price = priceByProduct.get(lot.productId);
      const valueCents =
        price === undefined
          ? undefined
          : Math.round(price.priceCents * lot.quantity);
      const disposalCostCents = disposalByLot.get(lot.lotId);
      return {
        lotId: lot.lotId,
        productId: lot.productId,
        bunches: lot.quantity,
        unit: lot.unit ?? price?.unit ?? 'bunch',
        ...(valueCents === undefined ? {} : { valueCents }),
        ...(disposalCostCents === undefined ? {} : { disposalCostCents }),
      };
    })
    .sort((left, right) => left.lotId.localeCompare(right.lotId));
}

/**
 * Disposal costs already carried by ledger postings. The engine memo is
 * `Flower disposal: <product> (<lotId>)` and the cost is the `losses` debit,
 * so the tray never invents a per-bunch rate.
 */
export function flowerDisposalRecords(
  postings: readonly {
    readonly memo: string;
    readonly entries: readonly {
      readonly accountId: string;
      readonly direction: string;
      readonly amountCents: number;
    }[];
  }[],
): readonly FlowerDisposalRecord[] {
  const byLot = new Map<string, number>();
  for (const posting of postings) {
    const match = /^Flower disposal: .+ \(([^)]+)\)$/.exec(posting.memo);
    const lotId = match?.[1];
    if (lotId === undefined) continue;
    const costCents = posting.entries
      .filter(
        (entry) => entry.accountId === 'losses' && entry.direction === 'debit',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
    if (costCents > 0) byLot.set(lotId, costCents);
  }
  return [...byLot].map(([lotId, costCents]) => ({ lotId, costCents }));
}

const CULL_ACTION = /cull|dispose|sell|direct/i;
const LOT_TARGET_KEY = /^(lot_id|lotId|inventory_lot_id)$/;
const PRODUCT_TARGET_KEY =
  /^(product|product_id|productId|crop|crop_id|cropId)$/;

/**
 * Cull, disposal and sale actions that can act on a flower lot, available
 * ones first. Actions that target no lot and are not the waste outlet are
 * dropped, so a livestock cull never appears on a bunch tray.
 */
export function flowerCullActions(
  actions: readonly GameActionView[],
): readonly GameActionView[] {
  return actions
    .filter((action) =>
      CULL_ACTION.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    )
    .filter(
      (action) =>
        action.propertyKeys.some(
          (key) => LOT_TARGET_KEY.test(key) || PRODUCT_TARGET_KEY.test(key),
        ) ||
        /waste|dispos|compost/i.test(`${action.toolName} ${action.label}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
}

/** Prefill the lot and product keys an action schema actually declares. */
export function flowerCullActionPrefill(
  action: GameActionView,
  lot: { readonly lotId: string; readonly productId: string },
): Record<string, unknown> {
  const prefill: Record<string, unknown> = {};
  const lotKey = action.propertyKeys.find((key) => LOT_TARGET_KEY.test(key));
  if (lotKey !== undefined) prefill[lotKey] = lot.lotId;
  const productKey = action.propertyKeys.find((key) =>
    PRODUCT_TARGET_KEY.test(key),
  );
  if (productKey !== undefined) prefill[productKey] = lot.productId;
  return prefill;
}
