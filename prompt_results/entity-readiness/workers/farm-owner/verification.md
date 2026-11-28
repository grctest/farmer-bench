# Farm owner — verification record (re-run 2026-11-28)

## What was verified

- Direct reads at HEAD `b22a8a34` of `delegation.ts`, `labor.ts`, `labor-system.ts`, `wellbeing-system.ts`, `owner-health.ts`, `owner-lifecycle.ts`, `household-system.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `observe.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `tools/registry/observe.ts`, `tools/registry/scheduler.ts`, `tools/registry/labor.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `lat.md/machinery-labor.md`, `lat.md/remediation-state.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`.
- Exact symbols/lines for `ORG_OWNER_ID`, `OWNER_SPAN_OF_CONTROL`, `OWNER_LABOR_COST_CENTS_PER_HOUR`, `OWNER_OPERATOR_BANDS`, `ownerWorkOutcome`, `isOwnerUnavailable`, `isOwnerAvailableForWork`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `operatorQualifiedForOperation`, `capacityResourcesForState`, `ownerStatusPayload`, `applyHouseholdNight`, and the tool registry entries.
- Git history for the owner-health availability change (`d65e9624`, 2026-11-28).

## What was NOT verified

- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof of worker booking, payroll posting, injury recovery or year-boundary persistence.
- Prior audit folders are **historical** only.

## Evidence classification

| Class | Used for |
|---|---|
| source-verified | All stage claims and symbol citations (direct reads, 2026-11-28) |
| committed-artifact | Commit `d65e9624` as dated evidence of owner-health availability gating, not runtime proof |
| runtime-probed | None |
| historical | Pre-existing `prompt_results/entity-readiness/**`, not used for status |

## Verdict reconciliation

Overall **Partially functional**: the owner loop is source-verified present (non-replaceable root, unpriced labour, fatigue/injury gates, certification exemption, span, Night persistence, terminal work gating), but the dedicated status tool omits lifecycle state, off-farm income lacks a ledger line, and economics/durability were not runtime-established.
