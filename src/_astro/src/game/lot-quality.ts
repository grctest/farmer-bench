import { match } from 'ts-pattern';
import { money } from '@/lib/format';
import type { BuyerStandingView, SaleableLotView } from './desk-views';
import { toolCapabilityLabel } from './entity-label';

// @lat: [[web-client#Web client#Game logic#Lot quality readout]]
export type QualityTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface QualityLine {
  readonly label: string;
  readonly value: string;
  readonly reason?: string;
  readonly tone?: QualityTone;
}

export interface InspectionGauge {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly tone: 'default' | 'success' | 'warning' | 'danger';
  /** Names what the max is: an engine limit or a display scale. */
  readonly scale: string;
  readonly unit?: string;
  /** Published crop-safe band this reading is judged against, when one exists. */
  readonly safeBand?: string;
}

export interface BuyerComparisonRow {
  readonly counterpartyId: string;
  readonly band: string;
  readonly score: number;
  readonly priceMultiplier: number;
  readonly relativeMultiplier: number;
  /** Payment-terms multiplier the engine applies beside the price multiplier. */
  readonly termsMultiplier?: number;
  /** Net quote after both the buyer's price standing and its payment terms. */
  readonly netAfterTermsCents: number;
  /** Published cash penalty for a delivery miss at this buyer. */
  readonly deliveryMissPenaltyCents?: number;
  /** Terms-adjusted net less the delivery-miss penalty; the sort key. */
  readonly netAfterPenaltyCents: number;
  readonly netEstimateCents: number;
  readonly estimate: true;
}

/** Net quote × quantity, the labelled pre-ticket sale estimate. */
export function projectedSaleValueCents(lot: SaleableLotView): number {
  return Math.round(lot.netQuoteCentsPerUnit * lot.quantity);
}

const percent = (value: number): number => Math.round(value * 10_000) / 100;
const share = (value: number): string => `${percent(value)}%`;

/**
 * An engine id in player words: separators become spaces, each word is
 * capitalised and known abbreviations are spelled out. The raw id is never
 * the whole label.
 */
