# Stage 6 - Payroll and unpriced labour

Verdict: **Partial** (no owner wage is ever posted in practice, but the guarantee is caller-side; the published zero-cost constant is unused).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `settleWorkerPay` skips the owner and posts no cash wage | source-verified | `labor.ts#settleWorkerPay` (399-441) has no owner/id branch; it returns `amountCents = accrued - withheld`. `labor-system.ts` 695-708 intercepts a `W-owner` record and zeroes `payAccruedCents` without calling it | Does **not** hold at the helper; holds only because the owner is absent from `labour.workers` (OWN-07). |
| Hired-worker wages settle once | source-verified | `labor-system.ts` 963-983 (`settleWorkerPay` -> `wagesPayable`), then `registry/labor-payroll.ts#pay_payroll` (25-222) posts the single `labor` debit and draws down `payAccruedCents`; `wagesPayableCents` is reduced by `amountCents` | Holds by construction (once at accrual, once at payment; payment must not exceed payable). |
| Owner hours/overtime stay visible | source-verified | `capacity.ts#ownerHoursForState` -> `registry/scheduler.ts` 287 -> `get_action_capacity`; `observe.ts` 4650-4663 | Holds. |
| No owner wage expense is minted | source-verified | No `postLedgerEntry` call references owner hours; grep of `OWNER_LABOR_COST_CENTS_PER_HOUR`/`ownerLaborCostCents` finds only `labor-system.ts` 700 in the dead owner branch | Holds in practice. |
| An owner-only farm can balance its books | not verifiable | No runtime probe; source shows `wagesPayableCents` stays at the opening value (undefined/0) when no hired workers exist (`labor-system.ts` 623-644 skips the wage paths) | Not established from source alone. |
| `OWNER_LABOR_COST_CENTS_PER_HOUR` is the authority for owner cost | source-verified | `labor.ts#ownerLaborCostCents` (652-658) returns literal `0` and never reads the constant; `#ownerWorkOutcome` (661-669) likewise | Does not hold: dead constant/helper pair. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `pay_payroll` (`registry/labor-payroll.ts` 19-222); `get_action_capacity` owner hours; `get_owner_status` | Payroll is hired-only | Exposed |
| Availability predicate | `pay_payroll` requires `state.labour !== undefined` and `wagesPayable > 0` (28-34) | Owner cannot appear | Correct |
| Handler | `pay_payroll` posts `labor` debit + cash credit, premium to insurance | Once per call | Executed |
| Engine mutation | `wagesPayableCents`, worker `payAccruedCents` | Drawn down exactly | Executed |
| Scheduler/Night caller | `labor-system.ts` Night settlement; `finance/payroll-night.ts#payrollPenaltyNight` charges late fines | Owner not included | Executed |
| Persisted state/invariants | `labour.wagesPayableCents`, `payrollDueDay/OverdueDays/PenaltyAssessedCents`; owner `payAccruedCents` never persisted (owner not in list) | Durable | Holds |
| Observation | payroll notice `PAYROLL_NOW` (1090-1100); owner block | Visible | Observable |
| Ledger/NAV | `labor` expense at payment; `wagesPayableCents` is a liability in NAV obligations | Owner contributes zero | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-07 (Medium): the owner no-wage guarantee lives in a caller branch that the hierarchy invariant forbids from ever running, not in `settleWorkerPay`; `OWNER_LABOR_COST_CENTS_PER_HOUR` is unused and the helper returns a literal 0.

## Notes

A direct call to `settleWorkerPay` with a `W-owner`-shaped record carrying `payAccruedCents` would return that amount as payable; no tool exposes this today because the owner is not in the worker list. The dead branch is still a maintenance hazard: it silently discards any owner accrual instead of reconciling it.
