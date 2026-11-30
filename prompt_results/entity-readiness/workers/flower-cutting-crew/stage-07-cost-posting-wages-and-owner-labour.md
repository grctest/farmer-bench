# Cost posting: wages and owner labour — flower cutting crew

**Verdict: Partially functional — worker pay posts once, but owner labour settles at zero hours (F-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Worker wages | `settleWorkerPay` (`labor.ts`) | live, posts once | source-verified |
| Withholding | `assertWithholdingReconciled` (`labor.ts`) | live invariant | source-verified |
| Owner cost | `ownerLaborCostCents` (`labor.ts:562`) | live function | source-verified |
| Owner settlement | `labor-system.ts:839` `ownerLaborCostCents(0)` | always zero hours (F-03) | source-verified |
| Payroll penalty | `payrollPenaltyNight` (`finance/payroll-night.ts`) | live Night pass | source-verified |
| Net margin | `scoreFarmRun` (`scoring.ts`) | consumes ledger | source-verified |

## Trace

A hired cutter's wage posts once with withholding, but owner cutting time is silently free at Night: the only live owner-cost call passes zero. F-03 (High).

## How to fix

Pass `operatorHoursWorkedOnDay(...)` (or F-01 per-cut hours) into `ownerLaborCostCents` at `labor-system.ts:839` and post through `postLedgerEntry`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`, `F-03`. No runtime provider or full suite was run.