function humanizeId(id: string): string {
  return id
    .split(/[_\-.]+/)
    .filter((word) => word.length > 0)
    .map((word) =>
      word.toLowerCase() === 'id'
        ? 'ID'
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(' ');
}

/** Every quality factor behind a lot's quote, with a plain-language reason. */
export function lotQuality(
  lot: SaleableLotView,
  extra: {
    readonly daysHeld?: number;
    readonly currentDay?: number;
    readonly storage?: {
      readonly structureId?: string;
      readonly holdingWindowExceeded?: boolean;
      readonly siloHeatingRisk?: boolean;
    };
  } = {},
): QualityLine[] {
  const lines: QualityLine[] = [
    {
      label: 'Base price',
      value: `${money(lot.basePriceCentsPerUnit)}/${lot.unit}`,
    },
  ];
  if ((lot.gradeDiscountRate ?? 0) > 0) {
    lines.push({
      label: 'Grade discount',
      value: `-${share(lot.gradeDiscountRate ?? 0)}`,
      reason: lot.grade ?? 'ungraded',
      tone: 'warning',
    });
  }
  if (
    lot.buyerStandingMultiplier !== undefined &&
    lot.buyerStandingMultiplier !== 1
  ) {
    lines.push({
      label: 'Buyer standing',
      value: `×${Math.round(lot.buyerStandingMultiplier * 100) / 100}`,
      reason: 'standing adjusts the quote',
      tone: lot.buyerStandingMultiplier >= 1 ? 'success' : 'warning',
    });
  }
  lines.push({
    label: 'Net quote',
    value: `${money(lot.netQuoteCentsPerUnit)}/${lot.unit}`,
  });
  if (lot.spotQuoteCentsPerUnit !== undefined) {
    lines.push({
      label: 'Spot quote',
      value: `${money(lot.spotQuoteCentsPerUnit)}/${lot.unit}`,
      ...(lot.spotQuoteSource === undefined
        ? {}
        : {
            reason:
              lot.spotQuoteSource === 'lot-value'
                ? 'from the lot value'
                : 'from the market grade',
          }),
    });
  }
  if (lot.moisturePct !== null) {
    const moistureBandMax = lot.safeStorageMoistureMaxPct ?? 15;
    const moistureBandMin = lot.safeStorageMoistureMinPct ?? moistureBandMax;
    const bandLabel =
      moistureBandMin === moistureBandMax
        ? `${moistureBandMax}%`
        : `${moistureBandMin}-${moistureBandMax}%`;
    lines.push({
      label: 'Moisture',
      value: `${lot.moisturePct}%${
        lot.projectedMoisturePct === undefined ||
        lot.projectedMoisturePct === null
          ? ''
          : ` (projected ${lot.projectedMoisturePct}%)`
      }`,
      ...(lot.moisturePct > moistureBandMax
        ? {
            reason: `high moisture: dry or aerate to the ${bandLabel} safe band`,
            tone: 'warning' as const,
          }
        : lot.safeStorageMoistureMaxPct === undefined
          ? {}
          : { reason: `within the ${bandLabel} safe band` }),
    });
  }
  if (
    lot.moistureDiscountCents !== undefined &&
    lot.moistureDiscountCents !== null
  ) {
    lines.push({
      label: 'Moisture discount',
      value: `-${money(lot.moistureDiscountCents)}`,
      reason: 'shrink and drying',
      tone: 'warning',
    });
  }
  if (classFromProduct(lot.cropId) === 'grain') {
    lines.push(
      lot.proteinPct === undefined || lot.proteinPct === null
        ? {
            label: 'Protein',
            value: 'not published',
            reason:
              'the lot view carries no protein test; an untested lot is not zero',
            tone: 'muted',
          }
        : { label: 'Protein', value: `${lot.proteinPct}%` },
    );
  }
  if (
    lot.maltingProteinBandPct !== undefined &&
    lot.maltingProteinBandPct.length >= 2
  ) {
    lines.push({
      label: 'Malting band',
      value: `${lot.maltingProteinBandPct[0]}–${lot.maltingProteinBandPct[1]}%`,
      reason: 'barley protein band',
      tone: 'muted',
    });
  }
  const outlook = lot.cropQualityOutlook;
  if (outlook === undefined) {
    // No engine storage-quality overlay published for this lot.
  } else {
    if (outlook.projectedGerminationPct !== undefined) {
      const decay = outlook.germinationDecayPctPer30Days;
      lines.push({
        label: 'Germination',
        value: `${outlook.projectedGerminationPct}%${
          decay === undefined ? '' : ` · decays ${decay}%/30d`
        }`,
        reason: 'projected from stored quality',
        ...(outlook.projectedGerminationPct < 95
          ? { tone: 'warning' as const }
          : {}),
      });
    } else if (outlook.germinationDecayPctPer30Days !== undefined) {
      lines.push({
        label: 'Germination decay',
        value: `${outlook.germinationDecayPctPer30Days}%/30d`,
        reason: 'stored malting barley loses germination',
        tone: 'warning',
      });
    }
    if (outlook.potatoCellarRotSharePct !== undefined) {
      lines.push({
        label: 'Cellar rot',
        value: `${outlook.potatoCellarRotSharePct}%`,
        reason: 'potato holding window',
        tone: outlook.potatoCellarRotSharePct > 0 ? 'warning' : 'muted',
      });
    }
    if (outlook.sugarBeetStorability !== undefined) {
      lines.push({
        label: 'Storability',
        value: share(outlook.sugarBeetStorability),
        reason: 'sugar content and tare',
        tone: outlook.sugarBeetStorability < 0.75 ? 'warning' : 'muted',
      });
    }
  }
  if (
    outlook?.projectedGerminationPct === undefined &&
    lot.germinationPct !== undefined &&
    lot.germinationPct !== null
  ) {
    lines.push({
      label: 'Germination',
      value: `${lot.germinationPct}%`,
      tone: lot.germinationPct < 95 ? 'warning' : 'muted',
    });
  }
  if (lot.testWeightLbPerBu !== null) {
    const typical = lot.typicalTestWeightLbPerBu ?? null;
    lines.push({
      label: 'Test weight',
      value: `${lot.testWeightLbPerBu} lb/bu`,
      ...(typical === null
        ? { reason: 'catalog typical test weight not published' }
        : {
            reason: `catalog typical ${typical} lb/bu`,
            tone:
              lot.testWeightLbPerBu < typical * 0.9
                ? ('warning' as const)
                : ('muted' as const),
          }),
    });
  }
  if (lot.crackedGrainPct !== undefined && lot.crackedGrainPct !== null) {
    lines.push({
      label: 'Cracked grain',
      value: share(lot.crackedGrainPct),
      reason: 'elevator dockage',
      tone: 'warning',
    });
  }
  if ((lot.binMixingDockagePct ?? 0) > 0) {
    lines.push({
      label: 'Bin mixing',
      value: share(lot.binMixingDockagePct ?? 0),
      reason: 'lots of different quality were combined',
      tone: 'warning',
    });
  }
  if (lot.dockagePct !== undefined) {
    lines.push({
      label: 'Total dockage',
      value: share(lot.dockagePct),
      tone: 'warning',
    });
  }
  if (lot.stoneLoad !== undefined && lot.stoneLoad !== null) {
    lines.push({
      label: 'Stones',
      value: lot.stoneLoad === 0 ? 'none' : `${lot.stoneLoad} of 3`,
      reason: 'field stone load stamped at harvest',
      tone: lot.stoneLoad >= 2 ? 'warning' : 'muted',
    });
  }
  if (
    lot.stoneDockagePct !== undefined &&
    lot.stoneDockagePct !== null &&
    lot.stoneDockagePct > 0
  ) {
    lines.push({
      label: 'Stones dockage',
      value: `${Math.round(lot.stoneDockagePct * 10) / 10}%`,
      reason: 'stone bruise dockage priced at harvest',
      tone: 'warning',
    });
  }
  if (classFromProduct(lot.cropId) === 'grain') {
    lines.push(
      lot.mycotoxinRiskIndex === undefined || lot.mycotoxinRiskIndex === null
        ? {
            label: 'Mycotoxin risk',
            value: 'no test result',
            reason:
              'a clean lot and an untested lot both publish no index; ask for a test',
            tone: 'muted',
          }
        : {
            label: 'Mycotoxin risk',
            value: `${lot.mycotoxinRiskIndex} of 100`,
            reason: mycotoxinBandReason(lot.mycotoxinRiskIndex),
            tone: lot.mycotoxinRiskIndex >= 50 ? 'danger' : 'warning',
          },
    );
  } else if ((lot.mycotoxinRiskIndex ?? 0) > 0) {
    lines.push({
      label: 'Mycotoxin risk',
      value: `${lot.mycotoxinRiskIndex} of 100`,
      reason: mycotoxinBandReason(lot.mycotoxinRiskIndex ?? 0),
      tone: (lot.mycotoxinRiskIndex ?? 0) >= 50 ? 'danger' : 'warning',
    });
  }
  if (lot.donRiskPct !== undefined && lot.donRiskPct !== null) {
    lines.push({
      label: 'DON risk',
      value: `${lot.donRiskPct}%`,
      reason:
        lot.donRiskPct >= 5
          ? 'elevator may reject; test before delivery'
          : 'fusarium toxin risk stamped at harvest',
      tone: lot.donRiskPct >= 5 ? 'danger' : 'warning',
    });
  }
  if (lot.fusariumRejected === true) {
    lines.push({
      label: 'Fusarium',
      value: 'rejected',
      reason: 'the lot failed the fusarium gate at harvest',
      tone: 'danger',
    });
  }
  if (lot.sproutDamagePct !== undefined && lot.sproutDamagePct !== null) {
    lines.push({
      label: 'Sprout damage',
      value: `${lot.sproutDamagePct}%`,
      reason:
        lot.sproutDamagePct > 0
          ? 'wet-harvest sprouting; sale grade may be cut'
          : 'no sprouting detected at harvest',
      tone: lot.sproutDamagePct > 0 ? 'warning' : 'muted',
    });
  }
  if (lot.wetHoldingHours > 0) {
    const limit = lot.wetHoldingLimitHours;
    const remaining =
      limit === null ? undefined : Math.max(0, limit - lot.wetHoldingHours);
    lines.push({
      label: 'Wet holding',
      value: `${lot.wetHoldingHours}h${limit === null ? '' : ` / ${limit}h`}${
        extra.currentDay === undefined ? '' : ` (as of day ${extra.currentDay})`
      }`,
      ...(remaining === undefined
        ? { reason: 'days-to-risk not published' }
        : remaining === 0
          ? { reason: 'spoilage risk reached; dry or aerate now' }
          : { reason: `${remaining}h before spoilage risk` }),
      tone:
        limit !== null && lot.wetHoldingHours >= limit ? 'danger' : 'warning',
    });
  }
  if (lot.phiViolated) {
    lines.push({
      label: 'PHI',
      value: 'violated',
      reason: 'pre-harvest interval not met',
      tone: 'danger',
    });
  }
  if (lot.sampleGradeSuspected) {
    lines.push({
      label: 'Sample grade',
      value: 'suspected',
      reason: 'inspect before sale',
      tone: 'warning',
    });
  }
  if (lot.traceable === false) {
    lines.push({ label: 'Traceability', value: 'incomplete', tone: 'warning' });
  } else if (lot.provenanceLotId !== undefined) {
    lines.push({
      label: 'Provenance',
      value: humanizeId(lot.provenanceLotId),
      tone: 'muted',
    });
  }
  if (extra.storage?.structureId !== undefined) {
    lines.push({
      label: 'Storage',
      value: humanizeId(extra.storage.structureId),
      tone: 'muted',
    });
  }
  if (extra.storage?.holdingWindowExceeded === true) {
    lines.push({
      label: 'Holding window',
      value: 'exceeded',
      reason: 'dry or move the lot',
      tone: 'danger',
    });
  }
  if (extra.storage?.siloHeatingRisk === true) {
    lines.push({
      label: 'Bin heating',
      value: 'risk',
      reason: 'aerate the bin',
      tone: 'warning',
    });
  }
  if (extra.daysHeld !== undefined) {
    lines.push({
      label: 'Days held',
      value: String(extra.daysHeld),
      reason: 'quality ages in storage',
      tone: extra.daysHeld > 180 ? 'warning' : 'info',
    });
  }
  if (extra.currentDay !== undefined) {
    lines.push({
      label: 'Quote as of',
      value: `day ${lot.quoteDay ?? extra.currentDay}`,
      reason:
        lot.quoteAgeDays === undefined
          ? 'the quote is shown for this turn; its freshness is not published'
          : lot.quoteAgeDays === 0
            ? 'current with the day-close market'
            : `stale by ${lot.quoteAgeDays} day${lot.quoteAgeDays === 1 ? '' : 's'}`,
      tone:
        lot.quoteAgeDays !== undefined && lot.quoteAgeDays > 0
          ? 'warning'
          : 'muted',
    });
  }
  if (lot.priceSourceId !== undefined) {
    lines.push({
      label: 'Price source',
      value: humanizeId(lot.priceSourceId),
      tone: 'muted',
    });
  }
  lines.push({
    label: 'Enabling action',
    value: toolCapabilityLabel(lot.enablingTool),
    tone: 'muted',
  });
  if (lot.inspectionRecommended === true) {
    lines.push({
      label: 'Inspection',
      value: 'recommended',
      reason: 'the engine flagged this lot before sale',
      tone: 'warning',
    });
  }
  if (isFlowerLot(lot)) {
    if (lot.flowerGrade !== undefined && lot.flowerGrade !== null) {
      lines.push({
        label: 'Flower grade',
        value: lot.flowerGrade,
        reason: 'settlement flower grade persisted with the lot',
        tone: 'info',
      });
    }
    lines.push({
      label: 'Flower detail',
      value: 'not published',
      reason:
        'stem length, vase life and turgor are not on the saleable lot view',
      tone: 'muted',
    });
  }
  return lines;
}

function isFlowerLot(lot: SaleableLotView): boolean {
  return (
    /bunch|stem/i.test(lot.unit) ||
    /flower|tulip|rose|dahlia|lily/i.test(lot.cropId)
  );
}

export function mixingWarning(lot: SaleableLotView): string | undefined {
  const sharePct = lot.binMixingDockagePct ?? 0;
  if (sharePct <= 0) return undefined;
  const lostCents = Math.round(
    lot.quantity * sharePct * lot.netQuoteCentsPerUnit,
  );
  return `Bin mixing dockage ${share(sharePct)}: combining lots of different quality lowers the grade; about ${money(lostCents)} of this lot's quote is at risk.`;
}

const DISPLAY_SCALE = 'display scale';

/**
 * Inspection gauges for the values that have an honest scale. A gauge max is
 * either an engine limit (wet holding) or a display scale chosen to make the
 * reading comparable; a display scale is never an engine threshold.
 */
export function inspectionGauges(lot: SaleableLotView): InspectionGauge[] {
  const gauges: InspectionGauge[] = [];
  if (lot.wetHoldingHours > 0 && lot.wetHoldingLimitHours !== null) {
    gauges.push({
      label: 'Wet holding',
      value: lot.wetHoldingHours,
      max: lot.wetHoldingLimitHours,
      tone:
        lot.wetHoldingHours >= lot.wetHoldingLimitHours ? 'danger' : 'warning',
      scale: 'engine limit',
      unit: 'h',
    });
  }
  if (lot.moisturePct !== null) {
    const safeMax = lot.safeStorageMoistureMaxPct;
    const safeMin = lot.safeStorageMoistureMinPct ?? safeMax;
    gauges.push({
      label: 'Moisture',
      value: lot.moisturePct,
      max: 25,
      tone: lot.moisturePct > (safeMax ?? 15) ? 'warning' : 'success',
      scale: DISPLAY_SCALE,
      unit: '%',
      ...(safeMax === undefined
        ? {}
        : {
            safeBand:
              safeMin === safeMax ? `${safeMax}%` : `${safeMin}-${safeMax}%`,
          }),
    });
  }
  if (lot.testWeightLbPerBu !== null) {
    // The catalog's typical test weight is the display scale: a fixed
    // 60 lb/bu made oats, sunflower, canola and barley read as permanent
    // alarms even at their normal weight. Without a catalog value the gauge
    // falls back to the old scale and says so.
    const typical = lot.typicalTestWeightLbPerBu ?? null;
    const max = typical ?? 60;
    gauges.push({
      label: 'Test weight',
      value: lot.testWeightLbPerBu,
      max,
      tone: lot.testWeightLbPerBu < max * 0.9 ? 'warning' : 'success',
      scale: typical === null ? DISPLAY_SCALE : 'catalog typical',
      unit: ' lb/bu',
    });
  }
  if (lot.mycotoxinRiskIndex !== undefined && lot.mycotoxinRiskIndex !== null) {
    gauges.push({
      label: 'Mycotoxin index',
      value: lot.mycotoxinRiskIndex,
      max: 100,
      tone: lot.mycotoxinRiskIndex >= 50 ? 'danger' : 'warning',
      scale: 'index scale',
      unit: '/100',
    });
  }
  if (lot.dockagePct !== undefined) {
    gauges.push({
      label: 'Dockage',
      value: percent(lot.dockagePct),
      max: 10,
      tone: lot.dockagePct > 0.02 ? 'warning' : 'success',
      scale: DISPLAY_SCALE,
      unit: '%',
    });
  }
  return gauges;
}

/**
 * Net estimate per buyer for one lot. The standing multiplier differs between
 * buyers, so each net is the lot's net quote scaled by the buyer's multiplier
 * relative to the standing multiplier already in that quote. When the engine
 * publishes payment terms and a delivery-miss penalty they are applied too,
 * so the comparison is not standing-only.
 * Absent when the lot does not carry its standing multiplier.
 */
export function buyerComparison(
  lot: SaleableLotView,
  counterparties: BuyerStandingView['counterparties'],
): BuyerComparisonRow[] {
  const standing = lot.buyerStandingMultiplier;
  if (standing === undefined || standing <= 0) return [];
  return counterparties
    .map((buyer) => {
      const relativeMultiplier = buyer.priceMultiplier / standing;
      const netEstimateCents = Math.round(
        lot.netQuoteCentsPerUnit * relativeMultiplier,
      );
      const termsMultiplier =
        buyer.termsMultiplier === undefined ||
        !Number.isFinite(buyer.termsMultiplier) ||
        buyer.termsMultiplier <= 0
          ? undefined
          : buyer.termsMultiplier;
      const netAfterTermsCents = Math.round(
        netEstimateCents * (termsMultiplier ?? 1),
      );
      const deliveryMissPenaltyCents =
        buyer.deliveryMissPenaltyCents === undefined ||
        !Number.isFinite(buyer.deliveryMissPenaltyCents) ||
        buyer.deliveryMissPenaltyCents <= 0
          ? undefined
          : Math.round(buyer.deliveryMissPenaltyCents);
      return {
        counterpartyId: buyer.counterpartyId,
        band: buyer.band,
        score: buyer.score,
        priceMultiplier: buyer.priceMultiplier,
        relativeMultiplier,
        ...(termsMultiplier === undefined ? {} : { termsMultiplier }),
        netAfterTermsCents,
        ...(deliveryMissPenaltyCents === undefined
          ? {}
          : { deliveryMissPenaltyCents }),
        netAfterPenaltyCents:
          netAfterTermsCents - (deliveryMissPenaltyCents ?? 0),
        netEstimateCents,
        estimate: true as const,
      };
    })
    .sort(
      (a, b) =>
        b.netAfterPenaltyCents - a.netAfterPenaltyCents ||
        b.netEstimateCents - a.netEstimateCents,
    );
}

/** One storage lot's full quality and holding passport. */
export interface StorageLotPassport {
  readonly lotId: string;
  readonly productId: string;
  readonly rows: readonly QualityLine[];
  readonly flags: readonly string[];
}

/** Reads every projected storage-lot quality field into a passport. */
export function storageLotPassport(lot: {
  readonly lotId: string;
  readonly productId: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly storageStructureId?: string;
  readonly moisturePct?: number | null;
  readonly safeStorageMoistureMinPct?: number | null;
  readonly safeStorageMoistureMaxPct?: number | null;
  readonly grade?: string | null;
  readonly storability?: number | null;
  readonly storageLossPct?: number | null;
  readonly holdingTempC?: number | null;
  readonly holdingRhPct?: number | null;
  readonly ventilationOn?: boolean | null;
  readonly curingDays?: number | null;
  readonly elapsedHoldingDays?: number | null;
  readonly holdingWindowDays?: number | null;
  readonly holdingWindowExceeded?: boolean | null;
  readonly wetHoldingHours?: number | null;
  readonly mycotoxinRiskIndex?: number | null;
  readonly sampleGradeSuspected?: boolean | null;
  readonly siloHeatingRisk?: boolean | null;
  readonly sugarPct?: number | null;
  readonly tarePct?: number | null;
  readonly flowerGrade?: string | null;
  readonly vaseLifeDaysRemaining?: number | null;
  readonly turgorPct?: number | null;
  readonly damagePct?: number | null;
  readonly flowerUnit?: string;
  readonly fieldId?: string;
  readonly zoneId?: string;
  readonly cutNumber?: number;
  readonly pledged?: boolean;
  readonly payoffReady?: boolean;
  readonly lienReleased?: boolean;
}): StorageLotPassport {
  const rows: QualityLine[] = [];
  const flags: string[] = [];
  if (lot.pledged === true) {
    flags.push(lot.lienReleased === true ? 'lien released' : 'pledged');
  }
  if (lot.payoffReady === true) flags.push('payoff ready');
  const productClass = storedProductClass(lot.productId, lot.unit);
  const add = (
    label: string,
    value: string,
    tone?: QualityTone,
    reason?: string,
  ) => {
    rows.push({
      label,
      value,
      ...(tone === undefined ? {} : { tone }),
      ...(reason === undefined ? {} : { reason }),
    });
  };
  if (lot.quantity !== undefined) {
    add(
      'Quantity',
      `${lot.quantity}${lot.unit === undefined ? '' : ` ${lot.unit}`}`,
    );
  }
  if (lot.storageStructureId !== undefined) {
    add('In structure', humanizeId(lot.storageStructureId));
  }
  if (lot.fieldId !== undefined) {
    add('Field', lot.fieldId);
  }
  if (lot.zoneId !== undefined) {
    add('Zone', lot.zoneId);
  }
  if (lot.cutNumber !== undefined) {
    add('Cut', `cut ${lot.cutNumber}`);
  }
  if (lot.moisturePct !== undefined && lot.moisturePct !== null) {
    // Fruit water is maturity, not grain moisture: a produce lot at 85% is
    // normal, so the grain band never applies to it. Grain reads the catalog
    // band the engine publishes instead of a flat client number.
    const moistureBand =
      productClass === 'grain'
        ? grainMoistureBand(lot)
        : productClass === 'forage'
          ? {
              minPct: FORAGE_SAFE_MOISTURE_PCT,
              maxPct: FORAGE_SAFE_MOISTURE_PCT,
            }
          : undefined;
    const safeMoisturePct = moistureBand?.maxPct;
    const wet =
      productClass !== 'produce' &&
      safeMoisturePct !== undefined &&
      lot.moisturePct > safeMoisturePct;
    add(
      'Moisture',
      productClass === 'produce'
        ? `${lot.moisturePct}% fruit water`
        : `${lot.moisturePct}%`,
      wet ? 'warning' : undefined,
      moistureBand === undefined
        ? undefined
        : `safe band ${grainMoistureBandLabel(moistureBand)} for this crop`,
    );
    if (wet) {
      flags.push('Moisture above the safe storage band; dry or aerate.');
    }
  }
  if (lot.grade !== undefined && lot.grade !== null) {
    add(
      'Grade',
      lot.grade,
      /hold|reject|sample/i.test(lot.grade) ? 'danger' : undefined,
      'set by the lot state; read-only',
    );
  }
  if (lot.storability !== undefined && lot.storability !== null) {
    add('Storability', `${Math.round(lot.storability * 100) / 100}`);
  }
  if (lot.storageLossPct !== undefined && lot.storageLossPct !== null) {
    add(
      'Storage loss',
      `${lot.storageLossPct}%`,
      lot.storageLossPct > 0 ? 'warning' : undefined,
    );
  }
  if (lot.holdingTempC !== undefined && lot.holdingTempC !== null) {
    const chilled =
      productClass === 'produce' &&
      lot.holdingTempC < PRODUCE_MIN_TEMPERATURE_C;
    add(
      'Holding temp',
      `${lot.holdingTempC} °C`,
      chilled
        ? 'danger'
        : productClass === 'produce'
          ? lot.holdingTempC > PRODUCE_MAX_TEMPERATURE_C
            ? 'warning'
            : undefined
          : lot.holdingTempC > 25
            ? 'warning'
            : undefined,
    );
    if (chilled) {
      flags.push(
        `Below ${PRODUCE_MIN_TEMPERATURE_C} °C the fruit chills and rots instead of keeping; hold at ${PRODUCE_MIN_TEMPERATURE_C}-${PRODUCE_MAX_TEMPERATURE_C} °C.`,
      );
    }
  }
  if (lot.holdingRhPct !== undefined && lot.holdingRhPct !== null) {
    add('Holding RH', `${lot.holdingRhPct}%`);
  }
  if (lot.ventilationOn !== undefined && lot.ventilationOn !== null) {
    add('Ventilation', lot.ventilationOn ? 'on' : 'off');
  }
  if (lot.elapsedHoldingDays !== undefined && lot.elapsedHoldingDays !== null) {
    add(
      'Held',
      `${lot.elapsedHoldingDays}d${
        lot.holdingWindowDays === undefined || lot.holdingWindowDays === null
          ? ''
          : ` / ${lot.holdingWindowDays}d`
      }`,
      lot.holdingWindowExceeded === true ? 'danger' : undefined,
    );
  } else if (
    lot.holdingWindowDays !== undefined &&
    lot.holdingWindowDays !== null
  ) {
    add(
      'Held',
      `not published; the holding window is ${lot.holdingWindowDays}d`,
      'muted',
    );
  }
  if (lot.curingDays !== undefined && lot.curingDays !== null) {
    const holding =
      lot.elapsedHoldingDays !== undefined &&
      lot.elapsedHoldingDays !== null &&
      lot.elapsedHoldingDays > 0;
    add(
      'Curing',
      `${lot.curingDays}d${holding ? ' - cure done, holding' : ' - curing'}`,
      lot.holdingWindowExceeded === true ? 'danger' : 'info',
    );
  }
  if (lot.sugarPct !== undefined && lot.sugarPct !== null) {
    add('Sugar', `${lot.sugarPct}%`);
  }
  if (lot.tarePct !== undefined && lot.tarePct !== null) {
    add('Tare', `${lot.tarePct}%`);
  }
  if ((lot.wetHoldingHours ?? 0) > 0) {
    add('Wet holding', `${lot.wetHoldingHours} h`, 'warning');
  }
  if (productClass === 'grain') {
    if (
      lot.mycotoxinRiskIndex === undefined ||
      lot.mycotoxinRiskIndex === null
    ) {
      add(
        'Mycotoxin risk',
        'no test result',
        'muted',
        'a clean lot and an untested lot both publish no index',
      );
    } else {
      add(
        'Mycotoxin risk',
        `${lot.mycotoxinRiskIndex} of 100`,
        lot.mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD
          ? 'danger'
          : 'warning',
        mycotoxinBandReason(lot.mycotoxinRiskIndex),
      );
    }
  } else if ((lot.mycotoxinRiskIndex ?? 0) > 0) {
    add('Mycotoxin risk', `${lot.mycotoxinRiskIndex} of 100`, 'warning');
  }
  if (lot.flowerGrade !== undefined && lot.flowerGrade !== null) {
    add('Flower grade', lot.flowerGrade);
  }
  if (
    lot.vaseLifeDaysRemaining !== undefined &&
    lot.vaseLifeDaysRemaining !== null
  ) {
    add(
      'Vase life left',
      `${lot.vaseLifeDaysRemaining}d`,
      lot.vaseLifeDaysRemaining <= 2
        ? 'danger'
        : lot.vaseLifeDaysRemaining <= 5
          ? 'warning'
          : undefined,
    );
    if (lot.vaseLifeDaysRemaining <= 5) {
      flags.push('Vase life is nearly spent; sell or process the flowers now.');
    }
  }
  if (lot.turgorPct !== undefined && lot.turgorPct !== null) {
    add(
      'Turgor',
      `${lot.turgorPct}%`,
      lot.turgorPct < 60 ? 'warning' : undefined,
    );
  }
  if (lot.damagePct !== undefined && lot.damagePct !== null) {
    add(
      'Damage',
      `${lot.damagePct}%`,
      lot.damagePct > 10 ? 'warning' : undefined,
    );
  }
  if (lot.holdingWindowExceeded === true) {
    flags.push('Holding window exceeded; sell, dry or move the lot.');
  }
  if (lot.siloHeatingRisk === true) {
    flags.push('Silo heating risk; aerate now.');
  }
  if (lot.sampleGradeSuspected === true) {
    flags.push('Sample grade suspected; the elevator may dock the lot.');
  }
  if (rows.length === 0) rows.push({ label: 'Quality', value: 'not reported' });
  return { lotId: lot.lotId, productId: lot.productId, rows, flags };
}

export type StorageClass =
  | 'grain'
  | 'forage'
  | 'root'
  | 'flower'
  | 'produce'
  | 'livestock-product'
  | 'other';

export interface StorageGuidanceLot {
  readonly lotId: string;
  readonly productId: string;
  readonly unit?: string;
  readonly moisturePct?: number | null;
  readonly safeStorageMoistureMinPct?: number | null;
  readonly safeStorageMoistureMaxPct?: number | null;
  readonly holdingTempC?: number | null;
  readonly holdingRhPct?: number | null;
  readonly storability?: number | null;
  readonly grade?: string | null;
  readonly aerationEquilibriumTargetPct?: number | null;
}

export interface StorageGuidance {
  readonly className: StorageClass;
  readonly curing?: string;
  readonly drying?: string;
  readonly risks: string[];
  readonly actionHint?: string;
}

const GRAIN_WARM_TEMPERATURE_C = 20;
/** Engine sample-grade gate for the 0-100 mycotoxin index (drying.ts). */
const SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50;

/** Plain-language band for the 0-100 mycotoxin index. */
function mycotoxinBandReason(index: number): string {
  if (index >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD) {
    return 'high band: at or above the 50 sample-grade gate; buyers may discount or reject';
  }
  return index === 0
    ? 'tested, below the high band'
    : 'elevated band: below the 50 sample-grade gate, inspection recommended';
}
const FORAGE_SAFE_MOISTURE_PCT = 18;
const FORAGE_HOT_TEMPERATURE_C = 30;
const ROOT_MIN_TEMPERATURE_C = 4;
const ROOT_MAX_TEMPERATURE_C = 10;
const FLOWER_MIN_TEMPERATURE_C = 2;
const FLOWER_MAX_TEMPERATURE_C = 5;
const LIVESTOCK_COLD_CHAIN_MAX_C = 4;
const LOW_STORABILITY = 0.6;

/**
 * Produce cool-holding band mirrored from the catalog `pumpkin` handling
 * profile (grain-handling.json: 10-13 °C, 70-75% RH, 168-336 h). The engine
 * owns the real holding-loss math; these labels only explain it on the desk.
 */
export const PRODUCE_MIN_TEMPERATURE_C = 10;
export const PRODUCE_MAX_TEMPERATURE_C = 13;
export const PRODUCE_MIN_HUMIDITY_PCT = 70;
export const PRODUCE_MAX_HUMIDITY_PCT = 75;
export const PRODUCE_HOLDING_DAYS_MIN = 7;
export const PRODUCE_HOLDING_DAYS_MAX = 14;

const FLOWER_WORDS = [
  'flower',
  'flowers',
  'ornamental',
  'bouquet',
  'rose',
  'roses',
  'tulip',
  'tulips',
  'lily',
  'lilies',
  'chrysanthemum',
  'stems',
  'floral',
];
const FORAGE_WORDS = [
  'hay',
  'straw',
  'forage',
  'silage',
  'alfalfa',
  'bale',
  'bales',
  'fescue',
  'timothy',
  'clover',
  'windrow',
  'stover',
];
const ROOT_WORDS = [
  'potato',
  'potatoes',
  'beet',
  'beets',
  'sugarbeet',
  'carrot',
  'carrots',
  'onion',
  'onions',
  'turnip',
  'turnips',
  'radish',
  'parsnip',
  'root',
  'roots',
  'tuber',
  'tubers',
];
const LIVESTOCK_WORDS = [
  'milk',
  'egg',
  'eggs',
  'wool',
  'honey',
  'manure',
  'meat',
  'beef',
  'pork',
  'lamb',
  'poultry',
  'fish',
  'cheese',
  'butter',
  'cream',
  'yogurt',
  'carcass',
  'hide',
  'hides',
];
const PRODUCE_WORDS = [
  'pumpkin',
  'pumpkins',
  'squash',
  'gourd',
  'gourds',
  'melon',
  'melons',
  'watermelon',
  'tomato',
  'tomatoes',
  'pepper',
  'peppers',
  'cucumber',
  'cucumbers',
  'lettuce',
  'cabbage',
  'broccoli',
  'cauliflower',
  'produce',
];
const GRAIN_WORDS = [
  'corn',
  'soy',
  'soybean',
  'soybeans',
  'wheat',
  'barley',
  'oats',
  'oat',
  'sorghum',
  'rice',
  'canola',
  'rapeseed',
  'sunflower',
  'bean',
  'beans',
  'grain',
  'grains',
  'cereal',
  'cereals',
  'rye',
  'millet',
  'triticale',
  'flax',
  'seed',
  'seeds',
];

function productTokens(productId: string): string[] {
  return productId
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);
}

