/** Implements the livestock action handlers exposed through the agent tool registry. */

import {
  dailyMilkKg,
  deriveMilkComponents,
  dryOffEconomics,
  milkComponentPricing,
  rebreedingStatus,
} from '../engine/dairy-operations.ts';
import { accountBalanceCents, post } from '../engine/ledger.ts';
import type { BreedingSpecies } from '../engine/livestock-breeding.ts';
import { BREEDING_WINDOWS } from '../engine/livestock-breeding.ts';
import {
  clearHerdDisease,
  herdQuarantined,
} from '../engine/livestock-disease.ts';
import {
  checkLivestockSaleAllowed,
  cohortStatus,
  recordTreatment,
} from '../engine/livestock-health.ts';
import { appendHerdMovement } from '../engine/livestock-movements.ts';
import { recordHerdBirth } from '../engine/livestock-nutrition.ts';
import {
  feedQualityFromValue,
  waterFreezeFraction,
  waterQualityFromTest,
} from '../engine/livestock-reserves.ts';
import {
  herdWelfare,
  recordWelfareViolation,
  transportWelfare,
} from '../engine/livestock-welfare.ts';
import type { FarmState } from '../engine/state/types.ts';
import { dailyWeather } from '../engine/weather.ts';
import {
  manageLivestockDepth,
  manageProcessorQueue,
} from './registry-livestock-depth.ts';
import { manageLivestockFollowups } from './registry-livestock-followups.ts';
import { breedingSpeciesForHerd } from './registry-livestock-sales.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';

