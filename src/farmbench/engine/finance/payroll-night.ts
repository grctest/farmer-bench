/** Night payroll subsystem: overdue wage-bill late penalties.
 *
 * Purpose: the T11 payroll deadline — the overdue wage bill compounds a nightly
 * late penalty (Night-only per 24 §2.2). Incremental against the assessed total
 * so a growing bill compounds without double-posting.
 * Owner: engine/finance/. Sync: runs immediately after `insuranceBillingNight`
 * and before `insuranceSettlementNight` in `FINANCE_NIGHT_PASSES`.
 */
import { applyEffects } from '../effects.ts';
import { payrollPenaltyCents } from '../labour-management.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Insurance and payroll]]
/**
 * Posts the incremental nightly late penalty on overdue payroll.
 * Sync: unfiled employment-filing obligations are owned solely by
 * `advanceLabourComplianceNight`; this pass never charges them.
 */
export function payrollPenaltyNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Overdue payroll compounds a nightly late penalty posted to fines/cash, never the
  // labour-reserve bond; incremental against the assessed total so it cannot double-post.
  const clock = ctx.clock;
  let next = state;
  const wagesPayableCents = next.labour?.wagesPayableCents ?? 0;
  const payrollOverdueDays = next.labour?.payrollOverdueDays ?? 0;
  const payrollAssessedCents = next.labour?.payrollPenaltyAssessedCents ?? 0;
  if (wagesPayableCents > 0 && payrollOverdueDays > 0) {
    const cumulativeCents = payrollPenaltyCents(
      wagesPayableCents,
      payrollOverdueDays,
    );
    const incrementalCents = Math.max(
      0,
      cumulativeCents - payrollAssessedCents,
    );
    if (incrementalCents > 0) {
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Payroll late penalty (day ${clock.day}, ${payrollOverdueDays}d overdue)`,
            entries: [
              {
                accountId: 'fines',
                direction: 'debit',
                amountCents: incrementalCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: incrementalCents,
              },
            ],
          },
        ],
        clock,
      );
      next = {
        ...next,
        ...(next.labour === undefined
          ? {}
          : {
              labour: {
                ...next.labour,
                payrollPenaltyAssessedCents:
                  payrollAssessedCents + incrementalCents,
              },
            }),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-PAYROLL-LATE-${clock.yearIndex}-${clock.day}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'PAYROLL_LATE_PENALTY',
            message:
              `Payroll ${payrollOverdueDays}d overdue; ` +
              `late penalty ${incrementalCents}c`,
          },
        ],
      };
    }
  }
  // A payment can shrink or clear the bill after a penalty was assessed.
  // Clamp the high-water mark to the current cumulative quote so the next
  // overdue increase still posts instead of being silently absorbed.
  const finalWages = next.labour?.wagesPayableCents ?? 0;
  const finalOverdueDays = next.labour?.payrollOverdueDays ?? 0;
  const assessed = next.labour?.payrollPenaltyAssessedCents ?? 0;
  const currentCumulative =
    finalWages > 0 && finalOverdueDays > 0
      ? payrollPenaltyCents(finalWages, finalOverdueDays)
      : 0;
  if (assessed > currentCumulative && next.labour !== undefined) {
    next = {
      ...next,
      labour: {
        ...next.labour,
        payrollPenaltyAssessedCents: currentCumulative,
      },
    };
  }
  return next;
}
