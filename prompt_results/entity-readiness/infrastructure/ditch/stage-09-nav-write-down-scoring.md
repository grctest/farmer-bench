# Stage 9 — NAV, write-down and scoring (`ditch`)

Verdict: **Partially functional** (single live aggregator; one dead divergent pricer). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Live pricer | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48`, called at `scoring.ts:557` | Pass |
| Single authority | One condition write-down from persisted `conditionPct`/`failed`/`repairCostCents` | Pass |
| Divergent helper | `infrastructure-service.ts#infrastructureAssetNavCents:306-312` has no value caller | Fail (DIT-08) |
| Restore on repair | `repairInfrastructureAsset` sets condition 100 → NAV bucket recovers | Pass |

## Complete trace

- **Public tool/action + schema**: `get_nav_breakdown`, `get_balance_sheet` (read-only).
- **Availability predicate**: NAV bucket is neutral when the infrastructure seam is absent.
- **Handler**: N/A.
- **Engine mutation**: scoring reads persisted state; no mutation.
- **Scheduler/Night caller**: Night failure and storm/flood damage change the inputs; scoring runs on phase/night close and at terminal state.
- **Persisted state/invariants**: `assertNavBreakdownReconciles` keeps parts summing to the whole; asset state bounded by `assertInfrastructureState`.
- **Observation/alert**: `get_nav_breakdown` publishes `infrastructureAssetNavCents`.
- **Ledger/NAV**: basis 100,000c × condition/100 minus one `repairCostCents` step when failed; both NAV bases include the signed bucket. Failed asset reduces NAV once; repair restores it.
- **Exact source symbols**: `infrastructureAssetNavValueCents`, `computeNav`, `computeDetailedNav`, `infrastructureAssetNavCents`, `scoring.ts:555-564,626,725`.
- **Evidence class**: source-verified; runtime not re-probed.

## Findings

DIT-08 (Low, open). The registration cash/NAV asymmetry is DIT-06 (Medium). The power-continuity bucket noted in the prompt scope guardrail has no producer and is not credited.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
