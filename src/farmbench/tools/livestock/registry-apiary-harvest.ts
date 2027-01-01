/** Implements the honey-harvest tool with contract and withdrawal constraints. */

import { harvestCapacityPreview } from '../../engine/apiary-harvest-capacity.ts';
import {
  apiaryExtractionLabour,
  apiaryStorageQuality,
  DEFAULT_BUYER_CHANNEL_LB,
  HONEY_STORAGE_DEFAULTS,
  honeyGradeFromHiveState,
} from '../../engine/apiary-quality.ts';
import { resolveHoneyOversupply } from '../../engine/bees.ts';
import { recordChainAudit } from '../../engine/chain-audit.ts';
import {
  apiarySaleBlocked,
  type HoneyLotHoldState,
  honeyLotHoldUntilTick,
  honeyResidueViolationActive,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import {
  derivedApiaryBuyerStanding,
  withHoneyOversupplyOnLot,
} from '../../engine/specialty-contracts.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { beeChoreBlocked } from './registry-livestock-bees-actions.ts';

type InventoryLotWithHold = FarmState['inventory'][number] & HoneyLotHoldState;

type HoneyLotOrigin = {
  readonly origin?:
    | {
        readonly apiaryId?: string;
        readonly herdId?: string;
      }
    | string
    | undefined;
};

/**
 * Source colonies named by the lots being sold. Returns undefined when any lot
 * lacks a resolvable source colony, so an untraceable lot keeps the farm-wide
 * gate instead of silently escaping the hold.
 */
function honeyLotSourceColonyIds(
  lots: readonly HoneyLotOrigin[],
): string[] | undefined {
  if (lots.length === 0) return undefined;
  const ids = new Set<string>();
  for (const lot of lots) {
    const origin = lot.origin;
    const id =
      typeof origin === 'object' && origin !== null
        ? (origin.apiaryId ?? origin.herdId)
        : undefined;
    if (typeof id !== 'string' || id.length === 0) return undefined;
    ids.add(id);
  }
  return [...ids];
}

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/**
 * Authoritative honey-sale hold. Every trade outlet (spot sale, neighbour
 * trade or contract settlement) calls this before cash or inventory moves.
 * With the lots supplied, only the lot's own source colony gates the sale so
 * a clean colony's honey is not blocked by another colony's treatment.
 */
export function honeyTradeBlocked(
  state: FarmState,
  productId: string,
  lots?: readonly HoneyLotOrigin[],
): ToolInvocationResult | null {
  if (productId !== 'honey_extracted') return null;
  const sourceColonyIds =
    lots === undefined ? undefined : honeyLotSourceColonyIds(lots);
  if (!apiarySaleBlocked(state, productId, sourceColonyIds)) {
    return null;
  }
  const scopedState =
    sourceColonyIds === undefined
      ? state
      : (() => {
          const matched = state.apiary.filter((entry) =>
            sourceColonyIds.includes(entry.colony.id),
          );
          return matched.length === 0
            ? state
            : { clock: state.clock, apiary: matched };
        })();
  const residueViolation = honeyResidueViolationActive(scopedState);
  return {
    state,
    code: residueViolation
      ? 'HONEY_RESIDUE_VIOLATION'
      : 'HONEY_WITHDRAWAL_ACTIVE',
    data: {
      productId,
      ...(sourceColonyIds === undefined ? {} : { sourceColonyIds }),
      reason: residueViolation
        ? 'honey colony has an unresolved chemical-residue violation; dispose contaminated honey or pass a verified re-sample'
        : 'honey lot is inside an apiary treatment withdrawal hold; harvest after it clears',
      enablingTool: residueViolation
        ? 'clear_honey_residue'
        : 'manage_bees action:harvest',
      ...(residueViolation
        ? {
            disposalTool: 'dispose_residue_failed_lot',
            clearanceRoutes: [
              'dispose_residue_failed_lot',
              'residue_test (passing re-sample)',
            ],
          }
        : {}),
    },
  };
}

/** Harvests available honey after checking phase, colony, and withdrawal constraints. */
export function harvestApiaryHoney(
  state: FarmState,
  context?: ToolInvocationContext,
  args?: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  if (state.clock.phase !== 'evening') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action: 'harvest',
        requiredPhase: 'evening',
        enablingTool: 'end_phase',
      },
    };
  }
  if (
    state.apiary.some(
      (entry) =>
        entry.lastHoneyHarvestYearIndex === state.clock.yearIndex &&
        entry.lastHoneyHarvestDay === state.clock.day,
    )
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        reason: 'the apiary processing line has already been used today',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        nextAvailableDay: state.clock.day === 365 ? 1 : state.clock.day + 1,
      },
    };
  }
  const initialPreview = harvestCapacityPreview(state);
  const { rentedColonyIds, harvestableApiary } = initialPreview;
  // Honey from a colony carrying an unresolved chemical-residue flag cannot
  // be extracted: harvesting would move the tainted stock into a sellable
  // lot and could empty the supers, letting the flag be cleared without any
  // disposal record.
  const residueBlockedColonies = harvestableApiary.filter(
    (entry) =>
      entry.colony.chemicalResidueViolation === true &&
      entry.colony.honeyKg > 0,
  );
  if (residueBlockedColonies.length > 0) {
    return {
      state,
      code: 'HONEY_RESIDUE_VIOLATION',
      data: {
        colonyIds: residueBlockedColonies.map((entry) => entry.colony.id),
        reason:
          'colony honey carries an unresolved chemical-residue violation; dispose of it or pass a colony-scoped re-sample before harvesting',
        enablingTool: 'clear_honey_residue',
        clearanceRoutes: [
          'dispose_residue_failed_lot',
          'residue_test (passing re-sample)',
        ],
      },
    };
  }
  const withdrawalViolations = harvestableApiary.filter(
    (entry) =>
      entry.colony.honeyKg > 0 &&
      (entry.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks,
  );
  const heldColonyIds = new Set(
    withdrawalViolations.map((entry) => entry.colony.id),
  );
  const cleanHoneyKilograms = harvestableApiary.reduce(
    (total, entry) =>
      !heldColonyIds.has(entry.colony.id) &&
      entry.colony.population > 0 &&
      entry.colony.honeyKg > 0
        ? total + entry.colony.honeyKg
        : total,
    0,
  );
  if (withdrawalViolations.length > 0 && cleanHoneyKilograms <= 0) {
    return {
      state,
      code: 'LABEL_VIOLATION',
      data: {
        colonyIds: withdrawalViolations.map((entry) => entry.colony.id),
        withdrawalDaysRemaining: Math.max(
          ...withdrawalViolations.map((entry) =>
            Math.ceil(
              ((entry.honeyWithdrawalUntilTick ?? state.clock.ticks) -
                state.clock.ticks) /
                4,
            ),
          ),
        ),
      },
    };
  }
  // Clean colonies still harvest while a sibling is in withdrawal; the held
  // colonies' honey stays in the supers and is reported, not condemned.
  const preview =
    heldColonyIds.size === 0
      ? initialPreview
      : harvestCapacityPreview(state, { excludeColonyIds: heldColonyIds });
  const totalHoneyKg = preview.totalHoneyKg;
  const gates = preview.gates;
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === 'honey_extracted',
  );
  if (
    product === undefined ||
    product.category !== 'livestock' ||
    product.base_price.unit !== 'lb'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'extracted honey product catalog is unavailable' },
    };
  }
  const harvestableKg = gates.harvestableKg;
  if (totalHoneyKg > 0 && harvestableKg <= 0) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        honeyKg: totalHoneyKg,
        extractionCapacityKg: gates.extractionCapacityKg,
        storageCapacityKg: gates.storageCapacityKg,
        capacityBound: true,
        unharvestedKg: totalHoneyKg,
        capacityNote: gates.note,
      },
    };
  }
  const quantityLb = Math.floor(harvestableKg * 2.2046226218487757);
  const baseValueCents = quantityLb * product.base_price.amount_cents;
  if (
    quantityLb <= 0 ||
    !Number.isSafeInteger(quantityLb) ||
    !Number.isSafeInteger(baseValueCents)
  ) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        honeyKg: totalHoneyKg,
        availableLb: quantityLb,
        extractionCapacityKg: gates.extractionCapacityKg,
        storageCapacityKg: gates.storageCapacityKg,
      },
    };
  }
  const workerBlocked = beeChoreBlocked(
    state,
    'harvest',
    state.apiary[0]?.colony.id ?? '',
  );
  if (workerBlocked !== undefined) return workerBlocked;
  const labour = apiaryExtractionLabour({
    honeyKg: harvestableKg,
    workers: state.labour?.workers,
    requiredHours: 4,
  });
  if (state.finance.cashCents < labour.costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: labour.costCents,
        honeyKg: harvestableKg,
      },
    };
  }
  const harvestedKg = quantityLb / 2.2046226218487757;
  // The lot sells in whole pounds, so a full-supers harvest leaves sub-pound
  // rounding dust in the hive. Clear the supers when only that dust remains so
  // a follow-up non-forced treatment is reachable.
  const residualKg = Math.max(0, totalHoneyKg - harvestedKg);
  const harvestFraction =
    residualKg > 0 && residualKg < 1 / 2.2046226218487757
      ? 1
      : harvestedKg / totalHoneyKg;
  const lotId = `HNY-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
  const harvestedEntries = state.apiary.filter(
    (entry) =>
      !rentedColonyIds.has(entry.colony.id) &&
      !heldColonyIds.has(entry.colony.id) &&
      entry.colony.population > 0,
  );
  const ignoredCallerArgs = [
    'moisturePct',
    'floralPurityPct',
    'smokeTaintPct',
    'tempC',
    'humidityPct',
    'days',
    'crystallized',
    'crewSize',
    'hourlyWageCents',
  ].filter((key) => input[key] !== undefined);
  const storageQualityForEntry = (entry: FarmState['apiary'][number]) =>
    apiaryStorageQuality({
      moisturePct: entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
      floralPurityPct:
        entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
      smokeTaintPct: entry.smokeTaintPct ?? 0,
      tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
      humidityPct:
        entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
      days: entry.storageDays ?? 0,
    });
  const gradeForEntry = (entry: FarmState['apiary'][number]) =>
    honeyGradeFromHiveState({
      honeyMoisturePct: entry.honeyMoisturePct,
      honeyFloralPurityPct: entry.honeyFloralPurityPct,
      chemicalResidueViolation: entry.colony.chemicalResidueViolation === true,
      smokeTaintPct: entry.smokeTaintPct ?? 0,
      healthPct: entry.colony.healthPct,
      forageWeatherStress: entry.forageWeatherStress,
    });
  const harvestedQualities = harvestedEntries.map((entry) =>
    gradeForEntry(entry),
  );
  const harvestedGrades = harvestedQualities.map((quality) => quality.grade);
  const storedQualities = harvestedEntries.map((entry) =>
    storageQualityForEntry(entry),
  );
  const lotGradeCandidates = [
    ...harvestedGrades,
    ...storedQualities.map((quality) => quality.grade),
  ];
  const lotGrade =
    lotGradeCandidates.length === 0
      ? 'A'
      : lotGradeCandidates.reduce((worst, grade) =>
          gradeMultiplier(grade) < gradeMultiplier(worst) ? grade : worst,
        );
  const lotGradeMultiplier = Math.min(
    gradeMultiplier(lotGrade),
    ...storedQualities.map((quality) => quality.priceMultiplier),
  );
  const healthPenaltyPct =
    harvestedEntries.length === 0
      ? 0
      : Math.max(
          0,
          70 -
            Math.min(
              ...harvestedEntries.map((entry) => entry.colony.healthPct),
            ),
        ) * 0.2;
  const gradeInputs = {
    moisturePct:
      harvestedQualities.length === 0
        ? HONEY_STORAGE_DEFAULTS.moisturePct
        : Math.max(...harvestedQualities.map((quality) => quality.moisturePct)),
    floralPurityPct:
      harvestedQualities.length === 0
        ? HONEY_STORAGE_DEFAULTS.floralPurityPct
        : Math.min(
            ...harvestedQualities.map((quality) => quality.floralPurityPct),
          ),
    healthPenaltyPct: Math.round(healthPenaltyPct * 10) / 10,
    smokeTaintPct: Math.max(
      0,
      ...harvestedEntries.map((entry) => entry.smokeTaintPct ?? 0),
    ),
    forageWeatherStress: Math.max(
      0,
      ...harvestedEntries.map((entry) => entry.forageWeatherStress ?? 0),
    ),
    issues: [
      ...new Set(harvestedQualities.flatMap((quality) => quality.issues)),
    ],
  };
  const valueCents = Math.round(baseValueCents * lotGradeMultiplier);
  // Bumper honey beyond the buyer channel and booked store sells at the
  // published oversupply discount. Stamp it on the lot at harvest so the sale
  // path (honeyOversupplyDiscountForSale) cannot sell it at full price. The
  // carryover storage cost is charged separately by the once-keyed storage
  // action, so it is not deducted from the lot value again.
  const oversupply = resolveHoneyOversupply({
    harvestedLb: quantityLb,
    channelCapLb: DEFAULT_BUYER_CHANNEL_LB,
    priceCentsPerLb: Math.round(valueCents / quantityLb),
    storageBookedLb: Math.floor(gates.storageCapacityKg * 2.2046226218487757),
    weeksCarried: Math.floor(
      harvestedEntries.reduce(
        (latest, entry) => Math.max(latest, entry.storageDays ?? 0),
        0,
      ) / 7,
    ),
  });
  const lotHoldTick = harvestedEntries.reduce<number | undefined>(
    (latest, entry) => {
      const tick = honeyLotHoldUntilTick(entry.honeyWithdrawalUntilTick);
      return tick === undefined ? latest : Math.max(latest ?? 0, tick);
    },
    undefined,
  );
  const derivedStanding = derivedApiaryBuyerStanding(state);
  const apiary = state.apiary.map((entry) => {
    const markedEntry = {
      ...entry,
      lastHoneyHarvestYearIndex: state.clock.yearIndex,
      lastHoneyHarvestDay: state.clock.day,
    };
    if (rentedColonyIds.has(entry.colony.id)) return markedEntry;
    if (heldColonyIds.has(entry.colony.id)) return markedEntry;
    if (entry.colony.population <= 0) return markedEntry;
    const grade = gradeForEntry(entry);
    const stored = storageQualityForEntry(entry);
    const entryGrade =
      gradeMultiplier(stored.grade) < gradeMultiplier(grade.grade)
        ? stored.grade
        : grade.grade;
    const nextHoneyKg = Math.max(
      0,
      entry.colony.honeyKg * (1 - harvestFraction),
    );
    const {
      honeyMoisturePct: _clearedMoisture,
      honeyFloralPurityPct: _clearedPurity,
      ...entryWithoutMeasures
    } = markedEntry;
    const baseEntry = nextHoneyKg <= 0 ? entryWithoutMeasures : markedEntry;
    return {
      ...baseEntry,
      colony: {
        ...entry.colony,
        honeyKg: nextHoneyKg,
      },
      // Taint follows the extracted honey: the harvested lot carries the
      // colony's current taint and the remaining stock only keeps the share
      // that stays in the supers, so a full harvest clears the colony.
      smokeTaintPct: Math.max(
        0,
        (entry.smokeTaintPct ?? 0) * (1 - harvestFraction),
      ),
      honeyGrade: entryGrade,
      // Clearing the supers resets the measured honey quality so the next
      // season's flow is re-measured instead of inheriting last year's grade.
      ...(nextHoneyKg <= 0
        ? {}
        : {
            honeyMoisturePct: grade.moisturePct,
            honeyFloralPurityPct: grade.floralPurityPct,
          }),
      storedGrade: stored.grade,
      storageLossPct: stored.lossPct,
      // Persist the state-derived standing (settled contracts, residue
      // history, forced-treatment penalty), never a stale copy of the prior
      // counters, so a same-day sale and every readout agree.
      buyerStanding: derivedStanding,
      chainAudit: [
        ...(entry.chainAudit ?? []),
        {
          id: `HNY-AUD-${entry.colony.id}-${state.clock.yearIndex}-${state.clock.day}`,
          lotId,
          stage: 'extraction' as const,
          status:
            entryGrade === 'processing' ? ('fail' as const) : ('pass' as const),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          note: `grade ${entryGrade}`,
        },
      ].slice(-64),
    };
  });
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Harvest extracted honey',
    [
      { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: valueCents,
      },
      { accountId: 'labor', direction: 'debit', amountCents: labour.costCents },
      { accountId: 'cash', direction: 'credit', amountCents: labour.costCents },
    ],
  );
  const nextState = recordChainAudit(
    {
      ...state,
      apiary,
      inventory: [
        ...state.inventory,
        withHoneyOversupplyOnLot(
          {
            id: lotId,
            productId: product.id,
            quantity: quantityLb,
            unit: product.base_price.unit,
            valueCents,
            grade: lotGrade,
            // A colony-scoped residue re-sample can only clear the colony the
            // lot came from; stamp the source on the lot so the lab pass is
            // not usable as a cross-colony laundering token.
            colonyId:
              harvestedEntries[0]?.colony.id ??
              state.apiary[0]?.colony.id ??
              'apiary',
            origin: {
              apiaryId:
                harvestedEntries[0]?.colony.id ??
                state.apiary[0]?.colony.id ??
                'apiary',
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
            },
            ...(lotHoldTick === undefined
              ? {}
              : { lotHoldUntilTick: lotHoldTick }),
          } as InventoryLotWithHold,
          {
            discountCents: oversupply.discountCents,
            discountedLb: oversupply.discountedLb,
            storageCostCents: 0,
          },
        ),
      ],
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    {
      chainId: 'apiary-season',
      dutyId: 'harvest-sell',
      status: 'complete',
      evidenceTool: 'manage_bees',
      note: `honey harvest ${lotId}`,
    },
  );
  return {
    state: nextState,
    code: 'OK',
    data: {
      lotId,
      productId: product.id,
      quantity: quantityLb,
      unit: product.base_price.unit,
      enablingTool: 'sell_product',
      quantityFloorNote:
        'lot quantity is floored to whole pounds; fractional pounds remain in the supers',
      valueCents,
      honeyGrade: lotGrade,
      honeyGradeMultiplier: lotGradeMultiplier,
      gradeInputs,
      smokeTaintPct: gradeInputs.smokeTaintPct,
      honeyOversupplyDiscountCents: oversupply.discountCents,
      honeyOversupplyDiscountedLb: oversupply.discountedLb,
      ...(lotHoldTick === undefined ? {} : { lotHoldUntilTick: lotHoldTick }),
      extractionLabourHours: labour.workerHours,
      extractionLabourCents: labour.costCents,
      crewSize: labour.crewSize,
      hourlyWageCents: labour.hourlyWageCents,
      ...(ignoredCallerArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredCallerArgs }),
      extractionCapacityKg: gates.extractionCapacityKg,
      storageCapacityKg: gates.storageCapacityKg,
      capacityBound: gates.extractionBinding || gates.storageBinding,
      unharvestedKg: Math.round((totalHoneyKg - harvestedKg) * 100) / 100,
      capacityNote: gates.note,
      labourBound: gates.labourBound ?? false,
      availableCrew: gates.availableCrew ?? null,
      ...(withdrawalViolations.length === 0
        ? {}
        : {
            heldColonies: withdrawalViolations.map((entry) => entry.colony.id),
            heldColonyWithdrawalDaysRemaining: withdrawalViolations.map(
              (entry) =>
                Math.ceil(
                  ((entry.honeyWithdrawalUntilTick ?? state.clock.ticks) -
                    state.clock.ticks) /
                    4,
                ),
            ),
          }),
      buyerStanding: apiary
        .filter((entry) => !rentedColonyIds.has(entry.colony.id))
        .map((entry) => ({
          colonyId: entry.colony.id,
          score: entry.buyerStanding?.score ?? null,
          band: entry.buyerStanding?.band ?? null,
        })),
      chainAuditRows: apiary
        .filter((entry) => !rentedColonyIds.has(entry.colony.id))
        .flatMap((entry) => entry.chainAudit ?? []).length,
    },
  };
}
