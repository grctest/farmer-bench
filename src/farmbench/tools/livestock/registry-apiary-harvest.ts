/** Implements the honey-harvest tool with contract and withdrawal constraints. */
import {
  apiaryStorageQuality,
  buyerStanding,
  DEFAULT_EXTRACTION_CAPACITY_KG,
  DEFAULT_STORAGE_CAPACITY_KG,
  extractionLabour,
  harvestCapacity,
  honeyGrade,
} from '../../engine/apiary-quality.ts';
import { activePollinationContractColonyIds } from '../../engine/bees.ts';
import { recordChainAudit } from '../../engine/chain-audit.ts';
import {
  apiarySaleBlocked,
  type HoneyLotHoldState,
  honeyLotHoldUntilTick,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

type InventoryLotWithHold = FarmState['inventory'][number] & HoneyLotHoldState;

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/**
 * Authoritative honey-sale hold. Every trade outlet (spot sale, neighbour
 * trade or contract settlement) calls this before cash or inventory moves.
 */
export function honeyTradeBlocked(
  state: FarmState,
  productId: string,
): ToolInvocationResult | null {
  if (productId !== 'honey_extracted' || !apiarySaleBlocked(state, productId)) {
    return null;
  }
  return {
    state,
    code: 'HONEY_WITHDRAWAL_ACTIVE',
    data: {
      productId,
      reason: 'honey lot is inside an apiary treatment withdrawal hold',
      enablingTool: 'manage_bees action:harvest honey after withdrawal',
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
      data: { action: 'harvest', requiredPhase: 'evening' },
    };
  }
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    state.clock.yearIndex,
    state.clock.day,
  );
  const harvestableApiary = state.apiary.filter(
    (entry) => !rentedColonyIds.has(entry.colony.id),
  );
  const withdrawalViolations = harvestableApiary.filter(
    (entry) =>
      entry.colony.honeyKg > 0 &&
      (entry.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks,
  );
  if (withdrawalViolations.length > 0) {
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
  const totalHoneyKg = harvestableApiary.reduce(
    (total, apiary) =>
      total + (apiary.colony.population > 0 ? apiary.colony.honeyKg : 0),
    0,
  );
  // Extraction/storage capacity: unbooked colonies split the farm default
  // line; booked colonies draw their own ceilings. The pile with nowhere
  // to go stays in the supers.
  const unbookedCount = harvestableApiary.filter(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.honeyKg > 0 &&
      state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
        ?.extractionCapacityKg === undefined,
  ).length;
  const bookedExtractionKg = harvestableApiary.reduce(
    (total, entry) =>
      total +
      (entry.colony.population > 0
        ? (state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
            ?.extractionCapacityKg ?? 0)
        : 0),
    0,
  );
  const bookedStorageKg = harvestableApiary.reduce(
    (total, entry) =>
      total +
      (entry.colony.population > 0
        ? (state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
            ?.storageCapacityKg ?? 0)
        : 0),
    0,
  );
  const gates = harvestCapacity({
    honeyKg: totalHoneyKg,
    bookedExtractionKg:
      bookedExtractionKg +
      (unbookedCount > 0 ? DEFAULT_EXTRACTION_CAPACITY_KG : 0),
    bookedStorageKg:
      bookedStorageKg + (unbookedCount > 0 ? DEFAULT_STORAGE_CAPACITY_KG : 0),
  });
  const harvestableKg = gates.harvestableKg;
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
  const labour = extractionLabour({
    honeyKg: harvestableKg,
    crewSize: numberArg(input, 'crewSize', 1),
    hourlyWageCents: numberArg(input, 'hourlyWageCents', 1_800),
  });
  if (state.finance.cashCents < labour.costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: labour.costCents, honeyKg: harvestableKg },
    };
  }
  const harvestedKg = quantityLb / 2.2046226218487757;
  const harvestFraction = harvestedKg / totalHoneyKg;
  const lotId = `HNY-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
  const harvestedEntries = state.apiary.filter(
    (entry) =>
      !rentedColonyIds.has(entry.colony.id) && entry.colony.population > 0,
  );
  const crystallized = input['crystallized'] === true;
  const gradeForEntry = (entry: FarmState['apiary'][number]) =>
    honeyGrade({
      moisturePct: numberArg(
        input,
        'moisturePct',
        entry.honeyMoisturePct ?? 17.5,
      ),
      floralPurityPct: numberArg(
        input,
        'floralPurityPct',
        entry.honeyFloralPurityPct ?? 92,
      ),
      crystallized,
      residueViolation: entry.colony.chemicalResidueViolation === true,
      smokeTaintPct: numberArg(
        input,
        'smokeTaintPct',
        entry.smokeTaintPct ?? 0,
      ),
    });
  const storageQualityForEntry = (entry: FarmState['apiary'][number]) =>
    apiaryStorageQuality({
      moisturePct: numberArg(
        input,
        'moisturePct',
        entry.honeyMoisturePct ?? 17.5,
      ),
      floralPurityPct: numberArg(
        input,
        'floralPurityPct',
        entry.honeyFloralPurityPct ?? 92,
      ),
      smokeTaintPct: numberArg(
        input,
        'smokeTaintPct',
        entry.smokeTaintPct ?? 0,
      ),
      tempC: numberArg(input, 'tempC', entry.storageTempC ?? 15),
      humidityPct: numberArg(
        input,
        'humidityPct',
        entry.storageHumidityPct ?? 55,
      ),
      days: numberArg(input, 'days', entry.storageDays ?? 0),
    });
  const harvestedGrades = harvestedEntries.map(
    (entry) => gradeForEntry(entry).grade,
  );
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
  const valueCents = Math.round(baseValueCents * lotGradeMultiplier);
  const lotHoldTick = harvestedEntries.reduce<number | undefined>(
    (latest, entry) => {
      const tick = honeyLotHoldUntilTick(entry.honeyWithdrawalUntilTick);
      return tick === undefined ? latest : Math.max(latest ?? 0, tick);
    },
    undefined,
  );
  const apiary = state.apiary.map((entry) => {
    if (rentedColonyIds.has(entry.colony.id)) return entry;
    if (entry.colony.population <= 0) return entry;
    const grade = gradeForEntry(entry);
    const stored = storageQualityForEntry(entry);
    const entryGrade =
      gradeMultiplier(stored.grade) < gradeMultiplier(grade.grade)
        ? stored.grade
        : grade.grade;
    const prior = entry.buyerStanding;
    const standing = buyerStanding({
      deliveredContracts: prior?.deliveredContracts ?? 0,
      missedContracts: prior?.missedContracts ?? 0,
      residueViolations:
        prior?.residueViolations ??
        (entry.colony.chemicalResidueViolation === true ? 1 : 0),
      yearsTrading: prior?.yearsTrading ?? 1,
    });
    return {
      ...entry,
      colony: {
        ...entry.colony,
        honeyKg: Math.max(0, entry.colony.honeyKg * (1 - harvestFraction)),
      },
      honeyGrade: entryGrade,
      honeyMoisturePct: grade.moisturePct,
      honeyFloralPurityPct: grade.floralPurityPct,
      storedGrade: stored.grade,
      storageLossPct: stored.lossPct,
      buyerStanding: {
        score: standing.score,
        band: standing.band,
        deliveredContracts: prior?.deliveredContracts ?? 0,
        missedContracts: prior?.missedContracts ?? 0,
        residueViolations:
          prior?.residueViolations ??
          (entry.colony.chemicalResidueViolation === true ? 1 : 0),
        yearsTrading: prior?.yearsTrading ?? 1,
        lastUpdateYearIndex: state.clock.yearIndex,
        lastUpdateDay: state.clock.day,
      },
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
        {
          id: lotId,
          productId: product.id,
          quantity: quantityLb,
          unit: product.base_price.unit,
          valueCents,
          grade: lotGrade,
          ...(lotHoldTick === undefined
            ? {}
            : { lotHoldUntilTick: lotHoldTick }),
        } as InventoryLotWithHold,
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
    code:
      gates.extractionBinding || gates.storageBinding
        ? 'CAPACITY_EXCEEDED'
        : 'OK',
    data: {
      lotId,
      productId: product.id,
      quantity: quantityLb,
      unit: product.base_price.unit,
      valueCents,
      honeyGrade: lotGrade,
      honeyGradeMultiplier: lotGradeMultiplier,
      ...(lotHoldTick === undefined ? {} : { lotHoldUntilTick: lotHoldTick }),
      extractionLabourHours: labour.workerHours,
      extractionLabourCents: labour.costCents,
      extractionCapacityKg: gates.extractionCapacityKg,
      storageCapacityKg: gates.storageCapacityKg,
      capacityBound: gates.extractionBinding || gates.storageBinding,
      unharvestedKg: Math.round((totalHoneyKg - harvestedKg) * 100) / 100,
      capacityNote: gates.note,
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
