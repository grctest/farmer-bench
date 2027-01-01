/** Livestock breeding, health and husbandry actions (split from registry-livestock for file-size limits). Parasite-programme actions live in registry-livestock-parasites. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  DAIRY_DRY_OFF_LACTATION_DAY,
  dairyDryOffDue,
} from '../../engine/calibrated-livestock.ts';
import {
  dailyMilkKg,
  dryOffEconomics,
  rebreedingStatus,
} from '../../engine/dairy-operations.ts';
import { recordHealthTaskOutcome } from '../../engine/herd-health-programme.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { callVetLivestock } from '../../engine/livestock/call-vet.ts';

export { callVetLivestock };

import { damSideDystociaRisk } from '../../engine/care.ts';
import {
  advanceGestation,
  BREEDING_WINDOWS,
  type BreedingSpecies,
  breedingReady,
  defaultSireBirthWeightKg,
  FEEDLOT_NOT_BREEDABLE,
  herdBreedingSpecies,
  herdCalvingLitter,
} from '../../engine/livestock-breeding.ts';
import {
  ANIMAL_IDS_PER_OP_CAP,
  appendGeneticsRecord,
  ensureIndividuals,
  parseAnimalScope,
  writeHerdCalvingGenetics,
} from '../../engine/livestock-cohorts.ts';
import {
  epdAdjustedBirthWeightKg,
  sireGrowthEpdKg,
} from '../../engine/livestock-genetics.ts';
import { REPRODUCTION_CURVES } from '../../engine/livestock-growth.ts';
import {
  cohortStatus,
  recordTreatment,
  treatmentIdSuffix,
} from '../../engine/livestock-health.ts';
import {
  assessTreatmentPrecision,
  herdWithDamSideDystociaWeight,
  TREATMENT_PRODUCT_RULES,
  vetScriptFor,
  youngStockAgeFor,
} from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  COLOSTRUM_LITRES_PER_CALF,
  colostrumStatus,
  recordHerdBirth,
} from '../../engine/livestock-nutrition.ts';
import {
  ASSIST_FEES_CENTS,
  conceptionProbability,
  dystociaRisk,
  nitrogenServiceFee,
  SEMEN_FEES_CENTS,
} from '../../engine/livestock-ration.ts';
import { conditionScoreFromHealth } from '../../engine/livestock-reserves.ts';
import {
  applyRoutineProcedure,
  isRoutineProcedure,
  outstandingProcedureFollowUps,
  ROUTINE_PROCEDURES,
  routineOperatorSkill,
} from '../../engine/routine-husbandry.ts';
import { detachCatalogReferences } from '../../engine/state/catalog-reference.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { handleParasiteActions } from './registry-livestock-parasites.ts';
import { breedingSpeciesForHerd } from './registry-livestock-sales.ts';

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
// @lat: [[tool-plumbing#Tool plumbing#Livestock action tables]]
/** Handles breeding, health and husbandry actions for one herd. */
export function manageLivestockHusbandry(
  state: FarmState,
  args: unknown,
  herd: HerdState,
  index: number,
  context?: ToolInvocationContext,
): ToolInvocationResult | null {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const herdId = herd.id;
  const handler = HUSBANDRY_ACTION_HANDLERS[action];
  if (handler !== undefined) {
    return handler(state, input, herd, index, context);
  }

  const parasite = handleParasiteActions(
    state,
    input,
    action,
    herd,
    herdId,
    index,
    context,
  );
  if (parasite !== null) return parasite;

  return null;
}

type HusbandryActionHandler = (
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  context: ToolInvocationContext | undefined,
) => ToolInvocationResult;

/** Ends lactation with an economic dry-off decision. */
function dryOffLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  if (herd.speciesId !== 'dairy_cow') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'dry-off applies to dairy cows' },
    };
  }
  const daysInMilk = herd.lactationDay ?? 0;
  if (dairyDryOffDue(daysInMilk)) {
    // The Night tick stops milking at the same `dairyDryOffDue` boundary;
    // calling dry-off on an already-dry cow is idempotent instead of refusing
    // with an action that can never succeed inside the dry window.
    const livestock = [...state.livestock];
    livestock[index] = { ...herd, productUnits: 0 };
    return {
      state: { ...state, livestock },
      code: 'OK',
      data: {
        herdId,
        daysInMilk,
        alreadyDry: true,
        milkForgoneKgPerDay: 0,
        feedSavedKgPerDay: 0,
        feedSavedCentsPerDay: 0,
        dryPeriodDays: 60,
      },
    };
  }
  const animal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === herd.speciesId,
  );
  const feedKgPerHead = animal?.daily_feed_kg_per_head ?? 22;
  const feedValueCentsPerKg =
    (herd.feedReserveKg ?? 0) > 0
      ? Math.round(
          (herd.feedReserveValueCents ?? 0) / (herd.feedReserveKg ?? 1),
        )
      : 30;
  const economics = dryOffEconomics({
    daysInMilk,
    milkKgPerDay: dailyMilkKg(
      {
        id: herd.id,
        daysInMilk,
        peakYieldKg: 27,
        somaticCellCount: herd.scc ?? 100,
        mastitisCases: herd.mastitis ?? 0,
      },
      herd.milkingsPerDay ?? 2,
    ),
    feedKgPerHead,
    head: herd.head,
    feedValueCentsPerKg,
  });
  if (!economics.eligible) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        reason: 'dry-off before 200 days in milk is not economical',
        daysInMilk,
      },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    lactationDay: DAIRY_DRY_OFF_LACTATION_DAY,
    productUnits: 0,
    mastitis: Math.max(0, (herd.mastitis ?? 0) - 1),
    scc: Math.min(herd.scc ?? 100, 300),
  };
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId,
      daysInMilk,
      milkForgoneKgPerDay: economics.milkForgoneKgPerDay,
      feedSavedKgPerDay: economics.feedSavedKgPerDay,
      feedSavedCentsPerDay: economics.feedSavedCentsPerDay,
      dryPeriodDays: 60,
    },
  };
}

/** Reports cohort/batch status for a herd. */
function cohortStatusLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  const status = cohortStatus(herd);
  if (status === null) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        speciesId: herd.speciesId,
        reason: 'cohort status applies to broiler/feedlot/swine batches',
      },
    };
  }
  return { state, code: 'OK', data: status };
}

