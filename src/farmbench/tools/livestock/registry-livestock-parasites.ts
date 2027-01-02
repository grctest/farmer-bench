/** Parasite-programme actions (split from registry-livestock-husbandry for file-size limits). */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { recordCareTask } from '../../engine/care.ts';
import { clearParasiteLoad } from '../../engine/grazing.ts';
import { applyDrenchProtocol } from '../../engine/herd-work.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { treatmentIdSuffix } from '../../engine/livestock-health.ts';
import {
  FLY_WINDOW_DAYS,
  flyWindowId,
  parasiteLoadForHerd,
  recordFootbath,
} from '../../engine/livestock-husbandry.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
/**
 * Species eligible for the parasite programme. Guardian dogs and bees carry no
 * faecal-egg/anthelmintic workflow; billing them for a FEC or drench is wrong.
 */
const PARASITE_PROGRAMME_EXCLUDED_SPECIES: ReadonlySet<string> = new Set([
  'guardian_dog',
  'working_dog',
  'dog',
  'bees',
]);

/** True when a FEC/drench is meaningful for this species. */
export function speciesSupportsParasiteProgramme(speciesId: string): boolean {
  return !PARASITE_PROGRAMME_EXCLUDED_SPECIES.has(speciesId);
}

/**
 * Handles FEC/drench/footbath/fly-control/housing-check/programme-status.
 * Returns null when the action is not a parasite action (pure move, POST).
 */
