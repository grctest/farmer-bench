import type { InboxEntryView } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Input price split]]
/** Where an input price row's numbers come from, never inferred. */
export type InputPriceSource = 'catalog base' | 'tool readout';

/** One input's published price split; terms the source did not publish stay absent. */
export interface InputPriceSplitRow {
  readonly productId: string;
  readonly name?: string;
  readonly unit?: string;
  readonly basePriceCents?: number;
  readonly quoteCents?: number;
  readonly marketMovePct?: number;
  readonly betaCommodity?: number;
  readonly betaEnergy?: number;
  readonly energyMovePct?: number;
  readonly supplyFactor?: number;
  readonly supplierFactor?: number;
  readonly source: InputPriceSource;
}

/** The catalog fields the split needs; the list price is the base. */
export interface InputPriceCatalogRow {
  readonly productId: string;
  readonly name?: string;
  readonly unit?: string;
  readonly basePriceCents?: number;
}

const INPUT_MARKET_TOOL = /^get_input_market$/;

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Per-input split assembled only from published values: catalog base prices,
 * overlaid by the bounded primitive details of an input-market inbox readout.
 * A beta, factor or quote appears only when the readout published it.
 */
export function inputPriceSplitRows(
  catalog: readonly InputPriceCatalogRow[],
  inbox: readonly InboxEntryView[] | undefined,
): InputPriceSplitRow[] {
  const rows = new Map<string, InputPriceSplitRow>();
  for (const row of catalog) {
    rows.set(row.productId, {
      productId: row.productId,
      ...(row.name === undefined ? {} : { name: row.name }),
      ...(row.unit === undefined ? {} : { unit: row.unit }),
      ...(row.basePriceCents === undefined
        ? {}
        : { basePriceCents: row.basePriceCents }),
      source: 'catalog base',
    });
  }
  for (const entry of inbox ?? []) {
    if (!INPUT_MARKET_TOOL.test(entry.tool) || entry.details === undefined) {
      continue;
    }
    const details = entry.details;
    const productId = text(details['productId']);
    const quoteCents = finiteNumber(details['unitPriceCents']);
    if (productId === undefined || quoteCents === undefined) continue;
    const previous = rows.get(productId);
    const basePriceCents =
      finiteNumber(details['basePriceCents']) ?? previous?.basePriceCents;
    const marketMovePct = finiteNumber(details['commodityMovePct']);
    const betaCommodity = finiteNumber(details['betaCommodity']);
    const betaEnergy = finiteNumber(details['betaEnergy']);
    const energyMovePct = finiteNumber(details['energyMovePct']);
    const supplyFactor = finiteNumber(details['priceMultiplier']);
    const supplierFactor = finiteNumber(
      details['supplierStandingPriceMultiplier'],
    );
    rows.set(productId, {
      productId,
      ...(previous?.name === undefined ? {} : { name: previous.name }),
      ...(previous?.unit === undefined ? {} : { unit: previous.unit }),
      ...(basePriceCents === undefined ? {} : { basePriceCents }),
      quoteCents,
      ...(marketMovePct === undefined ? {} : { marketMovePct }),
      ...(betaCommodity === undefined ? {} : { betaCommodity }),
      ...(betaEnergy === undefined ? {} : { betaEnergy }),
      ...(energyMovePct === undefined ? {} : { energyMovePct }),
      ...(supplyFactor === undefined ? {} : { supplyFactor }),
      ...(supplierFactor === undefined ? {} : { supplierFactor }),
      source: 'tool readout',
    });
  }
  return [...rows.values()];
}