/** Breeds a herd within its species window. */
function breedLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  const expected = breedingSpeciesForHerd(herd.speciesId);
  if (expected === null) {
    if (herd.speciesId === 'guardian_dog' || herd.speciesId === 'dog') {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            'guardian dogs are a working-animal pair, not a gestation breeding herd',
        },
      };
    }
    return {
      state,
      code:
        herd.speciesId === 'feedlot'
          ? FEEDLOT_NOT_BREEDABLE
          : 'VALIDATION_ERROR',
      data: {
        herdId,
        speciesId: herd.speciesId,
        reason:
          'species does not breed via gestation (layers/broilers use hatchery)',
      },
    };
  }
  // Gestation is a published species window, never a caller lever. A supplied
  // override is echoed in ignoredArgs and cannot shorten or lengthen calving.
  const gestationDays = BREEDING_WINDOWS[expected]?.gestationDays ?? 283;
  const ignoredBreedingArgs = [
    'gestationDays',
    'sireBirthWeightKg',
    'sire_birth_weight_kg',
  ].filter((key) => input[key] !== undefined);
  const breedingSpecies = stringArg(input, 'breedingSpecies');
  // When the caller supplies a tag it must match the herd species; otherwise
  // the herd's canonical tag is used so layers can never be "bred as cow".
  const breeding: BreedingSpecies = expected;
  if (breedingSpecies !== '' && breedingSpecies !== expected) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { breedingSpecies, expected, herdId },
    };
  }
  if (herd.breeding?.status === 'bred') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'herd is already bred' },
    };
  }
  // A sow's next litter cannot be booked before the published farrowing
  // interval. The timestamp is persisted at farrowing, so a caller cannot
  // forge readiness by resetting an age or condition argument.
  if (
    herd.speciesId === 'swine' &&
    herd.lastFarrowingYearIndex !== undefined &&
    herd.lastFarrowingDay !== undefined
  ) {
    const minIntervalDays =
      REPRODUCTION_CURVES['sow']?.targetCalvingIntervalDays ?? 160;
    const daysSinceFarrowing =
      state.clock.yearIndex * 365 +
      state.clock.day -
      (herd.lastFarrowingYearIndex * 365 + herd.lastFarrowingDay);
    if (daysSinceFarrowing >= 0 && daysSinceFarrowing < minIntervalDays) {
      return {
        state,
        code: 'REBREEDING_TOO_SOON',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason: 'sow is inside the target farrowing interval',
          daysSinceFarrowing,
          minIntervalDays,
        },
      };
    }
  }
  // The rebreeding interval measures from the last calving stamp, not the
  // dam's lifetime age: a cow that calved recently must wait out the voluntary
  // waiting period even when her age is well past the 450-day floor.
  const calvingClock = youngStockAgeFor(herd, state.clock);
  const daysSinceCalving = calvingClock.fromBirthStamp
    ? calvingClock.ageDays
    : undefined;
  const rebreedingDays = daysSinceCalving ?? herd.daysSinceBirth;
  const rebreeding = rebreedingStatus({
    species: expected,
    daysSinceBirth: rebreedingDays ?? 9_999,
    gestationDays: BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays,
  });
  if (rebreedingDays !== undefined && !rebreeding.eligible) {
    return {
      state,
      code: 'REBREEDING_TOO_SOON',
      data: {
        herdId,
        speciesId: herd.speciesId,
        daysSinceBirth: rebreedingDays,
        ...(daysSinceCalving === undefined ? {} : { daysSinceCalving }),
        voluntaryWaitDays: rebreeding.voluntaryWaitDays,
        daysUntilEligible: Math.max(
          0,
          rebreeding.voluntaryWaitDays - rebreedingDays,
        ),
      },
    };
  }
  // Readiness gate: open females at species age/condition floors settle. A
  // beef cow with no recorded age cannot prove she clears the 450-day floor,
  // so the gate stays conservative instead of assuming maturity.
  const readinessWindow = BREEDING_WINDOWS[breeding] ?? BREEDING_WINDOWS['cow'];
  if (readinessWindow !== undefined) {
    if (
      herd.speciesId === 'beef_cow_calf' &&
      herd.daysSinceBirth === undefined
    ) {
      return {
        state,
        code: 'BREEDING_NOT_READY',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason: 'age not recorded for the breeding-age floor',
          ageUnknown: true,
          minAgeDays: readinessWindow.minAgeDays,
        },
      };
    }
    const readinessAge = herd.daysSinceBirth ?? readinessWindow.minAgeDays;
    const readinessCondition = Math.max(
      1,
      Math.min(
        5,
        herd.conditionScore ??
          conditionScoreFromHealth(
            Math.max(0, Math.min(100, herd.healthPct ?? 100)),
          ),
      ),
    );
    const ready = breedingReady(
      {
        id: herd.id,
        ageDays: Math.max(0, readinessAge),
        conditionScore: readinessCondition,
        status: herd.breeding?.status ?? 'open',
        daysBred: Math.max(0, herd.breeding?.daysBred ?? 0),
      },
      breeding,
    );
    if (!ready) {
      const status = herd.breeding?.status ?? 'open';
      return {
        state,
        code: 'BREEDING_NOT_READY',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            status !== 'open'
              ? 'female is not open'
              : readinessAge < readinessWindow.minAgeDays
                ? 'under-age for breeding'
                : 'condition below the breeding floor',
          ...(status !== 'open'
            ? { status }
            : readinessAge < readinessWindow.minAgeDays
              ? {
                  ageDays: readinessAge,
                  minAgeDays: readinessWindow.minAgeDays,
                }
              : {
                  conditionScore: readinessCondition,
                  minConditionScore: readinessWindow.minConditionScore,
                }),
        },
      };
    }
  }
  // AI/conception layer: natural service always settles; AI settles on a
  // seeded conception roll from semen tier, heat detection and tank state.
  const method = stringArg(input, 'method') || 'natural';
  if (method !== 'natural' && method !== 'ai') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { method, allowed: ['natural', 'ai'] },
    };
  }
  const sireId = stringArg(input, 'sireId') || stringArg(input, 'sire_id');
  const publishedSireBirthWeightKg = defaultSireBirthWeightKg(herd.speciesId);
  const sireBirthWeightEpdKg = sireGrowthEpdKg(
    context?.catalog?.genetics?.reference_animals ?? [],
    sireId,
    herd.speciesId,
    'birth_weight',
  );
  const sireBirthWeightKg =
    sireBirthWeightEpdKg === 0
      ? publishedSireBirthWeightKg
      : epdAdjustedBirthWeightKg(
          publishedSireBirthWeightKg,
          sireBirthWeightEpdKg,
        );
  const sireWeightFromCatalog = sireBirthWeightEpdKg !== 0;
  const technicianId =
    stringArg(input, 'technicianId') || stringArg(input, 'aiTechnicianId');
  const tankLevel = numberArg(
    input,
    'nitrogenTankLevelPct',
    herd.breedingInputs?.nitrogenTankLevelPct ?? 100,
  );
  const breedingInputs = {
    ...(herd.breedingInputs ?? {}),
    ...(sireId === '' ? {} : { sireId }),
    ...(Number.isFinite(sireBirthWeightKg) && sireBirthWeightKg > 0
      ? { sireBirthWeightKg }
      : {}),
    ...(technicianId === '' ? {} : { technicianId }),
    nitrogenTankLevelPct: Math.max(0, Math.min(100, tankLevel)),
  };
  let ai: {
    readonly method: 'ai';
    readonly semenSku: string;
    readonly heatDetection: string;
    readonly probability: number;
    readonly conceived: boolean;
  } | null = null;
  let ledger = state.ledger;
  let finance = state.finance;
  const seedValue =
    typeof context?.seed === 'string' ? context.seed : 'farmbench';
  const runWeather = weatherForRunDay({
    seed: seedValue,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  const tMaxC = runWeather.tMaxC;
  const rhPct = runWeather.relativeHumidityPct;
  if (method === 'ai') {
    const semenSku = stringArg(input, 'semenSku') || 'standard';
    const heatDetection = stringArg(input, 'heatDetection') || 'observed';
    const conception = conceptionProbability({
      semenSku,
      heatDetection,
      nitrogenTankLevelPct: tankLevel,
      tMaxC,
      rhPct,
    });
    const feeCents =
      SEMEN_FEES_CENTS[conception.semenSku] ?? SEMEN_FEES_CENTS.standard;
    if (state.finance.cashCents < feeCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          requiredCents: feeCents,
        },
      };
    }
    // Each service pulls straws: the tank boils off 5 points a service.
    const usedTank = Math.max(0, tankLevel - 5);
    ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `AI service: ${herd.id}`,
      [
        {
          accountId: 'veterinary',
          direction: 'debit',
          amountCents: feeCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: feeCents },
      ],
    );
    finance = {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    };
    const draw = uniform(
      seedValue,
      'livestock',
      state.clock.day,
      rngPhaseCoordinate(
        state.clock.yearIndex,
        state.clock.phase,
        'ai_conception',
        herd.id,
      ),
      0,
    );
    const conceived = draw < conception.probability;
    ai = {
      method: 'ai' as const,
      semenSku: conception.semenSku,
      heatDetection,
      probability: conception.probability,
      conceived,
    };
    const aiInputs = {
      ...breedingInputs,
      semenSku: conception.semenSku,
      heatDetection,
      nitrogenTankLevelPct: usedTank,
    };
    if (!conceived) {
      const livestock = [...state.livestock];
      livestock[index] = {
        ...herd,
        breedingInputs: aiInputs,
      };
      return {
        state: { ...state, ledger, finance, livestock },
        code: 'CONCEPTION_FAILED',
        data: {
          herdId,
          speciesId: herd.speciesId,
          method: 'ai',
          semenSku: conception.semenSku,
          heatDetection,
          nitrogenTankLevelPct: usedTank,
          conceptionProbability: conception.probability,
          tMaxC,
          feeCents,
          note: 'heat missed or straws dead: fee spent, herd still open',
        },
      };
    }
  }
  let naturalConception: { readonly probability: number } | undefined;
  if (method === 'natural') {
    // Natural service settles on the same seeded conception authority as AI:
    // heat detection is unassisted and the nitrogen tank is not involved.
    naturalConception = conceptionProbability({
      semenSku: 'standard',
      heatDetection: 'none',
      nitrogenTankLevelPct: 100,
      tMaxC,
      rhPct,
    });
    const draw = uniform(
      seedValue,
      'livestock',
      state.clock.day,
      rngPhaseCoordinate(
        state.clock.yearIndex,
        state.clock.phase,
        'natural_conception',
        herd.id,
      ),
      0,
    );
    if (draw >= naturalConception.probability) {
      return {
        state,
        code: 'CONCEPTION_FAILED',
        data: {
          herdId,
          speciesId: herd.speciesId,
          method: 'natural',
          tMaxC,
          conceptionProbability: naturalConception.probability,
          note: 'seeded natural service failed: herd still open',
        },
      };
    }
  }
  const dueOrdinal =
    state.clock.yearIndex * 365 + state.clock.day + gestationDays;
  const item = {
    id: `BREED-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
    dueDay: ((dueOrdinal - 1) % 365) + 1,
    kind: 'parturition',
    // Forecast only: calving authority stays with `breeding.daysBred` at
    // Night; this due-date row must never be settled into a second birth.
    forecastOnly: true as const,
    amountCents: null,
    dueYearIndex: Math.floor((dueOrdinal - 1) / 365),
    productId: herd.speciesId,
    quantity: 1,
    unit: 'head',
  };
  const dystociaAdvisory =
    Number.isFinite(sireBirthWeightKg) && sireBirthWeightKg > 0
      ? dystociaRisk({
          speciesId: herd.speciesId,
          sireBirthWeightKg,
          ...(herd.avgWeightKg === undefined
            ? {}
            : { damWeightKg: herd.avgWeightKg }),
        })
      : null;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    breeding: { status: 'bred' as const, daysBred: 0, species: breeding },
    ...((sireId === '' &&
    !Number.isFinite(sireBirthWeightKg) &&
    technicianId === '' &&
    method === 'natural' &&
    herd.breedingInputs === undefined
      ? {}
      : {
          breedingInputs: {
            ...breedingInputs,
            ...(method === 'ai' && ai !== null
              ? {
                  semenSku: ai.semenSku,
                  heatDetection: ai.heatDetection,
                  nitrogenTankLevelPct: Math.max(
                    0,
                    (breedingInputs.nitrogenTankLevelPct ?? 100) - 5,
                  ),
                }
              : {}),
          },
        }) as object),
  };
  // A catalog sire is banked in the genetics ledger so calving can resolve its
  // EPDs by `sireId` and shift newborn weight from the published frame. The
  // ledger keeps plain EPD values, never catalog identity: detach the catalog
  // leaves here so the commit guard accepts self-contained numbers.
  const catalogSire = context?.catalog?.genetics?.reference_animals.find(
    (candidate) =>
      candidate.id === sireId &&
      candidate.role === 'sire' &&
      candidate.species_id === herd.speciesId,
  );
  const genetics =
    catalogSire === undefined
      ? state.genetics
      : appendGeneticsRecord(state.genetics, {
          id: catalogSire.id,
          herdId: herd.id,
          speciesId: herd.speciesId,
          role: 'sire',
          epds: detachCatalogReferences(catalogSire.epds, context?.catalog),
          status: 'active',
        });
  return {
    state: {
      ...state,
      ...(method === 'ai' ? { ledger, finance } : {}),
      livestock,
      scheduled: [
        // One forecast-only due row per herd: a rebreeding replaces the
        // previous forecast instead of shadowing it with the oldest date.
        ...state.scheduled.filter(
          (existing) =>
            !(
              existing.kind === 'parturition' &&
              existing.forecastOnly === true &&
              (existing.sourceHerdId === herd.id ||
                existing.id.startsWith(`BREED-${herd.id}-`))
            ),
        ),
        item,
      ],
      ...(genetics === state.genetics ? {} : { genetics }),
    },
    code: 'OK',
    data: {
      herdId,
      speciesId: herd.speciesId,
      gestationDays,
      scheduledId: item.id,
      breedingSpecies: breeding,
      rebreeding,
      method,
      ...(ai === null
        ? {}
        : {
            semenSku: ai.semenSku,
            conceptionProbability: ai.probability,
          }),
      ...(naturalConception === undefined
        ? {}
        : { conceptionProbability: naturalConception.probability }),
      sireBirthWeightKg,
      sireWeightSource: sireWeightFromCatalog ? 'catalog' : 'published-default',
      ...(ignoredBreedingArgs.length === 0
        ? {}
        : { ignoredArgs: [...ignoredBreedingArgs] }),
      ...(dystociaAdvisory === null
        ? {}
        : {
            dystociaSeverity: dystociaAdvisory.severity,
            dystociaNote: dystociaAdvisory.note,
          }),
    },
  };
}

/** Confirms pregnancy for a breeding female. */
function pregnancyCheckLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  // Palpation/ultrasound readout: flat $15 veterinary fee.
  const FEE_CENTS = 1500;
  if (state.finance.cashCents < FEE_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: FEE_CENTS,
      },
    };
  }
  const breeding = herd.breeding;
  const window =
    breeding?.status === 'bred'
      ? BREEDING_WINDOWS[breeding.species]
      : undefined;
  const breedingTag = breedingSpeciesForHerd(herd.speciesId);
  const calvingClock = youngStockAgeFor(herd, state.clock);
  const rebreeding =
    breedingTag === null
      ? undefined
      : rebreedingStatus({
          species: breedingTag,
          daysSinceBirth:
            (calvingClock.fromBirthStamp
              ? calvingClock.ageDays
              : herd.daysSinceBirth) ?? 0,
          gestationDays:
            window?.gestationDays ??
            BREEDING_WINDOWS[breedingTag]?.gestationDays ??
            283,
          bred: breeding?.status === 'bred',
        });
  const bred = breeding?.status === 'bred';
  // The paid readout becomes a bounded, durable herd-health record.
  const recorded = recordHealthTaskOutcome(
    state,
    herdId,
    'preg_check',
    bred ? 1 : 0,
    state.clock,
  );
  if (!recorded.ok) {
    return { state, code: recorded.code, data: { herdId } };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Pregnancy check: ${herd.id}`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
      { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
    ],
  );
  const stampId =
    recorded.state.livestock
      .find((candidate) => candidate.id === herdId)
      ?.healthProgramme?.tasks.find((task) => task.kind === 'preg_check')?.id ??
    null;
  return {
    state: {
      ...recorded.state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      herdId,
      bred,
      daysBred: bred ? (breeding?.daysBred ?? 0) : 0,
      pregCheckRecordId: stampId,
      ...(window === undefined
        ? {}
        : {
            gestationDays: window.gestationDays,
            dueInDays: window.gestationDays - (breeding?.daysBred ?? 0),
          }),
      ...(rebreeding === undefined ? {} : { rebreeding }),
    },
  };
}

