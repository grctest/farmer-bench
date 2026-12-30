# 2. Inspection and condition decay

## Scope

Verify the inspection risk formula, seeded `machinery` draw, failure stamp and −15 condition loss,
the shared Night-failure loss, inspection stamps, and that the due-day clock crosses a year boundary.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Inspection risk = `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | pass | source-verified |
| Seeded `machinery` draw coordinate `infrastructure:<id>` | `inspectInfrastructureAsset` → `uniform(seed, 'machinery', state.clock.day, 'infrastructure:'+assetId, 0)` | pass | source-verified |
| Failed draw sets `failed`, `failedYearIndex`, `failedDay` | `inspectInfrastructureAsset`, only when `existing.failed !== true` | pass | source-verified |
| Newly failed asset loses `max(0, conditionPct − 15)` | `inspectInfrastructureAsset` | pass | source-verified |
| Passed inspection updates `lastInspectedYearIndex` / `lastInspectedDay` | `inspectInfrastructureAsset` (always sets the stamps, regardless of draw) | pass | source-verified |
| Re-inspection of a failed asset does not apply a second loss | `newlyFailed = failed && existing.failed !== true` | pass | source-verified |
| Night failure uses the same −15 loss | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | pass | source-verified |
| Due-day clock crosses a year boundary | `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | **fail (semantics)** | source-verified |
| Condition decays over time/use | none found | **fail** | source-verified |

## End-to-end trace

- **Public tool/action:** `inspect_infrastructure_asset` (`domain: operations`, `action: inspect_infrastructure`, phase M/A/E).
  Declared input schema: `{type:'object', additionalProperties:false, properties:{assetId:{type:'string'}},
  required:['assetId']}`. Aliases: `asset_id` via `src/farmbench/tools/registry.ts` `REQUIRED_TOOL_ARGS`.
- **Availability predicate:** always registered; the handler requires a non-empty run seed from
  `context.seed` and returns `VALIDATION_ERROR` if absent.
- **Handler:** `src/farmbench/tools/registry/infrastructure.ts` (`inspect_infrastructure_asset`);
  returns `INSPECTION_DEFECT` on a failed draw, `OK` otherwise, and reports `{asset, failed}`.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`.
  `overdue = infrastructureOverdueDays(state, existing)`. `risk = min(0.95, ((100 − conditionPct)/100) * 0.3
  + overdue * 0.002)`. `draw = uniform(seed, 'machinery', clock.day, 'infrastructure:' + assetId, 0)`.
  On a new failure: `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct:max(0, conditionPct−15)`.
  On any inspection: `lastInspectedYearIndex = clock.yearIndex`, `lastInspectedDay = clock.day`,
  and `lastDueNoticeYearIndex` is cleared by `withoutDueNoticeStamp`.
- **Scheduler/Night caller:** the asset is also rolled at Night by
  `advanceInfrastructureNight` (called from `src/farmbench/engine/automation.ts#runNightAutomations`,
  in turn called by `src/farmbench/engine/scheduler/index.ts`). It skips assets inspected this year
  (`asset.lastInspectedYearIndex === clock.yearIndex`) and assets before their due day.
- **Persisted state and invariants:** `InfrastructureAssetState` fields in
  `extendedSystems.infrastructure.assets`; `assertInfrastructureState` checks condition bounds,
  due-day range, failure-date presence and uniqueness. No check bounds `lastInspectedDay` (F-GEN-08).
- **Observation / alert:** `get_infrastructure_status` reports `overdueDays`, `daysUntilDue`,
  `enablingTool` (`inspect_infrastructure_asset` when overdue > 0); `projectAssetWatch` adds the same
  fields to the asset-watch row; `advanceInfrastructureNight` emits `INFRASTRUCTURE_INSPECTION_DUE`.
- **Ledger / NAV settlement:** inspection posts no cash. A failure applies −15 condition, and
  `infrastructureAssetNavValueCents` prices basis × condition and subtracts one `repairCostCents`
  write-down when `failed`.
- **Repeatability:** the draw coordinate omits `yearIndex`, so the same asset on the same day of a
  later year draws the same uniform value; risk varies with condition/overdue only. This is stable
  determinism, recorded as an observation, not a defect.

## Source-derived finding: the overdue clock is wrong after an inspection

`infrastructureOverdueDays` computes:

```ts
const origin = asset.lastInspectedYearIndex ?? asset.registeredYearIndex ?? state.clock.yearIndex - 1;
return Math.max(0, (state.clock.yearIndex - origin) * 365 + state.clock.day - asset.dueDay);
```

`lastInspectedDay` is stored but never used. With `generator` due on day 100, an asset inspected
on day 100 of year 0 (`lastInspectedYearIndex = 0`) is:

- **same year, day 101:** overdue = `0*365 + 101 − 100 = 1` — reported overdue immediately after a
  timely inspection; `get_infrastructure_status` switches `enablingTool` back to
  `inspect_infrastructure_asset`;
- **next year, day 100 (the intended timely inspection):** overdue = `1*365 + 100 − 100 = 365`;
  inspection risk = `min(0.95, 0 + 365 × 0.002) = 0.73` despite condition 100;
- **Night failure** on that same next-year due night uses `min(0.9, 0 + 0.73) = 0.73` if the agent
  has not yet inspected.

This is a source-derived arithmetic impossibility for the intended annual cycle (F-GEN-01).

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass (exact `assetId`, seed present in session) |
| Executed | pass |
| Effective | **partial** — risk and condition mutate, but the annual due clock makes timely yearly inspections fail at 73% |
| Observable/recoverable | pass for readout, fail for due status after inspection (same F-GEN-01) |
| Settled/durable | pass |
| Repeatable/economical | **fail** — a second-year on-time inspection is penalized by a phantom 365 overdue days |

## Status

**Partially functional.** The formula and mutation are present; the overdue clock (F-GEN-01) and
the absence of any routine condition wear (F-GEN-03) break the "decaying physical state" model.

**Evidence class:** `source-verified`. **Runtime probe:** none.
