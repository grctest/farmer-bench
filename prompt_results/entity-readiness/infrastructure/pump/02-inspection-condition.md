# 2. Inspection and condition decay

## Scope

Verify `inspectInfrastructureAsset` uses
`min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the seeded
`machinery` stream `infrastructure:<id>`; on a failed draw it sets
`failed`/`failedYearIndex`/`failedDay` and applies the
`max(0, conditionPct − 15)` loss to a newly failed asset. Confirm
`advanceInfrastructureNight` applies the same loss on a Night-detected
failure, and that a passed inspection updates
`lastInspectedDay`/`lastInspectedYearIndex`. Check the due-day clock advances
across a year boundary.

## Verdict

**Partially functional.** The inspection risk formula, seeded draw, failure
stamps, 15-point loss and successful-inspection stamps all match. Two defects:
the overdue helper does not reset after an on-time inspection, so the second
annual cycle begins 365 days overdue (PUMP-01); and there is no passive
condition decay, so a pump inspected on time at 100% never degrades or fails
(PUMP-04).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Risk formula | pass | source-verified | `inspectInfrastructureAsset`: `risk = Math.min(0.95, ((100 − conditionPct)/100)*0.3 + overdue*0.002)` (`infrastructure-assets.ts` 1085–1090) |
| Seed stream | pass (year caveat) | source-verified | `uniform(seed, 'machinery', state.clock.day, 'infrastructure:' + assetId, 0)` (1092–1098) — no `yearIndex` (PUMP-11) |
| Failure draw & loss | pass | source-verified | `newlyFailed = failed && existing.failed !== true`; sets `failed/failedYearIndex/failedDay` and `conditionPct = max(0, existing.conditionPct − 15)` (1100–1117) |
| Repeated inspection protection | pass | source-verified | an already-failed asset is not charged the 15-point penalty again (`newlyFailed` guard) |
| Passed inspection stamps | pass | source-verified | `lastInspectedYearIndex`/`lastInspectedDay` always updated (1100–1104) |
| Night same loss | pass | source-verified | `advanceInfrastructureNight` sets `conditionPct = max(0, asset.conditionPct − 15)` on a Night-detected failure (3406–3417) |
| Overdue formula | **fail** | source-verified | `infrastructureOverdueDays = max(0, (yearIndex − origin)*365 + day − dueDay)`; after an on-time year-0 inspection, year 1 day 110 reads 365 overdue (PUMP-01) |
| Year boundary | partial | source-verified | the helper is year-aware but does not reset; committed tests pin the cumulative arithmetic (`tests/unit/r45-agent3-due-date.test.ts`, F-05) |
| Passive decay | **fail** | source-verified | `structuresWearNight` cycles only `state.structures` and manure facilities; no infrastructure wear writer (PUMP-04) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset` (`action: 'inspect_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.92) | source-verified |
| Exact schema | `{ type:'object', additionalProperties:false, properties:{ assetId:{type:'string'} }, required:['assetId'] }`; `REQUIRED_TOOL_ARGS` admits `assetId`/`asset_id` | source-verified |
| Availability predicate | phase `M/A/E`; rejects when `context.seed` is missing (`VALIDATION_ERROR`) | source-verified |
| Dispatcher | dispatcher passes `seed: session.run.seed` (`runner/dispatcher.ts` 1580–1586); `normalizeToolArgKeys` mirrors `asset_id`→`assetId` | source-verified |
| Handler | `registry/infrastructure.ts` 273–317: requires seed, calls `inspectInfrastructureAsset`, returns `INSPECTION_DEFECT` or `OK` with `asset` and `failed` | source-verified |
| Engine mutation | `inspectInfrastructureAsset` (`infrastructure-assets.ts` 1075–1139) → `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `advanceInfrastructureNight` (3379–3515) called from `runNightAutomations` (`automation.ts` 574) on the scheduler Night | source-verified |
| Persisted state & invariants | `lastInspectedYearIndex`, `lastInspectedDay`, `failed`, `failedYearIndex`, `failedDay`, `conditionPct` on the asset; `assertInfrastructureState` enforces failure-date pairing and condition 0–100 | source-verified |
| Observation/alert | `get_infrastructure_status` returns `overdueDays` and `enablingTool`; Night emits `INFRASTRUCTURE_INSPECTION_DUE` / `INFRASTRUCTURE_FAILED` | source-verified |
| Ledger/NAV settlement | inspection posts no cash; condition loss feeds `infrastructureAssetNavValueCents` in NAV | source-verified |
| Exact source symbols | `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `advanceInfrastructureNight`, `STRUCTURE_FAILED_CONDITION_PCT` | source-verified |

## Notes

- `uniform(..., state.clock.day, 'infrastructure:' + assetId, 0)` is not
  year-scoped; the Night stream is (`'infrastructure-night:${yearIndex}:${id}'`).
  See PUMP-11.
- The due-day arithmetic also feeds the inspection risk, so once the year
  boundary is crossed the same formula inflates inspection risk as well as the
  Night roll (PUMP-01).

