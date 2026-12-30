# 2. Inspection and condition decay

## Scope

Verify `inspectInfrastructureAsset` uses
`min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the seeded
`machinery` stream `infrastructure:<id>`; on a failed draw it sets
`failed`/`failedYearIndex`/`failedDay` and applies the
`max(0, conditionPct − 15)` loss to a newly failed asset. Confirm
`advanceInfrastructureNight` applies the same loss on a Night-detected failure,
and that a passed inspection updates `lastInspectedDay`/`lastInspectedYearIndex`.
Check the due-day clock advances across a year boundary.

## Verdict

**Partially functional.** The risk formula, the seeded draw, the failure stamps
and the −15 condition loss are exact, and a passed inspection stamps
`lastInspectedDay`/`lastInspectedYearIndex`. Two things break the intended
140-day cycle: the overdue clock is not an annual recurring deadline
(FENCE-01), and nothing decays a fence's condition between inspections — a
healthy fence's inspection risk is exactly zero (FENCE-04).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Risk formula | pass | source-verified | `inspectInfrastructureAsset` (`infrastructure-assets.ts` 1075–1142): `risk = Math.min(0.95, ((100 - existing.conditionPct)/100) * 0.3 + overdue * 0.002)` |
| Seeded draw | pass | source-verified | `uniform(seed, 'machinery', state.clock.day, \`infrastructure:${assetId}\`, 0)`; no seed -> tool returns `VALIDATION_ERROR` (`registry/infrastructure.ts` 294–302) |
| Failure stamps | pass | source-verified | on `newlyFailed`: `failed: true`, `failedYearIndex`, `failedDay`; no re-charge for an already-failed asset |
| Condition loss | pass | source-verified | `conditionPct: Math.max(0, existing.conditionPct - 15)` on newly failed inspection and on Night-detected failure (`infrastructure-assets.ts` 3402–3410) |
| Passed inspection stamps | pass | source-verified | `lastInspectedYearIndex`, `lastInspectedDay` written on every successful `inspectInfrastructureAsset` call; `withoutDueNoticeStamp` clears the year notice stamp |
| Night-detected failure loss | pass | source-verified | `advanceInfrastructureNight` applies the same −15 to `conditionPct` and stamps `failed`/`failedYearIndex`/`failedDay` |
| Overdue clock across year | **fail** | source-verified | `infrastructureOverdueDays` (`infrastructure-service.ts` 87–102) anchors the deadline to the last-inspection year's calendar day; after an on-time day-140 inspection the asset is "1 day overdue" on day 141 and "365 days overdue" at the next year's day 140 (FENCE-01) |
| Passive condition decay | **absent** | source-verified | no code path lowers `conditionPct` except inspection/Night failure (−15), storm damage, flood exposure and repair/construct restoration (FENCE-04) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset` (`action: 'inspect_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.92) | source-verified |
| Exact schema | `{ type:'object', additionalProperties:false, properties:{ assetId:{type:'string'} }, required:['assetId'] }` plus the `asset_id` alias | source-verified |
| Availability predicate | phase `M/A/E`, no prerequisite; requires a run seed in `context.seed` (dispatcher supplies `session.run.seed`) | source-verified |
| Dispatcher | `invokeToolCore` -> normalize -> validate -> handler; `assetId` accepts `asset_id` | source-verified |
| Handler | `registry/infrastructure.ts` 273–317: rejects a blank seed, invokes engine, returns `INSPECTION_DEFECT` when the draw fails else `OK`, `data: { asset, failed }` | source-verified |
| Engine mutation | `inspectInfrastructureAsset` (`infrastructure-assets.ts` 1075–1142) updates `lastInspected*`, failure stamps and condition, then `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | inspection is agent-driven; `advanceInfrastructureNight` (from `runNightAutomations`) is the parallel Night authority | source-verified |
| Persisted state & invariants | `lastInspectedYearIndex`/`lastInspectedDay` pairing, `failed` with `failedYearIndex`/`failedDay` pairing, `conditionPct` 0–100 (`assertInfrastructureState`) | source-verified |
| Observation/alert | `get_infrastructure_status` / `assetWatch` re-read `lastInspected*`, `failed`, `overdueDays`; the tool response carries the mutated asset | source-verified |
| Ledger/NAV settlement | inspection posts no cash; a failure's condition loss flows into `infrastructureAssetNavValueCents` (`basis * condition/100 - repairCostCents`) | source-verified |
| Exact source symbols | `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `uniform` (machinery stream) | source-verified |

## Notes

- The RNG coordinate omits the year (`state.clock.day` only), so a fence
  inspected at the same day-of-year in consecutive years consumes an identical
  draw. It is deterministic but not year-independent. See FENCE-12.
- `get_infrastructure_status.daysUntilDue` is computed as
  `Math.max(0, asset.dueDay - state.clock.day)` in the tool, not via the
  year-aware `infrastructureDaysUntilDue` helper. See FENCE-08.
