# 2. Inspection and condition decay

## Scope

The seeded inspection roll must use
`min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` on the `machinery` stream
keyed by the asset; a failed draw must set `failed`/`failedYearIndex`/`failedDay`
and apply exactly `max(0, conditionPct − 15)` to a newly failed asset (no double
penalty); a passing inspection updates `lastInspectedDay`/`lastInspectedYearIndex`;
the due-day clock must survive a year boundary; and the asset must actually
decay in condition over a season.

## Verdict

**Partially functional.** Inspection, the failure penalty, the date stamps and
the year-aware overdue clock are correct in source. **Condition decay does not
exist for infrastructure assets** ([DITCH-03](findings-and-fixes.md)),
re-inspection can misreport the outcome
([DITCH-06](findings-and-fixes.md)), and the RNG draw is not year-scoped
([DITCH-13](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | pass | source-verified | `inspect_infrastructure_asset`, phase M/A/E, one registry entry (order 59.92) |
| Schema | pass | source-verified | declared `inputSchema`: `{type:'object', additionalProperties:false, properties:{assetId:{type:'string'}}, required:['assetId']}`; required group adds `asset_id` (DITCH-08) |
| Reachable | pass | source-verified | requires only `context.seed`; the runner supplies `session.run.seed` (`runner/dispatcher.ts` line 665/1583); no state prerequisite |
| Executed | pass | source-verified | `inspectInfrastructureAsset(state, assetId, context.seed)`; no `dry_run` |
| Risk formula | pass | source-verified | line 1089–1093: `Math.min(0.95, ((100−conditionPct)/100)*0.3 + overdue*0.002)` |
| RNG key | partial | source-verified | `uniform(seed, 'machinery', state.clock.day, 'infrastructure:${assetId}', 0)` — `machinery` stream and `infrastructure:<id>` present, but no `yearIndex` (DITCH-13) |
| Failed-draw mutation | pass | source-verified | `newlyFailed = failed && existing.failed !== true`; sets `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, condition − 15)` |
| No double penalty on an already-failed asset | pass | source-verified | `newlyFailed` guard; `advanceInfrastructureNight` skips `asset.failed === true` |
| Passed-inspection stamps | pass | source-verified | `lastInspectedYearIndex: clock.yearIndex`, `lastInspectedDay: clock.day`, `withoutDueNoticeStamp(existing)` |
| Due-day clock across year boundary | pass | source-verified | `infrastructureOverdueDays` (infrastructure-service.ts 88–100) uses `(year − origin)*365 + day − dueDay`; `infrastructureDaysUntilDue` mirrors it |
| Condition decay | **fail** | source-verified | no wear path touches infrastructure assets (`structure-wear-night.ts` only `state.structures`/manure; `advanceInfrastructureNight` only the −15 failure) — DITCH-03 |
| Observable/recoverable | partial | source-verified | `INSPECTION_DEFECT` on fail; but re-inspection of a failed asset can return `OK`/`failed:false` while `asset.failed` stays true — DITCH-06 |
| Settled/durable | pass | source-verified | mutations land in `extendedSystems.infrastructure.assets`; `assertInfrastructureState` validates the failed date pair and inspection date pair |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset`; `action: 'inspect_infrastructure'`; `domain: 'operations'`; `phase: 'M/A/E'`; order 59.92 | source-verified |
| Exact schema | hand-written: `properties: { assetId: { type: 'string' } }`, `required: ['assetId']`, `additionalProperties: false`; `withDeclaredRequiredArgs` adds `asset_id` + `allOf` anyOf; validation accepts both but the handler reads only `assetId` (DITCH-08) | source-verified |
| Availability predicate | phase M/A/E; no prerequisite; no state gate | source-verified |
| Dispatcher | `invokeToolCore` → phase check → `validateToolArgs` → handler; `context.seed` required or handler returns `VALIDATION_ERROR { reason: 'inspection requires the run seed' }` | source-verified |
| Handler | `tools/registry/infrastructure.ts` 273–317: requires non-empty seed → `inspectInfrastructureAsset` → code `INSPECTION_DEFECT` when `result.failed`, else `OK`; `UNKNOWN_ID` on a thrown unknown asset | source-verified |
| Engine mutation | `engine/infrastructure-assets.ts#inspectInfrastructureAsset` (1075–1134): resolves index, computes overdue, risk, `uniform` draw, `failed`; builds asset with stamps; `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | none for inspection; the Night pass independently rolls failures for uninspected overdue assets (stage 03) | source-verified |
| Persisted state & invariants | `lastInspectedYearIndex` + `lastInspectedDay` written together (invariant checks pairing); `failed` requires `failedYearIndex`+`failedDay` | source-verified |
| Observation/alert | failed asset appears in `get_infrastructure_status` with `failed:true`, `enablingTool: 'repair_infrastructure_asset'`; `assetWatch` shows `blocked`; `INFRASTRUCTURE_FAILED` / kind-specific notice names the repair tool | source-verified |
| Ledger/NAV | inspection posts no cash; a failure lowers the NAV bucket via condition × basis minus `repairCostCents` (stage 09) | source-verified |
| Exact source symbols | `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `uniform` (`core/rng.ts`), `CONSTRUCT_CONDITION_GAIN_PCT` (unrelated to inspection) | source-verified |

## Condition-decay detail

- `advanceInfrastructureNight` (3379–3520) only runs the failure roll and notice
  emission. It does not decrement condition on healthy assets.
- `structuresWearNight` (`engine/finance/structure-wear-night.ts`) decrements
  `state.structures` and manure facilities −0.5pt every 30 days; it never reads
  `extendedSystems.infrastructure.assets`.
- Consequence: a ditch registered at 100 condition has inspection risk `0` on
  its day-90 due date. The only ways to lose condition are a failed roll on an
  overdue asset, a storm (`applyStructureWeatherDamage`), or flood exposure
  (`applyFloodAssetExposure`).
- `infrastructureOverdueDays` for an asset registered on day 200 is `110`
  immediately (origin = registration year). This is defensible as "annual due
  day" semantics but should be documented; `get_infrastructure_status`'s
  non-year-aware `daysUntilDue` then contradicts it (DITCH-07).

## Evidence class

`source-verified`. No runtime probe was run.

