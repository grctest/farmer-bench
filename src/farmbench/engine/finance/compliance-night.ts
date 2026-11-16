/** Night compliance subsystem: inspection lottery and status notices.
 *
 * Purpose: the seeded inspection lottery (caught violations pay the kind's
 * fine; the act is never blocked — only priced) plus the quarterly, program,
 * credit, force-majeure, and M7 integration status notices.
 * Owner: engine/finance/. Sync: inspection lottery thirteenth; status notices
 * nineteenth in the Night order.
 */
import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { INSPECTION_FINE_CENTS } from '../compliance.ts';
import { applyEffects } from '../effects.ts';
import { recordViolationReputation } from '../reputation.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/** Runs the nightly inspection lottery over uninspected violations. */
export function inspectionLotteryNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Inspection lottery: each uninspected violation draws a seeded 10%
  // nightly inspection; caught violations pay the kind's fine and are
  // marked inspected. The act is never blocked — only priced.
  const clock = ctx.clock;
  const seed = ctx.seed;
  const inspectionProbability = ctx.inspectionProbability;
  let next = state;
  const pendingViolations = next.extendedSystems?.compliance?.violations ?? [];
  if (pendingViolations.some((entry) => !entry.inspected)) {
    let caught = 0;
    // Severity/history escalation: repeat offences are inspected more
    // often and fined more heavily; the published base rate stays 10%.
    const priorCounts = new Map<string, number>();
    for (const entry of pendingViolations) {
      if (entry.inspected) {
        priorCounts.set(entry.kind, (priorCounts.get(entry.kind) ?? 0) + 1);
      }
    }
    const inspected = pendingViolations.map((entry) => {
      if (entry.inspected) return entry;
      const repeat = priorCounts.get(entry.kind) ?? 0;
      const adjustedProbability = Math.min(
        1,
        inspectionProbability * (1 + 0.15 * repeat),
      );
      const draw = uniform(
        seed,
        'events',
        clock.day,
        rngPhaseCoordinate(
          clock.yearIndex,
          clock.phase,
          'inspection',
          entry.id,
        ),
        0,
      );
      if (draw >= adjustedProbability) return entry;
      caught += 1;
      priorCounts.set(entry.kind, repeat + 1);
      const fineMultiplier = 1 + 0.25 * repeat;
      const fineCents = Math.min(
        Math.max(0, next.finance.cashCents),
        Math.round(INSPECTION_FINE_CENTS[entry.kind] * fineMultiplier),
      );
      if (fineCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: `Inspection fine: ${entry.kind} (${entry.id})`,
              entries: [
                {
                  accountId: 'fines',
                  direction: 'debit',
                  amountCents: fineCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: fineCents,
                },
              ],
            },
          ],
          clock,
        );
      }
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INSPECTION-${entry.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSPECTION_FINE',
            message: `Inspector fined a ${entry.kind} violation (${fineCents}c)`,
          },
        ],
      };
      return { ...entry, inspected: true, fineCents };
    });
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        compliance: {
          filings: next.extendedSystems?.compliance?.filings ?? 0,
          ...next.extendedSystems?.compliance,
          violations: inspected,
        },
      },
    };
    if (caught > 0) {
      next = recordViolationReputation(next, 'inspection', caught > 1);
    }
  }
  return next;
}

/** Appends quarterly, program, credit, and integration status notices. */
export function statusNoticesNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Quarterly estimated tax payment notices.
  // Program and credit status notices.
  // Force majeure evaluation.
  // M7 integration notices.
  const clock = ctx.clock;
  let next = state;
  if ([90, 180, 270, 360].includes(clock.day)) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-TAX-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'ESTIMATED_TAX_PAYMENT_DUE',
          message: 'Estimated tax payment due',
        },
      ],
    };
  }
  if ((next.programsState?.applications.length ?? 0) > 0) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-PROGRAM-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PROGRAM_APPLICATION_PENDING',
          message: 'Program applications are pending review',
        },
      ],
    };
  }
  if ((next.credit?.products.length ?? 0) > 0) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-CREDIT-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CREDIT_PRODUCT_ACTIVE',
          message: 'Credit products are active',
        },
      ],
    };
  }
  if (
    next.forceMajeure !== undefined &&
    (next.forceMajeure.zeroTicks ?? 0) >=
      (next.forceMajeure.windowTicks ?? 0) &&
    next.forceMajeure.filed
  ) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FORCE_MAJEURE_GRANTED',
          message: 'Force majeure extension granted',
        },
      ],
    };
  }
  const extendedSystems = next.extendedSystems;
  if (extendedSystems?.household !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-HOUSEHOLD-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'HOUSEHOLD_STATUS',
          message: 'Household status updated',
        },
      ],
    };
  }
  if (extendedSystems?.waste !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-WASTE-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'WASTE_STATUS',
          message: 'Waste status updated',
        },
      ],
    };
  }
  if (extendedSystems?.ancillary !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-ANCILLARY-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'ANCILLARY_INCOME',
          message: 'Ancillary income recorded',
        },
      ],
    };
  }
  if (extendedSystems?.infoNetwork !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-INFO-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'INFO_NETWORK',
          message: 'Information network updated',
        },
      ],
    };
  }
  if (extendedSystems?.coop !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COOP-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COOP_STATUS',
          message: 'Co-op status updated',
        },
      ],
    };
  }
  if (extendedSystems?.nonCropInsurance !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-NONCROP-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'NON_CROP_INSURANCE',
          message: 'Non-crop insurance status updated',
        },
      ],
    };
  }
  if (extendedSystems?.specialtyContracts !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-SPECIALTY-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'SPECIALTY_CONTRACT',
          message: 'Specialty contracts updated',
        },
      ],
    };
  }
  if (extendedSystems?.compliance !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COMPLIANCE-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMPLIANCE_STATUS',
          message: 'Compliance status updated',
        },
      ],
    };
  }
  if (extendedSystems?.fsa !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-FSA-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FSA_STATUS',
          message: 'FSA status updated',
        },
      ],
    };
  }
  if (extendedSystems?.tax !== undefined) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-TAX-STATUS-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'TAX_STATUS',
          message: 'Tax status updated',
        },
      ],
    };
  }
  return next;
}
