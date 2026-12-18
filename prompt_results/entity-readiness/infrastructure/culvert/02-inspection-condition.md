# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` / `inspect_infrastructure`, one entry, phase `M/A/E`, alias `asset_id` admitted |
| Reachable | PASS | requires a non-empty run seed from `ToolInvocationContext`; otherwise `VALIDATION_ERROR` with a reason, not a silent draw |
| Executed | PASS | handler calls `inspectInfrastructureAsset(state, assetId, context.seed)`; unknown id maps to `UNKNOWN_ID` |
| Effective | PASS | published risk formula, seeded `machinery` draw, 15-point newly-failed loss, `lastInspected*` stamps |
| Observable and recoverable | PASS | result reports `INSPECTION_DEFECT` + asset + failed flag; status tool publishes `overdueDays` and `enablingTool` |
| Settled and durable | PASS | asset stamps persist; service derates recomputed; no cash posts on inspection |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** `inspect_infrastructure_asset` / `inspect_infrastructure` (`tools/registry/infrastructure.ts`, order 59.92, `M/A/E`). Generated schema from `input-schema-fallbacks.json#inspect_infrastructure_asset` admits `assetId`/`asset_id` and `fieldId`/`field_id`; `normalizeToolArgKeys` mirrors the alias. No caller-controlled risk, condition or outcome argument exists.
- **Registration and availability predicate.** Single registry entry; `providerVisibleTools` admits it; `availableToolsForState` applies no enterprise prerequisite. The handler's own seed prerequisite is the only gate.
- **Handler.** `stringArg(input,'assetId')`, checks `context?.seed`, calls the engine helper inside try/catch; `result.failed` → `INSPECTION_DEFECT`, else `OK`; thrown unknown id → `UNKNOWN_ID`.
- **Engine mutation.** `inspectInfrastructureAsset` (`infrastructure-assets.ts#inspectInfrastructureAsset`): `risk = min(0.95, ((100−conditionPct)/100)×0.3 + overdue×0.002)`; draw `uniform(seed, 'machinery', clock.day, 'infrastructure:<assetId>', 0)`; `failed = draw < risk`; `newlyFailed = failed && existing.failed !== true`; on a new failure sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, conditionPct − 15)`; always clears the due-notice stamp (`withoutDueNoticeStamp`) and writes `lastInspectedYearIndex`/`lastInspectedDay`; recomputes service derates. A passed inspection changes no condition and posts no cash.
- **Scheduler/Night caller.** Inspection is synchronous at the tool boundary. Night failure is separate (`advanceInfrastructureNight`, stage 3) and skips assets already inspected in the current year.
- **Persisted state and invariants.** `infrastructure.assets[i].lastInspected*`, `failed*`, `conditionPct`, `lastDueNoticeYearIndex` cleared; `assertInfrastructureState` requires paired inspection stamps and failure dates.
- **Observation/alert.** `get_infrastructure_status` reports `overdueDays`, `daysUntilDue`, `enablingTool: 'inspect_infrastructure_asset'` when overdue; next night's `INFRASTRUCTURE_INSPECTION_DUE` notice names the asset and tool.
- **Ledger/NAV settlement.** No cash entry on inspection; the 15-point loss and `failed` flag flow to `infrastructureAssetNavValueCents` (basis × condition − repair-cost write-down), so NAV falls at inspection-detected failure.
- **Exact symbols.** `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `uniform`, `withoutDueNoticeStamp`, `applyInfrastructureServiceDerates`, `assertInfrastructureState`.

## Entity-specific checks

- Risk formula exactly `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)`: `infrastructure-assets.ts:923-926`. **source-verified**
- Seeded stream `machinery` with key `infrastructure:<id>`: `infrastructure-assets.ts:927-933`. **source-verified**
- Failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct − 15)` only to a newly failed asset: `infrastructure-assets.ts:939-951`. **source-verified**
- Passed inspection updates `lastInspectedDay`/`lastInspectedYearIndex`: `infrastructure-assets.ts:940-943`. **source-verified**
- Due-day clock crosses a year boundary through `infrastructureOverdueDays`: origin `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` and `(yearIndex−origin)×365 + day − dueDay` (`infrastructure-service.ts:87-99`). **source-verified**
- Arithmetic: a brand-new condition-100 culvert inspected exactly on day 120 has `overdue = 0` and `risk = 0`; seeded failure becomes reachable only with prior condition loss or overdue days. **source-derived arithmetic** (not a runtime claim).

## Findings

- No stage-specific finding. See pack-wide [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
