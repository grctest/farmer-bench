/** Agent tools for payroll settlement and workers-comp coverage flags. */
import { unionRepLabourBlock } from '../../engine/consultation.ts';
import { workersCompPremiumCents } from '../../engine/labour-management.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { upsertWorkerSeam } from '../../engine/task-assignments.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Labor, payroll, and training]]
/** Shared labor payroll tool entries constant used across labor payroll calculations. */
export const laborPayrollToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 49.9,
    tool: {
      name: 'pay_payroll',
      domain: 'labor',
      action: 'pay',
      phase: 'M/A/E',
      description:
        'Pay down the accrued wage bill before the 7-day deadline. Wages post to labor and the comp premium on covered hands posts to insurance as a distinct line; overdue bills compound a nightly fines penalty in finance (never from the reserve bond).',
      invoke: (state, args) => {
        const input = asRecord(args);
        const wagesPayable = state.labour?.wagesPayableCents ?? 0;
        if (state.labour === undefined || wagesPayable <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'no wages payable' },
          };
        }
        const amountCents = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount_cents', wagesPayable),
        );
        if (
          !Number.isSafeInteger(amountCents) ||
          amountCents <= 0 ||
          amountCents > wagesPayable
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents, wagesPayable },
          };
        }
        const adviceBlock = unionRepLabourBlock(state);
        if (adviceBlock !== null) {
          return {
            state,
            code: adviceBlock.code,
            data: {
              enablingTool: adviceBlock.enablingTool,
              reason: adviceBlock.reason,
              consultId: adviceBlock.consultId,
            },
          };
        }
        const seams = state.workerSeams ?? [];
        const employed = (state.labour?.workers ?? []).filter(
          (worker) => worker.employed,
        );
        const isCovered = (workerId: string): boolean =>
          seams.find((seam) => seam.workerId === workerId)
            ?.workersCompCovered ?? true;
        const coveredHands = employed.filter((worker) =>
          isCovered(worker.id),
        ).length;
        // Night settlement zeroes payAccruedCents; the premium is priced from
        // the pay behind this bill. Current accrual wins over a stale earlier
        // settlement, and only when nothing is accrued (already-settled
        // wages) does the last settled amount stand in.
        const accruedTotalCents = employed.reduce(
          (total, worker) => total + Math.max(0, worker.payAccruedCents),
          0,
        );
        const settledPayCents = (worker: (typeof employed)[number]): number =>
          accruedTotalCents > 0
            ? Math.max(0, worker.payAccruedCents)
            : Math.max(0, worker.lastSettledPayCents ?? worker.payAccruedCents);
        const coveredPayCents = employed
          .filter((worker) => isCovered(worker.id))
          .reduce((total, worker) => total + settledPayCents(worker), 0);
        const totalPayCents = employed.reduce(
          (total, worker) => total + settledPayCents(worker),
          0,
        );
        const coveredShare =
          totalPayCents > 0
            ? Math.min(1, coveredPayCents / totalPayCents)
            : employed.some((worker) => isCovered(worker.id))
              ? 1
              : 0;
        const premiumCents =
          coveredShare > 0
            ? workersCompPremiumCents(Math.round(amountCents * coveredShare))
            : 0;
        const totalCents = amountCents + premiumCents;
        if (totalCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: totalCents,
            },
          };
        }
        let ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Payroll wages paid (day ${state.clock.day})`,
          [
            {
              accountId: 'labor',
              direction: 'debit',
              amountCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents,
            },
          ],
        );
        if (premiumCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            `Workers-comp premium on payroll (day ${state.clock.day})`,
            [
              {
                accountId: 'insurance',
                direction: 'debit',
                amountCents: premiumCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: premiumCents,
              },
            ],
          );
        }
        const remaining = wagesPayable - amountCents;
        // The Night pass turns still-accrued wages into a fresh payable, so a
        // same-day payment must also draw down each worker's accrual or the same wages
        // become payable twice. Payments are fungible: clearing min(paid, accrued) in total is exact even when part of the payment covers an older bill.
        let toClearCents = Math.min(amountCents, accruedTotalCents);
        const workers = (state.labour?.workers ?? []).map((worker) => {
          if (
            !worker.employed ||
            toClearCents <= 0 ||
            !(worker.payAccruedCents > 0)
          ) {
            return worker;
          }
          const cleared = Math.min(worker.payAccruedCents, toClearCents);
          toClearCents -= cleared;
          return {
            ...worker,
            payAccruedCents: worker.payAccruedCents - cleared,
          };
        });
        return {
          state: {
            ...state,
            labour: {
              workers,
              wagesPayableCents: remaining,
              ...(remaining > 0 && state.labour?.payrollDueDay !== undefined
                ? { payrollDueDay: state.labour.payrollDueDay }
                : {}),
              ...(remaining > 0 &&
              state.labour?.payrollDueYearIndex !== undefined
                ? { payrollDueYearIndex: state.labour.payrollDueYearIndex }
                : {}),
              ...(remaining > 0 &&
              state.labour?.payrollOverdueDays !== undefined
                ? { payrollOverdueDays: state.labour.payrollOverdueDays }
                : {}),
              ...(state.labour?.payrollPenaltyAssessedCents === undefined
                ? {}
                : {
                    payrollPenaltyAssessedCents:
                      state.labour.payrollPenaltyAssessedCents,
                  }),
              ...(remaining === 0
                ? {
                    payrollOverdueDays: 0,
                    // The bill is settled: the assessed late-penalty
                    // high-water mark must reset or a later late bill is
                    // silently exempt until it exceeds the old total.
                    payrollPenaltyAssessedCents: 0,
                  }
                : {}),
            },
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - totalCents,
            },
          },
          code: 'OK',
          data: {
            paidCents: amountCents,
            premiumCents,
            remainingPayableCents: remaining,
            coveredHands,
            payBasisCents: totalPayCents,
            reviewWithheldCents: employed.reduce(
              (total, worker) => total + (worker.withheldPayCents ?? 0),
              0,
            ),
          },
        };
      },
    },
  },
  {
    order: 49.95,
    tool: {
      name: 'set_workers_comp',
      domain: 'labor',
      action: 'comp',
      phase: 'M/A/E',
      description:
        'Set the workers-comp coverage flag for one hired hand. Covered injuries cost the deductible; uncovered injuries bill the full claim schedule. Contractor bookings carry their own insurance and never touch this flag.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId =
          stringArg(input, 'workerId') || stringArg(input, 'worker_id');
        if (workerId === 'CONTRACTOR') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              workerId,
              reason: 'contractors carry their own insurance',
            },
          };
        }
        const worker = (state.labour?.workers ?? []).find(
          (candidate) => candidate.id === workerId,
        );
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'worker is not employed' },
          };
        }
        const coveredRaw =
          input['covered'] ??
          input['workersComp'] ??
          input['workers_comp'] ??
          input['workersCompCovered'];
        if (typeof coveredRaw !== 'boolean') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'covered', reason: 'must be a boolean' },
          };
        }
        return {
          state: upsertWorkerSeam(state, {
            workerId,
            workersCompCovered: coveredRaw,
          }),
          code: 'OK',
          data: { workerId, workersCompCovered: coveredRaw },
        };
      },
    },
  },
];