/** Assists a birth and records calving risk. */
function assistBirthLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  // Attended delivery within the last week of gestation: immediate calving
  // plus a $30 fee. Earlier attempts are refused (nothing to deliver).
  const breeding = herd.breeding;
  const window =
    breeding?.status === 'bred'
      ? BREEDING_WINDOWS[breeding.species]
      : undefined;
  if (
    breeding?.status !== 'bred' ||
    window === undefined ||
    breeding.daysBred < window.gestationDays - 7
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        reason: 'no birth is due within the assist window',
        daysBred: breeding?.daysBred ?? 0,
      },
    };
  }
  // Jack is cheap, vet is safe, section saves the calf at surgical cost; hard pulls lose severe cases.
  const method = stringArg(input, 'method') || 'jack';
  if (method !== 'jack' && method !== 'vet' && method !== 'section') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { method, allowed: ['jack', 'vet', 'section'] },
    };
  }
  // Dam-side risk shares the automatic tick's synthesis so an unweighed sire
  // rolls the same watch/severe risk the status readout publishes.
  const damRisk = damSideDystociaRisk(herd);
  const riskHerd =
    damRisk.sireWeightKnown || damRisk.score <= 0
      ? herd
      : herdWithDamSideDystociaWeight(herd, damRisk);
  const risk = dystociaRisk({
    speciesId: riskHerd.speciesId,
    ...(riskHerd.breedingInputs?.sireBirthWeightKg === undefined
      ? {}
      : { sireBirthWeightKg: riskHerd.breedingInputs.sireBirthWeightKg }),
    ...(riskHerd.avgWeightKg === undefined
      ? {}
      : { damWeightKg: riskHerd.avgWeightKg }),
  });
  const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
  // Assisted-birth skill comes from the assigned worker, never the caller.
  const operatorSkill = Math.max(
    0,
    Math.min(1, routineOperatorSkill(state, operatorId)),
  );
  const FEE_CENTS =
    method === 'section'
      ? ASSIST_FEES_CENTS.section
      : method === 'vet'
        ? ASSIST_FEES_CENTS.vet
        : ASSIST_FEES_CENTS.jack;
  if (state.finance.cashCents < FEE_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: FEE_CENTS,
      },
    };
  }
  let calfLost = false;
  let damHealthPenalty = 0;
  const seedValue =
    typeof context?.seed === 'string' ? context.seed : 'farmbench';
  if (method === 'section') {
    // The section ladder top: the calf always lives, the dam pays a week.
    damHealthPenalty = 5;
  } else if (method === 'vet' && risk.severity !== 'routine') {
    // The vet call saves most severe cases but not all: a residual seeded
    // loss keeps the section ladder top meaningfully better than the vet.
    const draw = uniform(
      seedValue,
      'livestock',
      state.clock.day,
      rngPhaseCoordinate(
        state.clock.yearIndex,
        state.clock.phase,
        'assist_birth_vet',
        herd.id,
      ),
      1,
    );
    if (draw < risk.jackLossProbability * 0.25 * (2 - operatorSkill)) {
      calfLost = true;
      damHealthPenalty = 6;
    }
  } else if (method === 'jack' && risk.severity !== 'routine') {
    const draw = uniform(
      seedValue,
      'livestock',
      state.clock.day,
      rngPhaseCoordinate(
        state.clock.yearIndex,
        state.clock.phase,
        'assist_birth',
        herd.id,
      ),
      1,
    );
    if (draw < risk.jackLossProbability * (2 - operatorSkill)) {
      calfLost = true;
      damHealthPenalty = 8;
    } else if (draw < risk.assistedProbability) {
      damHealthPenalty = 3;
    }
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Assisted birth: ${herd.id}`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
      { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
    ],
  );
  const livestock = [...state.livestock];
  // An embryo-transfer pregnancy ends at this birth: drop the donor stamp
  // without writing an `undefined` own property into persisted state.
  const { embryoDonorGenetics: _assistBirthDonor, ...herdBeforeAssistBirth } =
    herd;
  // Same litter authority as the automatic calving path: ewe litters carry
  // the published average through the persisted accumulator.
  const { litter, remainder } = herdCalvingLitter(
    breeding.species,
    herd.litterAccumulator ?? 0,
  );
  const birthed = recordHerdBirth(
    {
      ...herdBeforeAssistBirth,
      head: calfLost ? herd.head : herd.head + litter,
      healthPct: Math.max(0, (herd.healthPct ?? 100) - damHealthPenalty),
      litterAccumulator: remainder,
      ...(calfLost ? {} : { newbornHead: litter }),
      breeding: {
        status: 'open' as const,
        daysBred: 0,
        species: breeding.species,
      },
      ...(herd.speciesId === 'dairy_cow'
        ? { lactationDay: 0, mastitis: 0, scc: 80, missedMilkings: 0 }
        : {}),
    },
    state.clock,
    litter * COLOSTRUM_LITRES_PER_CALF,
  );
  livestock[index] = calfLost
    ? appendHerdMovement(birthed, {
        kind: 'death',
        head: 1,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        premisesId: birthed.premisesId ?? `PREM-${herd.id}`,
        note: 'calf lost to a hard jack pull',
      })
    : appendHerdMovement(birthed, {
        kind: 'birth',
        head: litter,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        premisesId: birthed.premisesId ?? `PREM-${herd.id}`,
        note: 'assisted birth',
      });
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      livestock,
    },
    code: calfLost ? 'DYSTOCIA_LOSS' : 'OK',
    data: {
      herdId,
      calved: !calfLost,
      calfLost,
      method,
      feeCents: FEE_CENTS,
      operatorSkill,
      dystociaSeverity: risk.severity,
      dystociaNote: risk.note,
      litter,
    },
  };
}

/** Sets the milking schedule for dairy stock. */
function setMilkingLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  if (herd.speciesId !== 'dairy_cow') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'milking routine applies to dairy cows' },
    };
  }
  const times = numberArg(
    input,
    'timesPerDay',
    numberArg(input, 'times_per_day', 0),
  );
  if (times !== 2 && times !== 3) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { timesPerDay: times, allowed: [2, 3] },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    milkingsPerDay: times as 2 | 3,
  };
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId,
      milkingsPerDay: times,
      note:
        times === 3
          ? '3x milking lifts yield ~15% but doubles mastitis pressure'
          : undefined,
    },
  };
}

/** Applies a treatment and records withdrawal periods. */
function treatLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  const product = stringArg(input, 'product') || stringArg(input, 'productId');
  const doseMlPerHead = numberArg(
    input,
    'doseMlPerHead',
    numberArg(input, 'dose_ml_per_head', Number.NaN),
  );
  const doseMgPerKg = numberArg(
    input,
    'doseMgPerKg',
    numberArg(input, 'dose_mg_per_kg', Number.NaN),
  );
  const route = stringArg(input, 'route');
  const withdrawalNote = stringArg(input, 'withdrawalNote');
  const durationDays = numberArg(
    input,
    'durationDays',
    numberArg(input, 'duration_days', Number.NaN),
  );
  // Restricted products require a live vet script resolved from persisted
  // state, never a caller-attested id. The caller keys are echoed as ignored so
  // a forged script cannot clear the gate.
  const ignoredVetScriptArgs = ['vetScriptId', 'vet_script_id'].filter(
    (key) => input[key] !== undefined,
  );
  const vetScriptId = vetScriptFor(state, herd.id, 'vet_visit')?.id ?? '';
  const requestedWithdrawal = numberArg(input, 'withdrawalTicks', -1);
  const weightKg =
    herd.avgWeightKg ??
    (Number.isFinite(numberArg(input, 'weightKg', Number.NaN))
      ? numberArg(input, 'weightKg', 0)
      : undefined);
  // Wrong product blocks, under-dose fails the cure, overdose extends withdrawal; sale stays gated.
  const precision = assessTreatmentPrecision({
    speciesId: herd.speciesId,
    product: product === '' ? 'antibiotic' : product,
    ...(Number.isFinite(doseMlPerHead) ? { doseMlPerHead } : {}),
    ...(Number.isFinite(doseMgPerKg) && doseMgPerKg > 0 ? { doseMgPerKg } : {}),
    ...(weightKg === undefined ? {} : { weightKg }),
    ...(route === '' ? {} : { route }),
    ...(Number.isSafeInteger(durationDays) && durationDays > 0
      ? { durationDays }
      : {}),
    ...(vetScriptId === '' ? {} : { vetScriptId }),
    ...(requestedWithdrawal >= 0
      ? { requestedWithdrawalTicks: requestedWithdrawal }
      : {}),
    // The engine re-verifies the script against persisted state; the tool's
    // resolved id is only an input to that check, never an authority.
    state,
    herdId,
  });
  if (!precision.allowed) {
    return {
      state,
      code: precision.code,
      data: {
        herdId,
        product,
        speciesId: herd.speciesId,
        reason: precision.note,
      },
    };
  }
  if (product.length === 0) {
    return { state, code: 'VALIDATION_ERROR', data: { product } };
  }
  const labelProduct = product === '' ? 'antibiotic' : product;
  const labelRule = TREATMENT_PRODUCT_RULES.find(
    (candidate) => candidate.productId === labelProduct,
  );
  const labelWithdrawalTicks =
    labelRule === undefined
      ? 0
      : precision.doseAssessment === 'over_dose'
        ? Math.ceil(labelRule.defaultWithdrawalTicks * 1.5)
        : labelRule.defaultWithdrawalTicks;
  if (requestedWithdrawal >= 0 && requestedWithdrawal < labelWithdrawalTicks) {
    return {
      state,
      code: 'WITHDRAWAL_TOO_SHORT',
      data: {
        herdId,
        product: labelProduct,
        requestedWithdrawal,
        minimumWithdrawalTicks: labelWithdrawalTicks,
      },
    };
  }
  const withdrawalTicks = Math.max(
    requestedWithdrawal,
    precision.withdrawalTicks,
  );
  if (!Number.isSafeInteger(withdrawalTicks) || withdrawalTicks < 0) {
    return { state, code: 'VALIDATION_ERROR', data: { withdrawalTicks } };
  }
  // Batch by default (headCount = cohort); individual opt-in via
  // animalIds[] ≤ cap (paginated). Cohort/animal scoping is validated here.
  const scope = parseAnimalScope(input, herd);
  if (scope.error !== undefined) {
    return {
      state,
      code:
        scope.error.code === 'ANIMAL_NOT_FOUND'
          ? 'ANIMAL_NOT_FOUND'
          : 'VALIDATION_ERROR',
      data: { herdId, ...scope.error.detail },
    };
  }
  const scopedAnimalIds = scope.animalIds;
  if (
    scopedAnimalIds !== undefined &&
    scopedAnimalIds.length > ANIMAL_IDS_PER_OP_CAP
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'animalIds exceeds cap' },
    };
  }
  // The drug is not free: price the product per treated head from the same
  // published rule the dose/withdrawal gate uses, and post once only on an
  // accepted treatment. An under-funded farm cannot treat without cash.
  const treatedHead =
    scopedAnimalIds !== undefined && scopedAnimalIds.length > 0
      ? scopedAnimalIds.length
      : Math.max(0, herd.head);
  const treatmentCostCents = (labelRule?.costCents ?? 0) * treatedHead;
  if (treatmentCostCents > 0 && state.finance.cashCents < treatmentCostCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        herdId,
        product: labelProduct,
        costCents: treatmentCostCents,
        cashCents: state.finance.cashCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const ledger =
    treatmentCostCents > 0
      ? postLedgerEntry(state.ledger, state.clock, `Treatment: ${herd.id}`, [
          {
            accountId: 'veterinary',
            direction: 'debit',
            amountCents: treatmentCostCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: treatmentCostCents,
          },
        ])
      : state.ledger;
  const finance =
    treatmentCostCents > 0
      ? {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        }
      : state.finance;
  const record = recordTreatment(
    herd.id,
    product,
    state.clock.ticks,
    withdrawalTicks,
    scopedAnimalIds,
    treatmentIdSuffix(herd.treatments ?? [], herd.id, state.clock.ticks),
  );
  const livestock = [...state.livestock];
  // Mastitis treatment clears active cases only at a curing dose
  // (withdrawal still applies); under-dosed courses keep the disease.
  const clearsMastitis =
    precision.clearsCondition &&
    (/mastitis/i.test(product) || product === 'mastitis-antibiotic') &&
    (herd.mastitis ?? 0) > 0;
  const precisionRecord = {
    treatmentId: record.id,
    productId: product.slice(0, 64),
    ...(Number.isFinite(doseMlPerHead) ? { doseMlPerHead } : {}),
    ...(Number.isFinite(doseMgPerKg) && doseMgPerKg > 0 ? { doseMgPerKg } : {}),
    ...(route === '' ? {} : { route: route.slice(0, 64) }),
    ...(Number.isSafeInteger(durationDays) && durationDays > 0
      ? { durationDays }
      : {}),
    ...(vetScriptId === '' ? {} : { vetScriptId: vetScriptId.slice(0, 64) }),
    ...(withdrawalNote === '' ? {} : { withdrawalNote }),
    speciesId: herd.speciesId,
  };
  // Per-head withdrawal: treated animals carry withdrawalUntilDay; the
  // herd treatment list keeps the group record for legacy sale gates.
  const withdrawalDays = Math.ceil(withdrawalTicks / 4);
  const untilDay = state.clock.day + withdrawalDays;
  const untilYear = state.clock.yearIndex + Math.floor((untilDay - 1) / 365);
  const normDay = ((untilDay - 1) % 365) + 1;
  let individuals = herd.individuals;
  if (scopedAnimalIds !== undefined && scopedAnimalIds.length > 0) {
    const wanted = new Set(scopedAnimalIds);
    const base = herd.individuals ?? ensureIndividuals(herd).animals;
    individuals = base.map((animal) =>
      wanted.has(animal.id)
        ? {
            ...animal,
            healthStatus: 'treated' as const,
            withdrawalUntilDay: normDay,
            withdrawalUntilYearIndex: untilYear,
            withdrawalUntilTick: state.clock.ticks + withdrawalTicks,
          }
        : animal,
    );
  }
  livestock[index] = {
    ...herd,
    treatments: [...(herd.treatments ?? []), record],
    treatmentPrecision: [
      ...(herd.treatmentPrecision ?? []).filter(
        (entry) => entry.treatmentId !== record.id,
      ),
      precisionRecord,
    ].slice(-16),
    ...(clearsMastitis ? { mastitis: 0 } : {}),
    ...(individuals === undefined ? {} : { individuals }),
  };
  return {
    state: { ...state, livestock, ledger, finance },
    code: precision.code === 'TREATMENT_OK' ? 'OK' : precision.code,
    data: {
      herdId,
      treatmentId: record.id,
      costCents: treatmentCostCents,
      withdrawalTicks,
      doseAssessment: precision.doseAssessment,
      precisionNote: precision.note,
      ...(clearsMastitis ? { mastitisCleared: true } : {}),
      ...(scope.cohortId === undefined ? {} : { cohortId: scope.cohortId }),
      ...(scopedAnimalIds === undefined ? {} : { animalIds: scopedAnimalIds }),
      ...(scope.tag === undefined ? {} : { tag: scope.tag }),
      ...(ignoredVetScriptArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredVetScriptArgs }),
    },
  };
}

/** Reports or adjusts livestock microclimate. */
function microclimateLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  // Thermal micro-environments on top of housing: brooder temperature,
  // farrowing creep warmth and predator proofing, each priced.
  const brooderTempC = numberArg(
    input,
    'brooderTempC',
    numberArg(input, 'brooder_temp_c', Number.NaN),
  );
  const creepRaw = input['creepZoneWarmed'] ?? input['creep_zone_warmed'];
  const proofRaw = input['predatorProofed'] ?? input['predator_proofed'];
  const airflowHours = numberArg(input, 'airflowHours', Number.NaN);
  if (
    !Number.isFinite(brooderTempC) &&
    typeof creepRaw !== 'boolean' &&
    typeof proofRaw !== 'boolean' &&
    !Number.isFinite(airflowHours)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason:
          'microclimate needs brooderTempC, creepZoneWarmed, predatorProofed or airflowHours',
      },
    };
  }
  if (typeof creepRaw === 'boolean' && herd.speciesId !== 'swine') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'creepZoneWarmed applies to swine farrowing herds only',
        speciesId: herd.speciesId,
      },
    };
  }
  if (
    Number.isFinite(brooderTempC) &&
    (brooderTempC < 20 || brooderTempC > 45)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { brooderTempC, range: [20, 45] },
    };
  }
  if (
    Number.isFinite(airflowHours) &&
    (airflowHours < 0 || airflowHours > 24)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { airflowHours, range: [0, 24] },
    };
  }
  let feeCents = 0;
  if (Number.isFinite(brooderTempC) && brooderTempC !== herd.brooderTempC) {
    feeCents += 3000;
  }
  if (
    Number.isFinite(airflowHours) &&
    airflowHours !== (herd.ventilationAirflowHours ?? 0)
  ) {
    feeCents += 4000;
  }
  if (typeof creepRaw === 'boolean' && creepRaw !== herd.creepZoneWarmed) {
    feeCents += 2000;
  }
  if (typeof proofRaw === 'boolean' && proofRaw !== herd.predatorProofed) {
    feeCents += 5000;
  }
  if (feeCents > 0 && state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: feeCents,
      },
    };
  }
  const ledger =
    feeCents > 0
      ? postLedgerEntry(state.ledger, state.clock, `Microclimate: ${herd.id}`, [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: feeCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: feeCents },
        ])
      : state.ledger;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    ...(Number.isFinite(brooderTempC) ? { brooderTempC } : {}),
    ...(typeof creepRaw === 'boolean' ? { creepZoneWarmed: creepRaw } : {}),
    ...(typeof proofRaw === 'boolean' ? { predatorProofed: proofRaw } : {}),
    ...(Number.isFinite(airflowHours)
      ? { ventilationAirflowHours: airflowHours }
      : {}),
  };
  return {
    state: {
      ...state,
      ledger,
      finance:
        feeCents > 0
          ? {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            }
          : state.finance,
      livestock,
    },
    code: 'OK',
    data: {
      herdId,
      ...(Number.isFinite(brooderTempC) ? { brooderTempC } : {}),
      ...(typeof creepRaw === 'boolean' ? { creepZoneWarmed: creepRaw } : {}),
      ...(typeof proofRaw === 'boolean' ? { predatorProofed: proofRaw } : {}),
      ...(Number.isFinite(airflowHours) ? { airflowHours } : {}),
      feeCents,
    },
  };
}

/** Services the dairy nitrogen/tank system. */
function tankServiceLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  // Nitrogen-tank top-up: dead straws breed nothing.
  const prior = herd.breedingInputs?.nitrogenTankLevelPct ?? 100;
  const service = nitrogenServiceFee(prior);
  if (service.feeCents > 0 && state.finance.cashCents < service.feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: service.feeCents,
      },
    };
  }
  const ledger =
    service.feeCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Nitrogen service: ${herd.id}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: service.feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: service.feeCents,
            },
          ],
        )
      : state.ledger;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    breedingInputs: {
      ...(herd.breedingInputs ?? {}),
      nitrogenTankLevelPct: service.restoredPct,
    },
  };
  return {
    state: {
      ...state,
      ledger,
      finance:
        service.feeCents > 0
          ? {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            }
          : state.finance,
      livestock,
    },
    code: 'OK',
    data: {
      herdId,
      priorTankLevelPct: prior,
      nitrogenTankLevelPct: service.restoredPct,
      feeCents: service.feeCents,
    },
  };
}

/** Dispatches routine husbandry procedures recorded on the herd. */
function routineProcedureHusbandry(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const action = stringArg(input, 'action') || '';
  if (!isRoutineProcedure(action)) {
    return { state, code: 'UNKNOWN_PROCEDURE', data: { action } };
  }
  const alreadyRecorded = (herd.procedures ?? []).some(
    (record) =>
      record.procedureId === action &&
      record.yearIndex === state.clock.yearIndex &&
      record.day === state.clock.day,
  );
  if (alreadyRecorded) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId: herd.id,
        action,
        reason: 'routine procedure already recorded for this tick',
      },
    };
  }
  const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
  const skill = routineOperatorSkill(state, operatorId);
  const result = applyRoutineProcedure(
    state,
    herd.id,
    action,
    skill,
    state.clock,
    context?.seed ?? 'farmbench',
    operatorId,
  );
  if (!result.ok) {
    return {
      state,
      code: result.code,
      data: {
        herdId: herd.id,
        action,
        ...(result.code === 'OPERATOR_NOT_QUALIFIED'
          ? { enablingTool: 'manage_workforce' }
          : result.code === 'SKILL_TOO_LOW'
            ? { enablingTool: 'train_worker' }
            : {}),
      },
    };
  }
  return {
    state: result.state,
    code: 'OK',
    data: {
      herdId: herd.id,
      action,
      costCents: Math.max(
        1,
        Math.round(
          ROUTINE_PROCEDURES[action].costCents * Math.max(1, herd.head),
        ),
      ),
      complication: result.complication,
    },
  };
}

/** Clears the pending complication follow-up deadlines on a herd. */
function followUpRoutineProcedure(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const action = stringArg(input, 'action') || 'follow_up';
  const procedureFilter = stringArgAny(input, 'procedureId', 'procedure');
  const outstanding = outstandingProcedureFollowUps(herd.procedures).filter(
    (record) =>
      procedureFilter.length === 0 || record.procedureId === procedureFilter,
  );
  if (outstanding.length === 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId: herd.id,
        action,
        reason: 'no outstanding procedure follow-up',
      },
    };
  }
  const clearedIds = new Set(outstanding.map((record) => record.id));
  const procedures = (herd.procedures ?? []).map((record) =>
    clearedIds.has(record.id)
      ? { ...record, followUpCompletedDay: state.clock.day }
      : record,
  );
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, procedures };
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId: herd.id,
      action,
      procedureIds: outstanding.map((record) => record.procedureId),
      clearedCount: outstanding.length,
      followUpDueDay: outstanding[0]?.followUpDueDay,
      followUpCompletedDay: state.clock.day,
      costCents: 0,
    },
  };
}

/** Consumes a term pregnancy, adds the litter and banks a live colostrum reserve. */
function parturitionLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const herdId = herd.id;
  const breeding = herd.breeding;
  const expected = breedingSpeciesForHerd(herd.speciesId);
  const window =
    breeding?.status === 'bred'
      ? BREEDING_WINDOWS[breeding.species]
      : undefined;
  if (expected === null || breeding === undefined || window === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'no gestation is in progress' },
    };
  }
  if (breeding.status !== 'bred' || breeding.species !== expected) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'herd is not bred to its canonical species' },
    };
  }
  if (breeding.daysBred < window.gestationDays) {
    return {
      state,
      code: 'NOT_DUE',
      data: {
        herdId,
        daysBred: breeding.daysBred,
        gestationDays: window.gestationDays,
        dueInDays: window.gestationDays - breeding.daysBred,
      },
    };
  }
  const calving = advanceGestation(
    {
      id: herd.id,
      ageDays: window.minAgeDays + 1,
      conditionScore: Math.max(1, Math.min(5, (herd.healthPct ?? 100) / 20)),
      status: 'bred',
      daysBred: breeding.daysBred - 1,
    },
    breeding.species,
  );
  if (!calving.calved) {
    return {
      state,
      code: 'NOT_DUE',
      data: {
        herdId,
        daysBred: breeding.daysBred,
        gestationDays: window.gestationDays,
      },
    };
  }
  const litterSpecies =
    herd.breeding?.species ?? herdBreedingSpecies(herd.speciesId) ?? 'cow';
  const litter = Math.max(
    1,
    Math.round(REPRODUCTION_CURVES[litterSpecies]?.litterSize ?? 1),
  );
  const calvingGenetics = writeHerdCalvingGenetics(state, herd, litter, {
    seed: context?.seed ?? 'farmbench',
  });
  const colostrumReserveL = litter * COLOSTRUM_LITRES_PER_CALF;
  // The ET pregnancy is over: clear the donor stamp so it cannot leak into the
  // dam's next, naturally-sired calf, without persisting an `undefined` key.
  const { embryoDonorGenetics: _parturitionDonor, ...herdBeforeParturition } =
    herd;
  const birthed = recordHerdBirth(
    {
      ...herdBeforeParturition,
      head: herd.head + litter,
      newbornHead: litter,
      breeding: { status: 'open', daysBred: 0, species: breeding.species },
      ...(herd.speciesId === 'dairy_cow'
        ? { lactationDay: 0, mastitis: 0, scc: 80, missedMilkings: 0 }
        : {}),
    },
    state.clock,
    colostrumReserveL,
  );
  // A sow's next litter cannot be booked before the published farrowing
  // interval. Mirror the Night path so the explicit parturition tool stamps
  // the same `lastFarrowing*` clock the breed gate reads.
  const birthedWithFarrowing =
    herd.speciesId === 'swine'
      ? {
          ...birthed,
          lastFarrowingYearIndex: state.clock.yearIndex,
          lastFarrowingDay: state.clock.day,
        }
      : birthed;
  const livestock = [...state.livestock];
  livestock[index] = appendHerdMovement(birthedWithFarrowing, {
    kind: 'birth',
    head: litter,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    premisesId: birthedWithFarrowing.premisesId ?? `PREM-${herd.id}`,
    note: 'parturition completed',
  });
  return {
    state: {
      ...state,
      livestock,
      ...(calvingGenetics.genetics === undefined
        ? {}
        : { genetics: calvingGenetics.genetics }),
    },
    code: 'OK',
    data: {
      herdId,
      calved: true,
      headGained: litter,
      geneticsRecords: calvingGenetics.records.length,
      ...(calvingGenetics.sireId === undefined
        ? {}
        : { sireId: calvingGenetics.sireId }),
      colostrumReserveL,
      colostrum: colostrumStatus(livestock[index] as HerdState, state.clock),
    },
  };
}

const HUSBANDRY_ACTION_HANDLERS: Readonly<
  Record<string, HusbandryActionHandler>
> = {
  dry_off: dryOffLivestock,
  cohort: cohortStatusLivestock,
  batch_status: cohortStatusLivestock,
  breed: breedLivestock,
  parturition: parturitionLivestock,
  calving: parturitionLivestock,
  pregnancy_check: pregnancyCheckLivestock,
  assist_birth: assistBirthLivestock,
  call_vet: callVetLivestock,
  set_milking: setMilkingLivestock,
  treat: treatLivestock,
  microclimate: microclimateLivestock,
  tank_service: tankServiceLivestock,
  dehorn: routineProcedureHusbandry,
  castrate: routineProcedureHusbandry,
  tag_id: routineProcedureHusbandry,
  hoof_trim: routineProcedureHusbandry,
  dental: routineProcedureHusbandry,
  pen_cleaning: routineProcedureHusbandry,
  follow_up: followUpRoutineProcedure,
};

/** Husbandry action names accepted by `manage_livestock`. */
export const HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS: readonly string[] =
  Object.keys(HUSBANDRY_ACTION_HANDLERS);