function hasAny(tokens: readonly string[], words: readonly string[]): boolean {
  return tokens.some((token) => words.includes(token));
}

function classFromProduct(productId: string): StorageClass {
  const tokens = productTokens(productId);
  if (hasAny(tokens, FLOWER_WORDS)) return 'flower';
  if (hasAny(tokens, FORAGE_WORDS)) return 'forage';
  if (hasAny(tokens, ROOT_WORDS)) return 'root';
  if (hasAny(tokens, PRODUCE_WORDS)) return 'produce';
  if (hasAny(tokens, LIVESTOCK_WORDS)) return 'livestock-product';
  if (hasAny(tokens, GRAIN_WORDS)) return 'grain';
  return 'other';
}

function classFromUnit(unit: string | undefined): StorageClass {
  if (unit === undefined) return 'other';
  switch (unit.trim().toLowerCase()) {
    case 'bu':
    case 'bushel':
    case 'bushels':
      return 'grain';
    case 'bale':
    case 'bales':
      return 'forage';
    case 'bunch':
    case 'bunches':
    case 'stems':
      return 'flower';
    case 'cwt':
    case 't':
    case 'ton':
    case 'tons':
    case 'short_ton':
      return 'root';
    case 'dozen':
      return 'livestock-product';
    default:
      return 'other';
  }
}

