# 2. Inspection and condition decay

## Scope

Verify `inspectInfrastructureAsset` uses
`min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the seeded
`machinery` stream `infrastructure:<id>`; on a failed draw it sets
`failed`/`failedYearIndex`/`failedDay` and applies the `max(0, conditionPct − 15)`
loss to a newly failed asset. Confirm `advanceInfrastructureNight` applies the
same loss on a Night-detected failure, and that a passed inspection updates
`lastInspectedDay`/`lastInspectedYearIndex`. Check the due-day clock advances
across a year boundary.

## Verdict

**Partially functional.** The risk formula, the seeded `machinery` draw, the
−15 failure penalty, the date stamps and the no-double-penalty guard all match
the prompt. **The due-day clock does not advance correctly across a year
boundary after an inspection (FE-01)**, infrastructure assets have **no
condition decay** (FE-04), re-inspection can report `OK`/`failed:false` for a
failed asset (FE-08), and the draw is not year-scoped (FE-10).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed / one entry | pass | source-verified | `inspect_infrastructure_asset`, order 59.92, phase `M/A/E` (`registry/infrastructure.ts` 273–315) |
| Schema | pass | source-verified | hand-written `{ type:'object', additionalProperties:false, properties:{ assetId:{type:'string'} }, required:['assetId'] }`; alias expansion admits `asset_id` |
| Reachable | pass | source-verified | requires a non-empty `context.seed` (runner supplies `session.run.seed`, `runner/dispatcher.ts` 665/1583); no other prerequisite |
| Risk formula | pass | source-verified | `Math.min(0.95, ((100 − existing.conditionPct) / 100) * 0.3 + overdue * 0.002)` (`infrastructure-assets.ts` 1088–1091) |
| RNG key | partial | source-verified | `uniform(seed, 'machinery', state.clock.day, 'infrastructure:${assetId}', 0)` — stream and `infrastructure:<id>` match; no year in the coordinate (FE-10) |
| Failed-draw mutation | pass | source-verified | `newlyFailed = failed && existing.failed !== true`; sets `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, existing.conditionPct − 15)` (1104–1114) |
| No double penalty | pass | source-verified | `newlyFailed` guard; `advanceInfrastructureNight` skips failed assets (`if (asset.failed === true) continue;`) |
| Passed-inspection stamps | pass | source-verified | `lastInspectedYearIndex: state.clock.yearIndex`, `lastInspectedDay: state.clock.day`, `withoutDueNoticeStamp(existing)` (1102–1105) |
| Night-detected failure loss | pass | source-verified | `advanceInfrastructureNight` subtracts 15 on the Night roll (3379–3435) |
| Due-day clock across a year boundary | **fail** | source-verified | `infrastructureOverdueDays` (85–99) yields 365 at the next year's due day after an on-time inspection (FE-01); `infrastructureDaysUntilDue` (104–116) mirrors the same origin arithmetic |
| Condition decay | **fail** | source-verified | no wear path touches infrastructure assets; `structure-wear-night.ts#structuresWearNight` decrements only `state.structures` and manure facilities — FE-04 |
| Observable/recoverable | partial | source-verified | `get_infrastructure_status` exposes condition/overdue/failed; the tool payload can report `OK` + `failed:false` for an already-failed asset (FE-08) |
| Settled/durable | pass | source-verified | writes land in `extendedSystems.infrastructure.assets`; `assertInfrastructureState` validates the inspection-date pair and failed-date pair |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset` (`action: 'inspect_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.92) | source-verified |
| Exact schema | hand-written as above; `required` + alias-expanded `asset_id` | source-verified |
| Availability predicate | phase `M/A/E`; no `prerequisite` / `available` callback | source-verified |
| Dispatcher | phase check → arg validation → `invokeTool`; returns `VALIDATION_ERROR { reason: 'inspection requires the run seed' }` when the seed is absent | source-verified |
| Handler | `tools/registry/infrastructure.ts` 273–315: calls `inspectInfrastructureAsset(state, assetId, context.seed)`; code `INSPECTION_DEFECT` when `result.failed`, else `OK`; `UNKNOWN_ID` on an unknown asset | source-verified |
| Engine mutation | `infrastructure-assets.ts#inspectInfrastructureAsset` (1075–1134): resolve index, `overdue = infrastructureOverdueDays(state, existing)`, risk, draw, `failed`, `newlyFailed`, build asset with stamps, `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | inspection is agent-initiated only; the Night pass separately rolls failures for uninspected overdue assets (stage 03) | source-verified |
| Persisted state & invariants | `lastInspectedYearIndex` + `lastInspectedDay` written together (invariant checks pairing, `assertInfrastructureState`); `failed` requires `failedYearIndex` + `failedDay` | source-verified |
| Observation/alert | failed asset appears in `get_infrastructure_status` (`failed:true`, `enablingTool: 'repair_infrastructure_asset'`) and `assetWatch` (`serviceState: 'blocked'`); Night emits `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` | source-verified |
| Ledger/NAV | inspection posts no cash; a newly failed asset decrements condition and NAV via the condition write-down + repairCostCents (stage 09) | source-verified |
| Exact source symbols | `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `uniform` (`core/rng.ts`), `applyInfrastructureServiceDerates` | source-verified |

## The year-boundary defect (FE-01)

Worked example (source-derived, not probed): field_entrance registered year 0,
`dueDay = 180`, inspected on year 0 day 180 (`lastInspectedYearIndex = 0`).

| Clock | Current `overdueDays` | Expected |
|---|---|---|
| year 0 day 180 (after inspect) | 0 | 0 |
| year 0 day 181 | 1 | 0 (next due is year 1 day 180) |
| year 1 day 1 | 186 | 0 |
| year 1 day 180 | 365 | 0 |
| year 1 day 181 | 366 | 1 |

At year 1 day 180 the inspection risk computes
`min(0.95, 0 + 365 × 0.002) = 0.73` for a healthy entrance; a Night roll on that
day computes `min(0.9, 0 + 365 × 0.002) = 0.73`. The committed test
`tests/unit/r45-agent3-due-date.test.ts` encodes the same one-year-shifted
semantics (`lastInspectedYearIndex: 0`, `dueDay: 300`, clock `(1, 5)` → `70`),
which is `committed-artifact`, not proof of intended behaviour. Fix and
regressions are in FE-01.

## Condition decay detail (FE-04)

- `structuresWearNight` (`engine/finance/structure-wear-night.ts`) decrements
  `state.structures` and manure facilities −0.5pt every 30 days; it never reads
  `extendedSystems.infrastructure.assets`.
- `advanceInfrastructureNight` only rolls a failure, never a routine decrement.
- The only ways a field_entrance loses condition are a failed inspection/Night
  roll (−15), a storm (`applyStructureWeatherDamage`, ≤ 40), or flood exposure
  (`applyFloodAssetExposure`, ≤ 15 base plus ≤ 10 runoff bonus).
- Consequence: an entrance registered at 100% and inspected on its due day has
  `risk = 0` and can never fail unless a weather/flood event hits it. The
  "decaying physical state" premise is absent.

## Evidence class

`source-verified`. No runtime probe was run.
