# Stage 7: Cost posting: wages and owner labour

## Claim under audit

Verify `settleWorkerPay` and owner-labour cost post once per cut period through the ledger with overtime and withholding reconciled.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `settleWorkerPay` / `assertWithholdingReconciled` | source-verified | `labor.ts:169,221`; `labor-system.ts:1052` settles wages; withholding authority is `verifyTask`. |
| `postLedgerEntry` / `payrollPenaltyNight` | source-verified | `ledger.ts`; `finance-system.ts:123` runs `payrollPenaltyNight` each Night. |
| `ownerLaborCostCents(0)` | source-verified | `labor-system.ts:839` calls the cost helper with zero hours for `ORG_OWNER_ID`; only live call. |
| `scoreFarmRun` | source-verified | wage costs reach net margin through ledger/finance; no flower-specific cost bucket. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Wages | `pay_payroll` tool (`registry/labor-payroll.ts:19`) | registry gated | `settleWorkerPay` posts ledger once per due period | labor-system Night + finance Night | worker pay/withholding seams; `assertWithholdingReconciled` | payroll deadline notice + enabling tool | cash debit / wages payable | `labor.ts#settleWorkerPay`, `finance/payroll-night.ts#payrollPenaltyNight` | source-verified |
| Owner labour | no distinct owner-cost tool | n/a | `ownerLaborCostCents(0)` at `labor-system.ts:839` | Night labor pass | owner worker seam reset to zero cost | none | owner labour effectively free | `labor-system.ts:835-840`, `labor.ts#ownerLaborCostCents` | source-verified (zero-cost defect) |

## Verdict

**Partially functional (cost).** Hired wage posting is live source-verified; owner labour is silently free source-verified — High finding. No runtime probe.

## Findings raised by this stage

### F-03 — High — Owner labour is posted at zero hours at Night

`labor-system.ts:835-840` resets the owner worker's `payAccruedCents` to 0 and sets `lastSettledPayCents = ownerLaborCostCents(0)`. The only live call to `ownerLaborCostCents` passes zero, so owner cutting time is silently free at the Night settlement even though `ownerLaborCostCents(hours)` exists (`labor.ts:414`) and `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` are available at `:746,883-889`.

**Fix:** Pass `operatorHoursWorkedOnDay(...)` (or the new per-cut booked hours) into `ownerLaborCostCents` at `labor-system.ts:839` and post the result through `postLedgerEntry`.

**Positive regression:** An owner-only flower cut produces a positive owner-labour cost in the ledger and net margin.

**Negative regression:** Owner cut hours produce zero cost; the test must fail after the fix.

## Regression scenarios

Positive: an owner-only cut posts a positive owner-labour cost. Negative: owner cut hours produce zero cost; test must fail after F-03 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