export function handleParasiteActions(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  herd: HerdState,
  herdId: string,
  index: number,
  context?: ToolInvocationContext,
): ToolInvocationResult | null {
  if (action === 'fec_test' || action === 'drench') {
    if (!speciesSupportsParasiteProgramme(herd.speciesId)) {
      return {
        state,
        code: 'WRONG_SPECIES',
        data: {
          herdId,
          action,
          speciesId: herd.speciesId,
          allowed: 'parasite-programme livestock',
        },
      };
    }
  }

  if (action === 'fec_test') {
    // FEC-driven drench plan: the lab tells the burden before the gun.
    const FEE_CENTS = 2500;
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
    const seedValue =
      typeof context?.seed === 'string' ? context.seed : 'farmbench';
    const draw = uniform(
      seedValue,
      'livestock',
      state.clock.day,
      rngPhaseCoordinate(
        state.clock.yearIndex,
        state.clock.phase,
        'fec_test',
        herd.id,
      ),
      2,
    );
    // A grazing herd's FEC tracks its paddock's persisted parasite load (the
    // same load the tick consumes), with a seeded lab jitter. Herds without a
    // paddock keep the condition-scaled draw.
    const paddockLoad = parasiteLoadForHerd(state, herd);
    const burden =
      paddockLoad.paddockId === null
        ? Math.max(
            0,
            Math.round(draw * 1500 * (1 - (herd.healthPct ?? 100) / 200)),
          )
        : Math.max(
            0,
            Math.round(paddockLoad.load * 1500 * (0.85 + draw * 0.3)),
          );
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `FEC test: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
        { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
      ],
    );
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      parasiteProgramme: {
        ...(herd.parasiteProgramme ?? {}),
        lastFecYearIndex: state.clock.yearIndex,
        lastFecDay: state.clock.day,
        fecEpg: burden,
      },
    };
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
      code: 'OK',
      data: {
        herdId,
        fecEpg: burden,
        drenchAdvised: burden >= 200,
        feeCents: FEE_CENTS,
      },
    };
  }

  if (action === 'drench') {
    const product = stringArg(input, 'product') || 'wormer';
    if (product.length === 0 || product.length > 64) {
      return { state, code: 'VALIDATION_ERROR', data: { product } };
    }
    // Refugia strategy: the caller may hold back a share of the mob
    // untreated to dilute resistant alleles (0..0.5 of head).
    const refugiaShare = numberArg(
      input,
      'refugiaShare',
      numberArg(input, 'refugia_share', Number.NaN),
    );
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
    const programme = herd.parasiteProgramme;
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const daysSinceFec =
      programme?.lastFecYearIndex === undefined ||
      programme.lastFecDay === undefined
        ? null
        : clockOrdinal -
          (programme.lastFecYearIndex * 365 + programme.lastFecDay);
    const seedValue =
      typeof context?.seed === 'string' ? context.seed : 'farmbench';
    const applied = applyDrenchProtocol({
      state,
      herd,
      product,
      fecEpg: programme?.fecEpg ?? null,
      daysSinceFec,
      ...(Number.isFinite(refugiaShare) && refugiaShare > 0
        ? { refugiaShare: Math.max(0, Math.min(0.5, refugiaShare)) }
        : {}),
      clock: state.clock,
      seed: seedValue,
      seedKey: `drench:direct:${herd.id}`,
      treatmentSuffix: treatmentIdSuffix(
        herd.treatments ?? [],
        herd.id,
        state.clock.ticks,
      ),
    });
    if (!applied.ok) {
      return { state, code: applied.code, data: { herdId, product } };
    }
    // The direct and mustered drench paths settle identically: the treatment
    // also stamps the deworm care task so the ledger, fee and withdrawal agree.
    const cared = recordCareTask(
      applied.state,
      herd.id,
      'deworm',
      state.clock,
    );
    const ledger = postLedgerEntry(
      cared.ledger,
      state.clock,
      `Drench: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
        { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
      ],
    );
    return {
      state: {
        ...cared,
        ledger,
        finance: {
          ...cared.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      code: applied.data.resistanceRisk ? 'RESISTANCE_RISK' : 'OK',
      data: {
        herdId,
        product,
        efficacy: applied.data.efficacy,
        resistanceRisk: applied.data.resistanceRisk,
        resistance: applied.data.resistance,
        burdenCleared: applied.data.burdenCleared,
        complianceCode: applied.data.complianceCode,
        withdrawalTicks: applied.data.withdrawalTicks,
        note: applied.data.note,
        ...(applied.data.paddockId === null
          ? {}
          : {
              paddockId: applied.data.paddockId,
              paddockLoadBefore: applied.data.paddockLoadBefore,
              paddockLoadAfter: applied.data.paddockLoadAfter,
            }),
      },
    };
  }

  if (action === 'footbath') {
    const chemical = stringArg(input, 'chemical') || 'footbath-cu';
    if (chemical.length === 0 || chemical.length > 64) {
      return { state, code: 'VALIDATION_ERROR', data: { chemical } };
    }
    const FEE_CENTS = 1000;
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
    const rotated =
      herd.parasiteProgramme?.footbathRotationId !== undefined &&
      herd.parasiteProgramme.footbathRotationId !== chemical;
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Footbath: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: FEE_CENTS },
        { accountId: 'cash', direction: 'credit', amountCents: FEE_CENTS },
      ],
    );
    const footbathed = recordFootbath(herd, state.clock);
    const livestock = [...state.livestock];
    livestock[index] = {
      ...footbathed,
      healthPct: Math.min(100, (herd.healthPct ?? 100) + 1),
      parasiteProgramme: {
        ...(footbathed.parasiteProgramme ?? {}),
        footbathRotationId: chemical,
      },
    };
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
      code: 'OK',
      data: {
        herdId,
        chemical,
        rotated,
        feeCents: FEE_CENTS,
        lastFootbathYearIndex: state.clock.yearIndex,
        lastFootbathDay: state.clock.day,
      },
    };
  }

  if (action === 'fly_control') {
    const seedValue =
      typeof context?.seed === 'string' ? context.seed : 'farmbench';
    const wx = weatherForRunDay({
      seed: seedValue,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const windowId = flyWindowId(state.clock.yearIndex, wx.tMaxC);
    const flyControlDay = state.clock.yearIndex * 365 + state.clock.day;
    const feeCents = Math.max(500, herd.head * 50);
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
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Fly control: ${herd.id}`,
      [
        { accountId: 'veterinary', direction: 'debit', amountCents: feeCents },
        { accountId: 'cash', direction: 'credit', amountCents: feeCents },
      ],
    );
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      parasiteProgramme: {
        ...(herd.parasiteProgramme ?? {}),
        flyControlWindowId: windowId,
        flyControlDay,
      },
    };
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
      code: 'OK',
      data: {
        herdId,
        flyControlWindowId: windowId,
        flyControlDay,
        flyWindowDays: FLY_WINDOW_DAYS,
        validThroughDay: flyControlDay + FLY_WINDOW_DAYS,
        feeCents,
      },
    };
  }

  if (action === 'housing_check') {
    // Lice/mange/mite check at housing: the winter itch audit. The persisted
    // day stamp is the once-per-day authority; a repeated call must not post
    // another +0.5 health from the same check (engine/care.ts pattern).
    const priorProgramme = herd.parasiteProgramme;
    if (
      priorProgramme?.housingCheckYearIndex === state.clock.yearIndex &&
      priorProgramme.housingCheckDay === state.clock.day
    ) {
      return {
        state,
        code: 'ALREADY_TESTED',
        data: {
          herdId,
          housingCheckYearIndex: state.clock.yearIndex,
          housingCheckDay: state.clock.day,
          reason:
            'housing check already recorded today; health credit posted once',
          enablingTool: 'manage_livestock action:programme_status',
        },
      };
    }
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      healthPct: Math.min(100, (herd.healthPct ?? 100) + 0.5),
      parasiteProgramme: {
        ...(herd.parasiteProgramme ?? {}),
        housingCheckYearIndex: state.clock.yearIndex,
        housingCheckDay: state.clock.day,
      },
    };
    return {
      state: { ...state, livestock },
      code: 'OK',
      data: {
        herdId,
        housingCheckYearIndex: state.clock.yearIndex,
        housingCheckDay: state.clock.day,
      },
    };
  }

  if (action === 'programme_status') {
    const programme = herd.parasiteProgramme;
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    return {
      state,
      code: 'OK',
      data: {
        herdId,
        speciesId: herd.speciesId,
        enrolled: programme !== undefined,
        lastFec:
          programme?.lastFecYearIndex === undefined ||
          programme.lastFecDay === undefined
            ? null
            : clockOrdinal -
              (programme.lastFecYearIndex * 365 + programme.lastFecDay),
        fecEpg: programme?.fecEpg ?? null,
        drenchPlanId: programme?.drenchPlanId ?? null,
        footbathRotationId: programme?.footbathRotationId ?? null,
        lastFootbath:
          programme?.lastFootbathYearIndex === undefined ||
          programme.lastFootbathDay === undefined
            ? null
            : clockOrdinal -
              (programme.lastFootbathYearIndex * 365 +
                programme.lastFootbathDay),
        flyControlWindowId: programme?.flyControlWindowId ?? null,
        flyControlDay: programme?.flyControlDay ?? null,
        flyWindowDays: FLY_WINDOW_DAYS,
        housingCheck:
          programme?.housingCheckYearIndex === undefined ||
          programme.housingCheckDay === undefined
            ? null
            : clockOrdinal -
              (programme.housingCheckYearIndex * 365 +
                programme.housingCheckDay),
      },
    };
  }

  return null;
}
