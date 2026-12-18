# Stage 3: Night failure and notices

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | no tool; Night system wired through scheduler → automation → `advanceInfrastructureNight` |
| Reachable | PASS | runs on `clock.phase === 'night'` with a non-empty seed |
| Executed | PASS | seeded failure roll stamps `failed` and applies the 15-point loss; notice stream emitted |
| Effective | PASS | failed pump changes condition, service derates, stock water and NAV — not notice-only |
| Observable and recoverable | PASS | `INFRASTRUCTURE_FAILED`, kind-specific `INFRASTRUCTURE_FAILED_PUMP`, `INFRASTRUCTURE_INSPECTION_DUE`, each with ids and `repair_infrastructure_asset`/`inspect_infrastructure_asset` |
| Settled and durable | PASS | asset row mutated once; stamps suppress repeat notices per year; invariant hub revalidates |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** none (automatic Night behavior).
- **Registration / availability predicate:** `src/farmbench/engine/scheduler/index.ts#...` (lines 2307–2314) calls `runNightAutomations` only when `completedClock.phase === 'night'`, passing `context.seed`.
- **Handler:** `src/farmbench/engine/automation.ts#runNightAutomations` (line 556) calls `advanceInfrastructureNight(state, clock, seed)` first in the Night chain.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` (lines 3167–3324): for each uninspected, overdue, non-failed asset with a seed, risk `min(0.9, ((100−conditionPct)/100)*0.2 + overdueDays*0.002)`, draw `uniform(seed,'machinery',clock.day,'infrastructure-night:${clock.yearIndex}:${asset.id}',0)`; on failure sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, condition−15)`. Due notices suppressed by `lastDueNoticeYearIndex`; failure notices by `lastFailureNoticeYearIndex` (both cleared by repair). Starts with `applyPumpDependentOrderExposure` for the no-asset/unchanged path and ends with `applyStorageNightTail` + `applyPumpDependentOrderExposure`.
- **Scheduler/Night caller:** scheduler Night phase → `runNightAutomations` → `advanceInfrastructureNight` → `applyPumpDependentOrderExposure` (lines 2799–2837) → `applyStorageNightTail`.
- **Persisted state and invariants:** failure/due stamps on `InfrastructureAssetState`; `assertInfrastructureState` validates persisted pairs.
- **Observation/alert:** notice codes `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` (lines 3291–3302) carry `failedAssetIds` and `enablingTool`, plus kind-specific `infrastructureFailureCode('pump') → INFRASTRUCTURE_FAILED_PUMP` (lines 3303–3317); `PUMP_DEPENDENT_ORDER_BLOCKED` for active irrigation orders (Stage 4 finding).
- **Ledger/NAV settlement:** the Night 15-point loss and `failed` flag flow to the single NAV pricer (Stage 9).
- **Exact source symbols:** `advanceInfrastructureNight`, `runNightAutomations`, `infrastructureFailureCode`, `applyPumpDependentOrderExposure`, `applyStorageNightTail`, `uniform`.
- **Evidence class:** source-verified.

## Entity-specific checks

- Night risk formula uses the `0.2`/`0.002` coefficients and `0.9` cap as specified; the seeded `machinery` stream is distinct from inspection's key.
- A silent failure is prevented: every newly failed asset gets a failure notice; repeated notices are suppressed by a repair-cleared stamp, so suppression does not hide a new episode.
- A notice with no state change is not the case here: failure mutates condition and `failed`, which change service and NAV.

## Findings

- No stage-specific defect. The notice-only irrigation-block nuance for already-dispatched orders is recorded as `PU-ACTIVE-IRRIGATION-BLOCK` in Stage 4 / [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](../README.md).
