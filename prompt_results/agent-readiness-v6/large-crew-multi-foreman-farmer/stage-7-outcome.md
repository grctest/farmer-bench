# Stage 7 — Outcome

**Question:** Do extra hands create real schedulable capacity, delegated work settle, conduct scores stay distinct, and wages/liabilities/work/NAV reconcile across the year boundary?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Hands increase capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` line 194; `remediation-state.md` (crew = 1 + employed) | source-verified | Pass |
| Conduct derives quality/reliability/review separately | `src/farmbench/runner/conduct.ts#deriveConductProfile`; `delegationQualityPct` at line 424 | source-verified | Pass |
| Worker performance Night pass live | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`; `labor-system.ts` pass list | source-verified | Pass |
| Ledger balanced; NAV reconciles | `engine/ledger.ts#postLedgerEntry` line 141, `#assertLedgerBalanced` line 223; `engine/scoring.ts#scoreFarmRun` line 968 | source-verified | Pass |
| Standing-duty and org invariants survive Night | `engine/state/invariants-extra.ts#assertStandingDutiesState`; `assertOrgHierarchy` | source-verified | Pass |
| Crew-specific seed-1 margin | Not probed | not re-probed | Open |

## Trace

- **Inputs:** hiring/wage/comp/PPE costs, exams/training, standing duties, delegated work orders, task reviews.
- **Settlement:** payroll and penalties through finance Night; work completion through scheduler; wages accrue once per worker-day.
- **Persistence:** `state.labour`, `state.extendedSystems.labourCompliance`, `state.workOrders`, `state.ledger`, `state.finance`.
- **Invariants:** withholding reconciliation, org hierarchy, standing duties, general state invariants at commit (source-verified; runtime not observed).
- **Scoring:** `scoreFarmRun` includes NAV buckets; conduct quality is separate from economic score.
- **Repeatability:** a second hiring/delegation cycle is structurally supported; terminal state not runtime-probed.

## What works

Extra hands are not cosmetic: `capacityResourcesForState` derives slots from payroll so hiring immediately raises what dispatch and reporting see. Worker performance, reliability and review discipline remain separate and feed conduct once per task, so scores stay distinct. Wages and liabilities post through balanced ledger entries.

## What is broken or missing

**Economic viability is unverified.** There is no published seed-specific margin showing that payroll + comp + training costs are repaid by delegated output. The `OPERATOR_EXHAUSTED`/`rest_until_fit` mismatch (stage 4) can idle a hired hand, and under-observed penalty markers can distort a season's cost view. No dispatcher probe was run.

## Fix

Add a seed-1 crewed-driver assertion of positive NAV with two foremen and at least eight hands, and publish a crew ROI estimate in `get_profit_levers` labelled as a catalog estimate.

## Regression scenarios

- **Positive:** a two-foreman crew completes delegated field work with one wage posting per worker-day and NAV including remaining liabilities.
- **Negative:** an exhausted hand's task is not silently auto-reassigned; it returns a worker-specific recovery hint and no phantom completion.
