# Stage 3 — Night failure and notices

`advanceInfrastructureNight` must apply the overdue/condition risk to uninspected overdue assets, mutate state on failure, and emit `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices that name the recovery tool.

## Verdict

**Partially functional.** The risk roll, the `-15` condition loss and the notices all exist and carry `enablingTool`, so a failure is not silent. But notices for a failed asset are re-emitted every night with no suppression, and the risk that feeds the roll is inflated by the overdue-arithmetic defect (stage 2).

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Called from the Night automation composer | `src/farmbench/engine/automation.ts:501` | source-verified |
| Risk `min(0.9, ((100−condition)/100)*0.2 + overdue*0.002)` applied when not inspected this year and `day >= dueDay` | `src/farmbench/engine/infrastructure-assets.ts:3106-3115` | source-verified |
| Failure sets `failed`, failure date and `conditionPct − 15` | `src/farmbench/engine/infrastructure-assets.ts:3123-3131` | source-verified |
| `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices with `enablingTool` | `src/farmbench/engine/infrastructure-assets.ts:3187-3208` | source-verified |
| Kind-specific `INFRASTRUCTURE_FAILED_<KIND>` notice with `failedAssetIds` | `src/farmbench/engine/infrastructure-assets.ts:3209-3223`, `infrastructureFailureCode` at `infrastructure-service.ts:291-295` | source-verified |
| Due notices are suppressed once per year via `lastDueNoticeYearIndex` | `src/farmbench/engine/infrastructure-assets.ts:3134-3146` | source-verified |
| Failure notices are **not** suppressed: every failed asset is in `flagged` every night, and ids embed `yearIndex/day/index` | `src/farmbench/engine/infrastructure-assets.ts:3162-3225` | source-verified |

## Trace

- **Public tool/action:** no direct tool; Night engine pass.
- **Registration/availability predicate:** n/a (always runs when assets exist).
- **Handler:** `advanceInfrastructureNight(state, clock, seed)`.
- **Engine mutation:** condition and failure stamps on the asset array.
- **Scheduler/Night caller:** `runNightAutomations` → `advanceInfrastructureNight`.
- **Persisted state/invariants:** failure date completeness checked at `assertInfrastructureState`.
- **Observation/alert:** notices projected by `buildObservation`; `notice.enablingTool` is honoured in `observe-views.ts`.
- **Ledger/NAV settlement:** no direct cash; NAV falls with condition.
- **Exact symbols:** `advanceInfrastructureNight`, `infrastructureFailureCode`.
- **Evidence class:** source-verified.

## Notes

- The failure roll is skipped without a seed (`seed !== undefined && seed.length > 0`); the standard tick supplies one.
- A pump that fails at Night gets both a generic and a kind-specific notice, twice per night thereafter until repaired (finding P-06).
