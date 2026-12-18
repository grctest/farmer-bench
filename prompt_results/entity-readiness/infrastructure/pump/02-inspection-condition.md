# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once with required `assetId` alias |
| Reachable | PASS | requires a non-empty run seed; `operations` domain, `M/A/E` phase |
| Executed | PASS | handler calls `inspectInfrastructureAsset`, returns `INSPECTION_DEFECT` on a failed draw |
| Effective | PASS | seeded `machinery`/`infrastructure:<id>` draw; failed asset gets `failed`, `failedYearIndex`, `failedDay`, 15-point condition loss once; passed inspection stamps `lastInspected*` |
| Observable and recoverable | PARTIAL | status/notice disclose state; observation watch omits due-day detail (`PU-STATUS-FIELD-PARITY`, Low) |
| Settled and durable | PASS | asset row mutated; invariant hub validates failure/inspection stamps; no cash posted for inspection |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `inspect_infrastructure_asset` (`action:'inspect_infrastructure'`, `phase:'M/A/E'`), `src/farmbench/tools/registry/infrastructure.ts#...` (lines 258–297). Required `assetId`/`asset_id` (`registry.ts#584`), closed generated schema.
- **Availability predicate:** handler refuses `context.seed === undefined || length === 0` with `VALIDATION_ERROR` "inspection requires the run seed".
- **Handler:** `inspectInfrastructureAsset.invoke` resolves `assetId`, calls `inspectInfrastructureAsset(state, assetId, context.seed)`; catches unknown id as `UNKNOWN_ID`.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (lines 908–966): risk `min(0.95, ((100−conditionPct)/100)*0.3 + overdue*0.002)`; draw `uniform(seed,'machinery',clock.day,'infrastructure:${assetId}',0)`; `failed = draw < risk`; `newlyFailed = failed && existing.failed !== true`; on newly failed sets `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, condition−15)`; always writes `lastInspectedYearIndex`/`lastInspectedDay` and clears `lastDueNoticeYearIndex`; then `applyInfrastructureServiceDerates`. Re-inspecting a failed asset never applies a second 15-point loss.
- **Scheduler/Night caller:** inspection is an explicit agent action; the Night counterpart is `advanceInfrastructureNight` (Stage 3).
- **Persisted state and invariants:** `InfrastructureAssetState` failure/inspection stamps; `assertInfrastructureState` requires paired `lastInspectedYearIndex`/`lastInspectedDay` and, when `failed`, both failure stamps.
- **Observation/alert:** on a failed draw the tool returns code `INSPECTION_DEFECT` with `{asset, failed}`; status tool shows condition, overdue and enabling tool.
- **Ledger/NAV settlement:** inspection posts no cash; the persisted condition change flows to NAV via `infrastructureAssetNavValueCents` (Stage 9).
- **Exact source symbols:** `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `uniform`, `applyInfrastructureServiceDerates`, `assertInfrastructureState`.
- **Evidence class:** source-verified.

## Entity-specific checks

- Formula, stream key and 15-point loss match the prompt exactly.
- `infrastructureOverdueDays` (infrastructure-service.ts#87–99) uses `(clock.yearIndex − origin)*365 + day − dueDay`, so the due clock advances across a year boundary and a never-inspected asset is overdue from `registeredYearIndex`.
- Passed inspection clears the due-notice stamp so a later lapse re-notifies.

## Findings

- `PU-STATUS-FIELD-PARITY` **Low** — the observation watch omits due day/overdue days for the inspected pump (see [findings-and-fixes.md](findings-and-fixes.md)).

Back to the [pack index](../README.md).