/** Applies the requested changes to livestock and reports the resulting state. */
export function manageLivestock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const herdId = stringArg(input, 'herdId');
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];

  if (action === 'inspect') {
    return {
      state,
      code: 'OK',
      data: herd === undefined ? state.livestock : herd,
    };
  }
  if (action === 'processor_queue') return manageProcessorQueue(state, args);

  if (herd === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }

  if (action === 'feed') {
    const animal = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    const lotId = stringArg(input, 'inventoryLotId');
    const quantityKg = numberArg(input, 'quantityKg', 0);
    const lotIndex = state.inventory.findIndex((lot) => lot.id === lotId);
    const lot = state.inventory[lotIndex];
    if (animal === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'livestock catalog is unavailable' },
      };
    }
    if (
      lot === undefined ||
      lot.unit !== 'kg' ||
      !animal.feed.includes(lot.productId)
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId: lotId, speciesId: herd.speciesId },
      };
    }
    if (
      !Number.isSafeInteger(quantityKg) ||
      quantityKg <= 0 ||
      quantityKg > lot.quantity
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { quantityKg, availableKg: lot.quantity },
      };
    }
    const valueCents =
      quantityKg === lot.quantity
        ? lot.valueCents
        : Math.round((lot.valueCents * quantityKg) / lot.quantity);
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - quantityKg,
      valueCents: lot.valueCents - valueCents,
    };
    const livestock = [...state.livestock];
    // TMR top-dress: feeding a mixed ration lifts dairy yield for 7 days.
    const fedTMR =
      herd.speciesId === 'dairy_cow' && lot.productId === 'tmr-ration';
    const untilDay = state.clock.day + 7;
    const feedReserveKg = (herd.feedReserveKg ?? 0) + quantityKg;
    const feedReserveValueCents =
      (herd.feedReserveValueCents ?? 0) + valueCents;
    livestock[index] = {
      ...herd,
      feedReserveKg,
      feedReserveValueCents,
      feedQuality: {
        qualityScore: feedQualityFromValue(
          feedReserveValueCents / Math.max(1, feedReserveKg),
        ),
        sourceId: lot.id,
        testedYearIndex: state.clock.yearIndex,
        testedDay: state.clock.day,
      },
      ...(fedTMR
        ? {
            fedTMRUntilDay: untilDay > 365 ? untilDay - 365 : untilDay,
            fedTMRUntilYear:
              untilDay > 365
                ? state.clock.yearIndex + 1
                : state.clock.yearIndex,
          }
        : {}),
    };
    const next = { ...state, inventory, livestock };
    return { state: next, code: 'OK', data: livestock[index] };
  }

  if (action === 'collect') {
    const animal = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    const productId = stringArg(input, 'product');
    const product = context?.catalog?.products.products.find(
      (candidate) => candidate.id === productId,
    );
    if (animal === undefined || product === undefined) {
      return {
        state,
        code: 'UNKNOWN_ID',
        data: { herdId, productId },
      };
    }
    if (
      product.category !== 'livestock' ||
      !animal.products.includes(productId)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          herdId,
          productId,
          reason: 'product is not produced by this herd',
        },
      };
    }
    // Dairy mechanization gate: milking requires a parlor (canonical §4.3 gap
    // now blocking instead of unmodeled).
    if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
      const hasParlor = state.machinery.machines.some(
        (m) => m.equipmentId === 'milking_parlor',
      );
      if (!hasParlor) {
        return {
          state,
          code: 'PREREQUISITE',
          data: { prerequisite: 'milking_parlor', herdId },
        };
      }
    }
    const stockUnits = Math.floor(herd.productUnits ?? 0);
    if (stockUnits <= 0) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { herdId, productId },
      };
    }
    const unitsPerPriceUnit =
      product.id === 'eggs' && product.base_price.unit === 'dozen' ? 12 : 1;
    const inventoryUnit =
      unitsPerPriceUnit === 12 ? 'egg' : product.base_price.unit;
    // Milk quality: withdrawal-active or high-SCC milk is dumped, not stored.
    // Below the dump threshold the bulk tank settles on fat/protein component
    // values and an SCC discount (provisional provisional grid).
    let sccApplied: number | undefined;
    let milkPricing:
      | {
          readonly fatPct: number;
          readonly proteinPct: number;
          readonly componentMultiplier: number;
          readonly sccDiscount: number;
          readonly netMultiplier: number;
        }
      | undefined;
    if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
      const eligibility = checkLivestockSaleAllowed(
        herd.id,
        herd.treatments ?? [],
        state.clock.ticks,
      );
      if (!eligibility.allowed) {
        return {
          state,
          code: 'WITHDRAWAL_BLOCKED',
          data: {
            herdId,
            withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
            blockingTreatmentId: eligibility.blockingTreatmentId,
          },
        };
      }
      sccApplied = herd.scc ?? 100;
      if (sccApplied > 400) {
        return {
          state,
          code: 'SALE_BLOCKED',
          data: {
            herdId,
            productId,
            reason: 'SCC above 400: milk dumped, treat mastitis',
            scc: sccApplied,
          },
        };
      }
      const components = deriveMilkComponents({
        daysInMilk: herd.lactationDay ?? 0,
        scc: sccApplied,
        mastitisCases: herd.mastitis ?? 0,
      });
      milkPricing = milkComponentPricing({
        ...components,
        scc: sccApplied,
      });
    }
    const valueCents = Math.max(
      0,
      Math.round(
        ((product.base_price.amount_cents * stockUnits) / unitsPerPriceUnit) *
          (milkPricing?.netMultiplier ?? 1),
      ),
    );
    if (!Number.isSafeInteger(valueCents) || valueCents <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { productId, stockUnits, valueCents },
      };
    }
    const lotId = `LIV-${herd.id}-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
    const ledger = post(state.ledger, state.clock, `Collect ${productId}`, [
      { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: valueCents,
      },
    ]);
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      productUnits: (herd.productUnits ?? 0) - stockUnits,
      ...(herd.speciesId === 'dairy_cow' && productId === 'milk'
        ? {
            lastMilkDay: state.clock.day,
            lastMilkYear: state.clock.yearIndex,
            missedMilkings: 0,
          }
        : {}),
    };
    return {
      state: {
        ...state,
        inventory: [
          ...state.inventory,
          {
            id: lotId,
            productId,
            quantity: stockUnits,
            unit: inventoryUnit,
            valueCents,
          },
        ],
        ledger,
        livestock,
      },
      code: 'OK',
      data: {
        lotId,
        productId,
        quantity: stockUnits,
        unit: inventoryUnit,
        valueCents,
        ...(sccApplied === undefined || milkPricing === undefined
          ? {}
          : {
              scc: sccApplied,
              milkFatPct: milkPricing.fatPct,
              milkProteinPct: milkPricing.proteinPct,
              componentMultiplier: milkPricing.componentMultiplier,
              sccDiscount: milkPricing.sccDiscount,
              netPriceMultiplier: milkPricing.netMultiplier,
            }),
      },
    };
  }

  if (action === 'water') {
    const quantityL = numberArg(input, 'quantityL', 0);
    const waterAction =
      stringArg(input, 'waterAction') || stringArg(input, 'mode') || 'fill';
    const waterSystem = state.structures.find(
      (structure) => structure.id === 'water_system',
    );
    if (
      waterSystem === undefined ||
      (waterSystem.condition <= 0 && waterAction !== 'repair')
    ) {
      return {
        state,
        code: 'PREREQUISITE',
        data: { prerequisite: 'water_system' },
      };
    }
    if (waterAction === 'test') {
      const feeCents = numberArg(input, 'feeCents', 750);
      if (state.finance.cashCents < feeCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: feeCents },
        };
      }
      const ledger = post(state.ledger, state.clock, `Water test: ${herd.id}`, [
        {
          accountId: 'professional_fees',
          direction: 'debit',
          amountCents: feeCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: feeCents },
      ]);
      const nitratePpm = numberArg(input, 'nitratePpm', 12);
      const salinityPpt = numberArg(input, 'salinityPpt', 0.4);
      const heated = input.heated === true;
      let tMinC = numberArg(input, 'tMinC', 10);
      if (input.tMinC === undefined) {
        try {
          tMinC = dailyWeather(
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
            state.clock.day,
          ).tMinC;
        } catch {
          tMinC = 10;
        }
      }
      const qualityScore = waterQualityFromTest(nitratePpm, salinityPpt);
      const frozenFraction = waterFreezeFraction(tMinC, heated);
      const livestock = [...state.livestock];
      livestock[index] = {
        ...herd,
        waterQuality: {
          qualityScore,
          frozenFraction,
          nitratePpm,
          salinityPpt,
          heated,
          testedYearIndex: state.clock.yearIndex,
          testedDay: state.clock.day,
        },
      };
      return {
        state: {
          ...state,
          ledger,
          livestock,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        },
        code: 'OK',
        data: {
          herdId,
          waterAction,
          feeCents,
          nitratePpm,
          salinityPpt,
          frozenFraction,
          qualityScore,
          labResult:
            nitratePpm > 50 ||
            salinityPpt > 5 ||
            qualityScore < 0.6 ||
            frozenFraction > 0.5
              ? 'UNSAFE'
              : 'SAFE',
        },
      };
    }
    if (waterAction === 'treat') {
      const costCents = numberArg(input, 'costCents', 1200);
      if (state.finance.cashCents < costCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: costCents },
        };
      }
      const ledger = post(
        state.ledger,
        state.clock,
        `Water treatment: ${herd.id}`,
        [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ],
      );
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        },
        code: 'OK',
        data: { herdId, waterAction, costCents, treated: true },
      };
    }
    if (waterAction === 'thaw') {
      const hours = numberArg(input, 'hours', 1);
      const costCents = Math.round(1800 * hours);
      if (state.finance.cashCents < costCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: costCents },
        };
      }
      const ledger = post(
        state.ledger,
        state.clock,
        `Thaw waterers: ${herd.id}`,
        [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ],
      );
      const priorWater = herd.waterQuality;
      const livestock = [...state.livestock];
      livestock[index] = {
        ...herd,
        waterQuality: {
          qualityScore: priorWater?.qualityScore ?? 1,
          frozenFraction: 0,
          ...(priorWater?.nitratePpm === undefined
            ? {}
            : { nitratePpm: priorWater.nitratePpm }),
          ...(priorWater?.salinityPpt === undefined
            ? {}
            : { salinityPpt: priorWater.salinityPpt }),
          heated: true,
          testedYearIndex: state.clock.yearIndex,
          testedDay: state.clock.day,
        },
      };
      return {
        state: {
          ...state,
          ledger,
          livestock,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        },
        code: 'OK',
        data: { herdId, waterAction, hours, costCents, thawed: true },
      };
    }
    if (waterAction === 'repair') {
      const costCents = numberArg(input, 'costCents', 25_000);
      if (state.finance.cashCents < costCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: costCents },
        };
      }
      const ledger = post(
        state.ledger,
        state.clock,
        `Repair water system: ${herd.id}`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ],
      );
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          structures: state.structures.map((structure) =>
            structure.id === 'water_system'
              ? { ...structure, condition: 100 }
              : structure,
          ),
        },
        code: 'OK',
        data: { herdId, waterAction, costCents, condition: 100 },
      };
    }
    if (!Number.isSafeInteger(quantityL) || quantityL <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { quantityL } };
    }
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      waterReserveL: (herd.waterReserveL ?? 0) + quantityL,
    };
    const next = { ...state, livestock };
    return { state: next, code: 'OK', data: livestock[index] };
  }

  if (action === 'dry_off') {
    if (herd.speciesId !== 'dairy_cow') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { herdId, reason: 'dry-off applies to dairy cows' },
      };
    }
    const daysInMilk = herd.lactationDay ?? 0;
    if (daysInMilk >= 305) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { herdId, reason: 'cow is already dry' },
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
      lactationDay: 305,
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

  if (action === 'cohort' || action === 'batch_status') {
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

  if (action === 'breed') {
    const expected = breedingSpeciesForHerd(herd.speciesId);
    if (expected === null) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            'species does not breed via gestation (layers/broilers use hatchery)',
        },
      };
    }
    const gestationDays = numberArg(input, 'gestationDays', 150);
    if (!Number.isSafeInteger(gestationDays) || gestationDays <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { gestationDays } };
    }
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
    const rebreeding = rebreedingStatus({
      species: expected,
      daysSinceBirth: herd.daysSinceBirth ?? 9_999,
      gestationDays: BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays,
    });
    if (herd.daysSinceBirth !== undefined && !rebreeding.eligible) {
      return {
        state,
        code: 'REBREEDING_TOO_SOON',
        data: {
          herdId,
          speciesId: herd.speciesId,
          daysSinceBirth: herd.daysSinceBirth,
          voluntaryWaitDays: rebreeding.voluntaryWaitDays,
          daysUntilEligible: Math.max(
            0,
            rebreeding.voluntaryWaitDays - herd.daysSinceBirth,
          ),
        },
      };
    }
    const item = {
      id: `BREED-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
      dueDay: state.clock.day + gestationDays,
      kind: 'parturition',
      amountCents: null,
      dueYearIndex: state.clock.yearIndex,
      productId: herd.speciesId,
      quantity: 1,
      unit: 'head',
    };
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      breeding: { status: 'bred' as const, daysBred: 0, species: breeding },
    };
    return {
      state: {
        ...state,
        livestock,
        scheduled: [...state.scheduled, item],
      },
      code: 'OK',
      data: {
        herdId,
        speciesId: herd.speciesId,
        gestationDays,
        scheduledId: item.id,
        breedingSpecies: breeding,
        rebreeding,
      },
    };
  }

  if (action === 'pregnancy_check') {
    // Palpation/ultrasound readout: flat $15 veterinary fee.
    const FEE_CENTS = 1500;
    if (state.finance.cashCents < FEE_CENTS) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: { requiredCents: FEE_CENTS },
      };
    }
    const breeding = herd.breeding;
    const window =
      breeding?.status === 'bred'
        ? BREEDING_WINDOWS[breeding.species]
        : undefined;
    const breedingTag = breedingSpeciesForHerd(herd.speciesId);
    const rebreeding =
      breedingTag === null
        ? undefined
        : rebreedingStatus({
            species: breedingTag,
            daysSinceBirth: herd.daysSinceBirth ?? 0,
            gestationDays:
              window?.gestationDays ??
              BREEDING_WINDOWS[breedingTag]?.gestationDays ??
              283,
            bred: breeding?.status === 'bred',
          });
    const ledger = post(
      state.ledger,
      state.clock,
      `Pregnancy check: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
        { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
      ],
    );
    return {
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(state.ledger, 'cash'),
        },
      },
      code: 'OK',
      data: {
        herdId,
        bred: breeding?.status === 'bred',
        daysBred: breeding?.status === 'bred' ? breeding.daysBred : 0,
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

  if (action === 'assist_birth') {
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
    const FEE_CENTS = 3000;
    if (state.finance.cashCents < FEE_CENTS) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: { requiredCents: FEE_CENTS },
      };
    }
    const ledger = post(
      state.ledger,
      state.clock,
      `Assisted birth: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
        { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
      ],
    );
    const livestock = [...state.livestock];
    const birthed = recordHerdBirth(
      {
        ...herd,
        head: herd.head + 1,
        daysSinceBirth: 0,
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
    );
    livestock[index] = appendHerdMovement(birthed, {
      kind: 'birth',
      head: 1,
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
          cashCents: accountBalanceCents(state.ledger, 'cash'),
        },
        livestock,
      },
      code: 'OK',
      data: { herdId, calved: true, feeCents: FEE_CENTS },
    };
  }

  if (action === 'call_vet') {
    // Farm visit: +10 health (capped at 100) for a flat $80 fee. A visit also
    // clears an active disease/quarantine (the test-and-treat path).
    if ((herd.healthPct ?? 100) >= 100 && herd.disease === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { herdId, reason: 'herd is already at full health' },
      };
    }
    const FEE_CENTS = 8000;
    if (state.finance.cashCents < FEE_CENTS) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: { requiredCents: FEE_CENTS },
      };
    }
    const ledger = post(state.ledger, state.clock, `Vet visit: ${herd.id}`, [
      { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
      { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
    ]);
    const livestock = [...state.livestock];
    livestock[index] = {
      ...clearHerdDisease(herd),
      healthPct: Math.min(100, (herd.healthPct ?? 0) + 10),
    };
    return {
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(state.ledger, 'cash'),
        },
        livestock,
      },
      code: 'OK',
      data: {
        herdId,
        feeCents: FEE_CENTS,
        ...(herd.disease === undefined
          ? {}
          : { clearedDisease: herd.disease.pathogen }),
      },
    };
  }

  if (action === 'set_milking') {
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

  if (action === 'treat') {
    const product = stringArg(input, 'product');
    const withdrawalTicks = numberArg(input, 'withdrawalTicks', -1);
    if (product.length === 0) {
      return { state, code: 'VALIDATION_ERROR', data: { product } };
    }
    if (!Number.isSafeInteger(withdrawalTicks) || withdrawalTicks < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { withdrawalTicks } };
    }
    const record = recordTreatment(
      herd.id,
      product,
      state.clock.ticks,
      withdrawalTicks,
    );
    const livestock = [...state.livestock];
    // Mastitis treatment clears active cases (withdrawal still applies).
    const clearsMastitis =
      /mastitis/i.test(product) && (herd.mastitis ?? 0) > 0;
    livestock[index] = {
      ...herd,
      treatments: [...(herd.treatments ?? []), record],
      ...(clearsMastitis ? { mastitis: 0 } : {}),
    };
    return {
      state: { ...state, livestock },
      code: 'OK',
      data: {
        herdId,
        treatmentId: record.id,
        withdrawalTicks,
        ...(clearsMastitis ? { mastitisCleared: true } : {}),
      },
    };
  }

  if (action === 'sell') {
    const head = numberArg(input, 'head', 0);
    const priceCentsPerHead = numberArg(input, 'priceCentsPerHead', -1);
    const commissionBps = numberArg(input, 'commissionBps', 0);
    const shrinkPct = numberArg(input, 'shrinkPct', 0);
    if (!Number.isSafeInteger(head) || head <= 0 || head > herd.head) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { head, headCount: herd.head },
      };
    }
    if (!Number.isSafeInteger(priceCentsPerHead) || priceCentsPerHead < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { priceCentsPerHead } };
    }
    if (
      !Number.isSafeInteger(commissionBps) ||
      commissionBps < 0 ||
      commissionBps > 10_000
    ) {
      return { state, code: 'VALIDATION_ERROR', data: { commissionBps } };
    }
    if (!Number.isFinite(shrinkPct) || shrinkPct < 0 || shrinkPct > 100) {
      return { state, code: 'VALIDATION_ERROR', data: { shrinkPct } };
    }
    if (herdQuarantined(herd)) {
      return {
        state,
        code: 'QUARANTINE_BLOCK',
        data: { herdId, pathogen: herd.disease?.pathogen },
      };
    }
    const eligibility = checkLivestockSaleAllowed(
      herd.id,
      herd.treatments ?? [],
      state.clock.ticks,
    );
    if (!eligibility.allowed) {
      return {
        state,
        code: 'WITHDRAWAL_BLOCKED',
        data: {
          herdId,
          withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
          blockingTreatmentId: eligibility.blockingTreatmentId,
        },
      };
    }
    const revenueCents = head * priceCentsPerHead;
    if (!Number.isSafeInteger(revenueCents)) {
      return { state, code: 'VALIDATION_ERROR', data: { revenueCents } };
    }
    const transportConditionValue =
      stringArgAny(input, 'transport', 'transportCondition') || 'standard';
    if (
      transportConditionValue !== 'standard' &&
      transportConditionValue !== 'careful' &&
      transportConditionValue !== 'poor'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          transportCondition: transportConditionValue,
          allowed: ['careful', 'standard', 'poor'],
        },
      };
    }
    const transportHours = numberArg(
      input,
      'transportHours',
      numberArg(input, 'hours', 4),
    );
    if (!Number.isFinite(transportHours) || transportHours < 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { transportHours },
      };
    }
    const transport = transportWelfare({
      condition: transportConditionValue,
      hours: transportHours,
      head,
      welfareScore: herdWelfare(state, herd).score,
    });
    const shrinkCents = Math.round((revenueCents * shrinkPct) / 100);
    const commissionCents = Math.round((revenueCents * commissionBps) / 10_000);
    const netRevenueBeforeTransport =
      revenueCents - shrinkCents - commissionCents;
    const netRevenueCents = Math.round(
      netRevenueBeforeTransport * transport.payoutMultiplier,
    );
    if (!Number.isSafeInteger(netRevenueCents) || netRevenueCents < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { netRevenueCents } };
    }
    const saleState = transport.violation
      ? recordWelfareViolation(state, herd.id)
      : state;
    const ledger =
      netRevenueCents === 0
        ? saleState.ledger
        : post(
            saleState.ledger,
            saleState.clock,
            `Sell ${head} ${herd.speciesId}`,
            [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents: netRevenueCents,
              },
              {
                accountId: 'livestock_sales',
                direction: 'credit',
                amountCents: netRevenueCents,
              },
            ],
          );
    const livestock = [...saleState.livestock];
    const soldHerd = { ...herd, head: herd.head - head };
    livestock[index] = appendHerdMovement(soldHerd, {
      kind: 'sale',
      head,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      ...(stringArg(input, 'counterpartyId') === ''
        ? {}
        : { counterpartyId: stringArg(input, 'counterpartyId') }),
      premisesId: soldHerd.premisesId ?? `PREM-${herd.id}`,
      note: 'live-animal sale',
    });
    return {
      state: { ...saleState, ledger, livestock },
      code: 'OK',
      data: {
        herdId,
        head,
        revenueCents,
        shrinkCents,
        commissionCents,
        netRevenueCents,
        transportCondition: transport.condition,
        transportHours: transport.hours,
        transportScore: transport.transportScore,
        transportShrinkPct: transport.shrinkPct,
        transportMortalityHead: transport.mortalityHead,
        welfareDelta: transport.welfareDelta,
        welfareViolation: transport.violation,
      },
    };
  }

  const followup = manageLivestockFollowups(state, args, herd, index);
  if (followup !== null) return followup;

  const depth = manageLivestockDepth(state, args, herd, index, context);
  if (depth !== null) return depth;

  return { state, code: 'VALIDATION_ERROR', data: { action } };
}

export { manageBees } from './registry-livestock-bees.ts';
export { getGeneticsStatus } from './registry-livestock-depth.ts';
export {
  breedingSpeciesForHerd,
  buyLivestock,
  HERD_CAPACITY_CAPS,
  sellLivestockProduct,
  speciesForLivestockProduct,
} from './registry-livestock-sales.ts';