/**
 * Storage class from both the product id and its unit. A bunch or stem unit
 * outranks a grain-word product name: cut sunflowers are flowers even though
 * "sunflower" is also an oilseed.
 */
function storedProductClass(
  productId: string,
  unit: string | undefined,
): StorageClass {
  const fromProduct = classFromProduct(productId);
  const fromUnit = classFromUnit(unit);
  if (
    fromUnit === 'flower' &&
    (fromProduct === 'grain' || fromProduct === 'other')
  ) {
    return 'flower';
  }
  return fromProduct === 'other' ? fromUnit : fromProduct;
}

function finite(value: number | null | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function gradeRisk(grade: string | null | undefined): string | undefined {
  if (typeof grade !== 'string' || grade.length === 0) return undefined;
  return /hold|reject|sample|discard|condemn/i.test(grade)
    ? `Grade "${grade}" flags a hold; inspect the lot before sale.`
    : undefined;
}

function grainSafeMoisturePct(productId: string): number {
  const tokens = productTokens(productId);
  if (tokens.includes('corn')) return 15;
  if (hasAny(tokens, ['soy', 'soybean', 'soybeans'])) return 13;
  if (tokens.includes('wheat')) return 13.5;
  if (hasAny(tokens, ['barley', 'oats', 'oat'])) return 13;
  if (tokens.includes('sorghum')) return 13.5;
  if (hasAny(tokens, ['canola', 'sunflower'])) return 10;
  if (hasAny(tokens, ['bean', 'beans'])) return 15;
  return 15;
}

function grainMoistureBand(lot: StorageGuidanceLot): {
  readonly minPct: number;
  readonly maxPct: number;
} {
  const publishedMin = finite(lot.safeStorageMoistureMinPct);
  const publishedMax = finite(lot.safeStorageMoistureMaxPct);
  if (publishedMax !== undefined) {
    return { minPct: publishedMin ?? publishedMax, maxPct: publishedMax };
  }
  const fallback = grainSafeMoisturePct(lot.productId);
  return { minPct: fallback, maxPct: fallback };
}

function grainMoistureBandLabel(band: {
  readonly minPct: number;
  readonly maxPct: number;
}): string {
  return band.minPct === band.maxPct
    ? `${band.maxPct}%`
    : `${band.minPct}-${band.maxPct}%`;
}

function grainGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const band = grainMoistureBand(lot);
  const safe = band.maxPct;
  const safeLabel = grainMoistureBandLabel(band);
  const moisture = finite(lot.moisturePct);
  const temperature = finite(lot.holdingTempC);
  const storability = finite(lot.storability);
  const equilibriumTarget = finite(lot.aerationEquilibriumTargetPct);
  const risks: string[] = [];
  const wet = moisture !== undefined && moisture > safe;
  const hot =
    temperature !== undefined && temperature > GRAIN_WARM_TEMPERATURE_C;
  if (wet && hot) {
    risks.push(
      `Warm, wet grain (${temperature} °C at ${moisture}%) can heat; dry or aerate now.`,
    );
  } else {
    if (wet) {
      risks.push(
        `Moisture ${moisture}% is above the ${safeLabel} safe band for this grain; mold and heating risk rise.`,
      );
    }
    if (hot) {
      risks.push(
        `Holding temperature ${temperature} °C is above ${GRAIN_WARM_TEMPERATURE_C} °C; aerate to cool the grain mass.`,
      );
    }
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; inspect for heating and mycotoxins.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  const dryBean = hasAny(productTokens(lot.productId), ['bean', 'beans']);
  const drying = `${
    wet
      ? `Dry ${moisture}% grain down to ${safe}% moisture or below, then aerate the bin.`
      : moisture !== undefined
        ? `At ${moisture}% the grain is within the ${safeLabel} safe band; aerate to keep it there.`
        : `Dry grain to ${safe}% moisture or below before binning, then aerate the bin.`
  }${
    equilibriumTarget === undefined
      ? ''
      : ` Aeration air targets ${equilibriumTarget}% moisture equilibrium; air that equilibrates above the grain's moisture adds water instead of drying.`
  }${dryBean ? ' Keep drying air below 35 °C (dry-bean ceiling); hotter air heat-damages the lot.' : ''}`;
  return {
    className: 'grain',
    drying,
    risks,
    actionHint:
      wet || hot
        ? 'Dry or aerate the bin, then re-check moisture and temperature.'
        : 'Aerate after binning and re-check moisture and temperature.',
  };
}

function rootGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const moisture = finite(lot.moisturePct);
  const temperature = finite(lot.holdingTempC);
  const storability = finite(lot.storability);
  const tokens = productTokens(lot.productId);
  const potato = hasAny(tokens, ['potato', 'potatoes', 'tuber', 'tubers']);
  const beet = hasAny(tokens, ['beet', 'beets', 'sugarbeet']);
  const risks: string[] = [];
  if (temperature !== undefined && temperature > ROOT_MAX_TEMPERATURE_C) {
    risks.push(
      `Holding at ${temperature} °C is above the ${ROOT_MIN_TEMPERATURE_C}-${ROOT_MAX_TEMPERATURE_C} °C root band; sprouting and rot risk rise.`,
    );
  }
  if (temperature !== undefined && temperature < ROOT_MIN_TEMPERATURE_C) {
    risks.push(
      `Holding at ${temperature} °C is below the ${ROOT_MIN_TEMPERATURE_C}-${ROOT_MAX_TEMPERATURE_C} °C root band; chilling or frost injury risk.`,
    );
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; sort out rotted roots and shorten the holding window.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  const curing = potato
    ? 'Cure potatoes at 10-15 °C and 90-95% humidity for 10-14 days to heal wounds, then cool.'
    : beet
      ? 'Cure sugar beet in clamps or a ventilated shed with forced-air cooling for 10-30 days, protected from frost.'
      : 'Cure roots before storage: hold them warm and humid to heal wounds, then cool.';
  const drying =
    moisture !== undefined
      ? `Skip grain-style drying: root moisture ${moisture}% is tissue water, so ventilate to cool instead.`
      : 'Skip grain-style drying; roots keep their water, so ventilate to cool instead.';
  const outOfBand =
    temperature !== undefined &&
    (temperature < ROOT_MIN_TEMPERATURE_C ||
      temperature > ROOT_MAX_TEMPERATURE_C);
  return {
    className: 'root',
    curing,
    drying,
    risks,
    actionHint: outOfBand
      ? `Move the lot to ${ROOT_MIN_TEMPERATURE_C}-${ROOT_MAX_TEMPERATURE_C} °C with ventilation and inspect for rot.`
      : `Cure first, then hold at ${ROOT_MIN_TEMPERATURE_C}-${ROOT_MAX_TEMPERATURE_C} °C with ventilation and inspect for rot.`,
  };
}

function forageGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const moisture = finite(lot.moisturePct);
  const temperature = finite(lot.holdingTempC);
  const storability = finite(lot.storability);
  const risks: string[] = [];
  const wet = moisture !== undefined && moisture > FORAGE_SAFE_MOISTURE_PCT;
  const hot =
    temperature !== undefined && temperature > FORAGE_HOT_TEMPERATURE_C;
  if (wet) {
    risks.push(
      `Bale moisture ${moisture}% is above the ${FORAGE_SAFE_MOISTURE_PCT}% forage safe band; microbial heating and combustion risk.`,
    );
  }
  if (hot) {
    risks.push(
      `Bale temperature ${temperature} °C suggests active heating; separate the bales and watch for combustion.`,
    );
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; feed or sell the bales sooner.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  const drying = wet
    ? `Dry the bales from ${moisture}% to ${FORAGE_SAFE_MOISTURE_PCT}% or below before stacking.`
    : moisture !== undefined
      ? `Bale moisture ${moisture}% is within the ${FORAGE_SAFE_MOISTURE_PCT}% safe band; keep bales ventilated.`
      : `Bale at ${FORAGE_SAFE_MOISTURE_PCT}% moisture or below and keep bales ventilated.`;
  return {
    className: 'forage',
    drying,
    risks,
    actionHint:
      wet || hot
        ? 'Spread or re-bale to dry, and check the bales for heat before stacking.'
        : 'Stack only dry bales with air gaps, and check for heat.',
  };
}

function flowerGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const temperature = finite(lot.holdingTempC);
  const storability = finite(lot.storability);
  const risks: string[] = [];
  if (temperature !== undefined && temperature > FLOWER_MAX_TEMPERATURE_C) {
    risks.push(
      `Holding at ${temperature} °C is above the ${FLOWER_MIN_TEMPERATURE_C}-${FLOWER_MAX_TEMPERATURE_C} °C flower band; vase life shortens.`,
    );
  }
  if (temperature !== undefined && temperature < FLOWER_MIN_TEMPERATURE_C) {
    risks.push(
      `Holding at ${temperature} °C is below the ${FLOWER_MIN_TEMPERATURE_C}-${FLOWER_MAX_TEMPERATURE_C} °C flower band; chilling injury risk.`,
    );
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; ship or sell the bunches soon.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  return {
    className: 'flower',
    curing: 'Condition stems in clean, cool water to slow wilting.',
    drying: `No grain drying: hold flowers at ${FLOWER_MIN_TEMPERATURE_C}-${FLOWER_MAX_TEMPERATURE_C} °C and 90-95% humidity to protect shelf life.`,
    risks,
    actionHint:
      'Cool quickly, keep stems in water, and sell within the holding window.',
  };
}

function livestockProductGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const temperature = finite(lot.holdingTempC);
  const storability = finite(lot.storability);
  const risks: string[] = [];
  if (temperature !== undefined && temperature > LIVESTOCK_COLD_CHAIN_MAX_C) {
    risks.push(
      `Holding at ${temperature} °C is above the ${LIVESTOCK_COLD_CHAIN_MAX_C} °C cold chain; spoilage risk.`,
    );
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; sell or process the lot soon.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  return {
    className: 'livestock-product',
    drying: `Keep this lot on the cold chain at or below ${LIVESTOCK_COLD_CHAIN_MAX_C} °C; do not dry it like grain.`,
    risks,
    actionHint: `Sell or process within the holding window and keep the cold chain at or below ${LIVESTOCK_COLD_CHAIN_MAX_C} °C.`,
  };
}

function produceGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const temperature = finite(lot.holdingTempC);
  const humidity = finite(lot.holdingRhPct);
  const storability = finite(lot.storability);
  const risks: string[] = [];
  if (temperature !== undefined && temperature < PRODUCE_MIN_TEMPERATURE_C) {
    risks.push(
      `Holding at ${temperature} °C is below the ${PRODUCE_MIN_TEMPERATURE_C} °C chilling floor; fruit shows chilling injury instead of keeping longer.`,
    );
  } else if (
    temperature !== undefined &&
    temperature > PRODUCE_MAX_TEMPERATURE_C
  ) {
    risks.push(
      `Holding at ${temperature} °C is above the ${PRODUCE_MIN_TEMPERATURE_C}-${PRODUCE_MAX_TEMPERATURE_C} °C produce band; rot accelerates.`,
    );
  }
  if (humidity !== undefined && humidity > PRODUCE_MAX_HUMIDITY_PCT) {
    risks.push(
      `Holding humidity ${humidity}% is above the ${PRODUCE_MAX_HUMIDITY_PCT}% produce band; rot and mould risk rise.`,
    );
  } else if (humidity !== undefined && humidity < PRODUCE_MIN_HUMIDITY_PCT) {
    risks.push(
      `Holding humidity ${humidity}% is below the ${PRODUCE_MIN_HUMIDITY_PCT}% produce band; the fruit loses weight and stem quality.`,
    );
  }
  if (storability !== undefined && storability < LOW_STORABILITY) {
    risks.push(
      `Storability ${storability} is low; deliver or sell the lot soon.`,
    );
  }
  const graded = gradeRisk(lot.grade);
  if (graded !== undefined) risks.push(graded);
  return {
    className: 'produce',
    curing:
      'Field-cure in shade with the stem intact and stack no more than 2-3 layers.',
    drying: `No grain drying: hold produce at ${PRODUCE_MIN_TEMPERATURE_C}-${PRODUCE_MAX_TEMPERATURE_C} °C and ${PRODUCE_MIN_HUMIDITY_PCT}-${PRODUCE_MAX_HUMIDITY_PCT}% humidity; fruit water is maturity, not elevator moisture.`,
    risks,
    actionHint: `Deliver or sell within the ${PRODUCE_HOLDING_DAYS_MIN}-${PRODUCE_HOLDING_DAYS_MAX} day holding window and never hold below ${PRODUCE_MIN_TEMPERATURE_C} °C.`,
  };
}

function otherGuidance(): StorageGuidance {
  return {
    className: 'other',
    risks: [],
    actionHint:
      'No class-specific curing or drying rule applies; check the lot passport for holding limits.',
  };
}

/**
 * Curing, drying and holding rules for a storage lot, separated by product
 * class so grain advice is never shown for roots, forage, flowers, produce or
 * animal products.
 */
export function storageGuidance(lot: StorageGuidanceLot): StorageGuidance {
  const storageClass = storedProductClass(lot.productId, lot.unit);
  return match(storageClass)
    .with('grain', () => grainGuidance(lot))
    .with('forage', () => forageGuidance(lot))
    .with('root', () => rootGuidance(lot))
    .with('flower', () => flowerGuidance(lot))
    .with('produce', () => produceGuidance(lot))
    .with('livestock-product', () => livestockProductGuidance(lot))
    .otherwise(() => otherGuidance());
}

/** Tailwind text class for a quality tone, shared by desk tables. */
export function lotQualityToneClass(tone: QualityTone | undefined): string {
  switch (tone) {
    case 'danger':
      return 'text-destructive';
    case 'warning':
      return 'text-amber-600 dark:text-amber-400';
    case 'success':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'info':
      return 'text-muted-foreground';
    default:
      return '';
  }
}
