/** Night compliance subsystem: the seeded inspection lottery (caught
 * violations pay the kind's fine; the act is never blocked, only priced) plus
 * the quarterly, program, credit, force-majeure, and status notices. */
import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { INSPECTION_FINE_CENTS } from '../compliance.ts';
import { EMERGENCY_MICRO_LOAN_PREFIX } from '../credit.ts';
import { accountBalanceCents, payOrAccrue } from '../ledger.ts';
import { forceMajeureRecordExpired } from '../marketing-contracts.ts';
import { fsaDocumentClosureReady } from '../programs.ts';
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
      // A CRP cover breach is already priced at the CRP rental sweep (25,000
      // cent fine or lease clawback), so the lottery must not charge it twice.
      if (entry.kind === 'crp_planting') return entry;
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
      const fineCents = Math.round(
        INSPECTION_FINE_CENTS[entry.kind] * fineMultiplier,
      );
      if (fineCents > 0) {
        const ledger = payOrAccrue(
          next.ledger,
          clock,
          `Inspection fine: ${entry.kind} (${entry.id})`,
          'fines',
          fineCents,
        );
        next = {
          ...next,
          ledger,
          finance: {
            ...next.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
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
  const applications = next.programsState?.applications ?? [];
  const pendingApplications = applications.filter((entry) => {
    // CRP is a live parcel-scoped enrolment (paid at Night), not a pending
    // application, so it must not keep emitting a review notice. EQIP claims
    // (`eqip:<field>:<practice>:<year>`) and preapprovals are likewise
    // persisted records that settle through grantReceiptsNight, not pending.
    if (entry.startsWith('arc_plc:')) {
      const [, electionKind, crop] = entry.split(':');
      if (
        (electionKind !== 'ARC' && electionKind !== 'PLC') ||
        crop === undefined ||
        crop.length === 0
      ) {
        return false;
      }
      // An election is pending only while the current year's documents are
      // still open: once close_program_documents records the closure marker
      // the election is no longer "pending review".
      return !fsaDocumentClosureReady(applications, crop, clock.yearIndex);
    }
    return /^(disaster|cost_share):/.test(entry);
  });
  for (const application of pendingApplications) {
    const id = `NOTICE-PROGRAM-${application}-${clock.yearIndex}`;
    if (next.notices.some((notice) => notice.id === id)) continue;
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PROGRAM_APPLICATION_PENDING',
          message: `Program application pending review: ${application}`,
          enablingTool: 'get_programs',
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
  // Emergency micro-loan reminders: one notice at seven days out and one at
  // one day out, deduplicated by loan id so a repeated Night cannot spam.
  const absoluteDay = clock.yearIndex * 365 + clock.day;
  for (const loan of next.finance.termLoans ?? []) {
    if (!loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) continue;
    const dueInDays = loan.dueYearIndex * 365 + loan.dueDay - absoluteDay;
    const threshold = dueInDays <= 1 ? 1 : dueInDays <= 7 ? 7 : undefined;
    if (threshold === undefined) continue;
    const id = `NOTICE-MICRO-DUE-${threshold}-${loan.id}`;
    if (next.notices.some((notice) => notice.id === id)) continue;
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'EMERGENCY_LOAN_DUE',
          message: `Emergency micro-loan ${loan.id} is ${dueInDays <= 0 ? 'due today' : `due in ${dueInDays} day${dueInDays === 1 ? '' : 's'}`} (${loan.balanceCents}c); repay it with repay_term_loan`,
        },
      ],
    };
  }
  if (
    next.forceMajeure !== undefined &&
    (next.forceMajeure.zeroTicks ?? 0) >=
      (next.forceMajeure.windowTicks ?? 0) &&
    next.forceMajeure.filed &&
    !forceMajeureRecordExpired(next.forceMajeure, clock)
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
  if (next.extendedSystems?.waste !== undefined) {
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
  if (next.extendedSystems?.ancillary !== undefined) {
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
  if (next.extendedSystems?.infoNetwork !== undefined) {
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
  if (next.extendedSystems?.coop !== undefined) {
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
  if (next.extendedSystems?.specialtyContracts !== undefined) {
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
  if (next.extendedSystems?.compliance !== undefined) {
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
  if (next.extendedSystems?.fsa !== undefined) {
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
  if (next.extendedSystems?.tax !== undefined) {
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
