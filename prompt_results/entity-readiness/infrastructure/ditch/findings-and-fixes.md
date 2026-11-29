# Findings and fixes — `ditch`

All findings **source-verified** against current `src/` (direct reads, 2026-11-28); none runtime-probed. Overall: 0 Critical, 2 High, 5 Medium, 1 Low. Prior packs are **historical/committed-artifact**; two previously-reported gaps are now resolved (see bottom).

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| DIT-01 | High | source-verified | open | Live storm events never damage this asset |
| DIT-02 | High | source-verified | open | Construct work orders cannot restore it through the normal order path; repair tool does not check order binding |
| DIT-03 | Medium | source-verified | open | `protect_flood_assets` rejects ditch ids |
| DIT-04 | Medium | source-verified | open | Observation omits the asset; due/kind-specific notice codes get no enabling tool |
| DIT-05 | Medium | source-verified | open | Due-inspection notice repeats nightly |
| DIT-06 | Medium | source-verified | open | Registration at 80% condition creates a cash/NAV asymmetry |
| DIT-07 | Medium | source-verified | open | Drainage service consequence exists only on tiled fields |
| DIT-08 | Low | source-verified | open | Two divergent infrastructure NAV pricers and an uncalled event-id constant |

## Finding detail

### DIT-01 — Live storm damage never reaches this asset

**Severity High. Class source-verified. Status open.**

`applyStructureWeatherDamage` (`src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, lines 1001-1116) damages assets only when `input.assetIds` is supplied (or a matching `fieldId`); with both absent, lines 1061-1067 return each asset untouched. Its only live caller, `src/farmbench/engine/events.ts#createEventSystem` at line 820, passes `{eventId, severity, clock, seed}` only. `STRUCTURE_DAMAGE_EVENT_IDS` (line 95) has no caller; the live set is the private `STORM_DAMAGE_EVENT_IDS` in `events.ts`. The 40% cap (`MAX_STORM_STRUCTURE_DAMAGE_PCT`, line 104) therefore never reaches a ditch condition or its NAV bucket. Flood damage *does* reach assets via `applyFloodAssetExposure` (`events.ts:847`).

- **Exact fix**: in `events.ts#createEventSystem` line 820 pass `assetIds` (ditch ids for an unscoped event, or field-matching ids) into `applyStructureWeatherDamage`, and import `STRUCTURE_DAMAGE_EVENT_IDS` as the event authority.
- **Positive regression**: a seeded storm lowers ditch `conditionPct` by the 40%-capped damage, stamps `lastStormDamageEventId`, and reduces the infrastructure NAV bucket once.
- **Negative regression**: an unrelated-field asset is unchanged under `fieldId` scoping; a replayed event id cannot double-charge (line 1071).

### DIT-02 — Construct work orders cannot restore this asset through the normal order path

**Severity High. Class source-verified. Status open.**

`applyInfrastructureConstruction` (`infrastructure-assets.ts:813-899`) and `CONSTRUCT_CONDITION_GAIN_PCT = 10` (line 92) exist, and `repair_infrastructure_asset` calls them for a completed `construct` order (`tools/registry/infrastructure.ts:245-296`). But `createOperationWorkOrder` (`tools/registry-work-orders.ts:300-341`) requires a real `structureId` for `construct` and builds `construct_structure` effect data; registering a ditch creates no `state.structures` row. `applyFieldOperationCompletion` (`engine/crop-operations.ts:1216-1225`) dispatches only `applyStructureConstruction` for `construct_structure`, so a ditch is never restored by a normal completed job. Worse, the repair-tool branch checks only that a completed `construct` order exists — not that it is bound to this asset — so +10 condition is obtainable by misapplying an unrelated structure order. Failed jobs grant no free condition (`built.applied === false` → `PRECONDITION_FAILED`).

- **Exact fix**: add a `construct_infrastructure` effect keyed by `assetId` in `createOperationWorkOrder`; dispatch it to `applyInfrastructureConstruction` in `applyFieldOperationCompletion`; validate the order's bound `assetId` equals `assetId` in `repair_infrastructure_asset`.
- **Positive regression**: fail the ditch, complete an asset-bound `construct` order, repair by work order → +10 condition, `failed:false`, one `lastConstructWorkOrderId` stamp, zero second cash charge.
- **Negative regression**: replaying the work-order id yields `NO_CONSTRUCT_REMAINING`; an order bound to another structure yields `PRECONDITION_FAILED` with no condition/cash change.

### DIT-03 — `protect_flood_assets` rejects ditch ids

**Severity Medium. Class source-verified. Status open.**

`protectAssetsFromFlood` (`infrastructure-assets.ts:1320-1385`) stamps infrastructure assets and returns `protectedInfrastructureAssetIds`, but the tool (`tools/registry/infrastructure.ts:735-813`) builds `knownIds` from `state.structures` and machine ids only (lines 745-748) and returns `UNKNOWN_ASSET` (749-756) before the helper is called (802). Tool `data` also omits `protectedInfrastructureAssetIds` (806-810).

- **Exact fix**: extend `knownIds` with `state.extendedSystems?.infrastructure?.assets.map(a => a.id)` and echo `result.protectedInfrastructureAssetIds` in tool data.
- **Positive regression**: during an active flood, `protect_flood_assets {assetId:'ditch-1'}` stamps `floodProtected:true` and the next flood night leaves condition unchanged.
- **Negative regression**: a genuinely unknown id still returns `UNKNOWN_ASSET`; without flood and without `payForSandbags` the call returns `NO_FLOOD`.

### DIT-04 — Observation omits the asset and two notice codes lack an enabling tool

**Severity Medium. Class source-verified. Status open.**

`projectInfrastructureView` (`engine/observe-views.ts:1270-1369`) returns machines, structures, power, binDustRisk and winterisation but no infrastructure-asset array. `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:2214-2316`) maps `INFRASTRUCTURE_FAILED` but not `INFRASTRUCTURE_INSPECTION_DUE` nor kind-specific `INFRASTRUCTURE_FAILED_DITCH` (emitted at `infrastructure-assets.ts:1729-1743`). `buildObservation` uses only `noticeEnablingTool(notice.code)` (`observe-views.ts:2760`) and ignores the `enablingTool` field carried on notices. The status tool remains rich, so this is an observation-surface gap, not hidden state.

- **Exact fix**: add an `assets` projection to `projectInfrastructureView`; add `INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset'` and a `INFRASTRUCTURE_FAILED_*` prefix rule to `NOTICE_TOOL_BY_CODE` (or honour `notice.enablingTool` at line 2760).
- **Positive regression**: a due notice offers inspection, a failed notice offers repair, and observation shows the ditch's condition/due day.
- **Negative regression**: a healthy, on-time ditch publishes no enabling tool.

### DIT-05 — Due-inspection notice repeats nightly

**Severity Medium. Class source-verified. Status open.**

`advanceInfrastructureNight` reflags due-but-uninspected assets every night (`infrastructure-assets.ts:1681-1686`) and `uniqueNoticeId` (1710-1713) gives each emission a fresh day-based id. `InfrastructureAssetState` has no `lastDueNoticeYearIndex` (157-182). An agent sees a daily `INFRASTRUCTURE_INSPECTION_DUE` from day 90 until inspection.

- **Exact fix**: add `lastDueNoticeYearIndex?: number` to `InfrastructureAssetState`, suppress the due-only notice when it equals `clock.yearIndex`, and clear it on inspection/repair.
- **Positive regression**: one due notice per year per asset; failure notices still fire.
- **Negative regression**: an asset inspected on day 90 is never re-notified that year.

### DIT-06 — Registration creates an immediate cash/NAV asymmetry

**Severity Medium. Class source-verified. Status open.**

The tool registers at `conditionPct:80` (`tools/registry/infrastructure.ts:162`) while NAV prices `basis × condition/100` (`engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48`, basis 100,000c from `infrastructureRegistrationCostCents`). Cash falls 100,000c but the NAV sub-bucket rises ~80,000c. This is a source-derived accounting observation, not a runtime profit claim.

- **Exact fix**: register at `conditionPct:100` in `register_infrastructure_asset`, or price opening NAV at the paid basis; document the chosen basis in `lat.md/scoring.md`.
- **Positive regression**: registration posts NAV asset value equal to cash spent.
- **Negative regression**: a duplicate id is rejected with no cash/NAV change.

### DIT-07 — Drainage service consequence exists only on tiled fields

**Severity Medium. Class source-verified. Status open.**

`applyInfrastructureServiceDerates` (`engine/infrastructure-service.ts:226-242`) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` (line 232). A ditch registered on a field with no tile drainage has no persisted service effect; no general `field.infrastructureServiceFactor` seam exists. The 0.45 failure floor (`INFRASTRUCTURE_SERVICE_DERATES`, line 156) is consumed by `engine/tile-drainage.ts:187` only through that drainage seam.

- **Exact fix**: add a general `field.infrastructureServiceFactor` written by `applyInfrastructureServiceDerates` and consumed by field-access/trafficability reads, or require a tiled field at `register_infrastructure_asset`.
- **Positive regression**: a failed ditch on a tiled field derates drainage to 0.45; repair restores 1.
- **Negative regression**: no matching asset leaves every field factor at 1.

### DIT-08 — Two divergent infrastructure NAV pricers / uncalled event-id constant

**Severity Low. Class source-verified. Status open.**

`infrastructureAssetNavCents` (`infrastructure-service.ts:306-312`) zeroes condition on `failed`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` prices condition × basis minus `repairCostCents`. Only the latter is called by `scoring.ts:557`; the former is re-exported with no value caller. `STRUCTURE_DAMAGE_EVENT_IDS` also has no caller.

- **Exact fix**: make `infrastructureAssetNavCents` delegate to `infrastructureAssetNavValueCents`, or delete it and update re-exports; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS`.
- **Positive regression**: both helpers return the same value for healthy, worn and failed assets.
- **Negative regression**: an absent seam contributes zero in both NAV bases.

## Re-verification / now-fixed items

- **RESOLVED (prior F-03)**: `scheduler/index.ts:826-862` now calls `infrastructureFieldGate` and emits `FIELD_BLOCKED_BY_<KIND>` with `failedAssetIds`, `failedKinds`, `scope` and `enablingTool:'repair_infrastructure_asset'`. Re-derived from current source; removed from the open set.
- **RESOLVED (prior F-06 schema leg)**: `tools/input-schema-fallbacks.ts:174` requires only `['assetId','asset_id','kind']` for `register_infrastructure_asset`; ignored economics keys are echoed by the handler (`infrastructure.ts:167-171`) but no longer advertised. The divergent-helper leg remains open as DIT-08.
- **Premise correction (not a fix)**: the live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`, not `tools/registry/field-work.ts`.
- No runtime probe was executed; no claim of dispatcher success is made.
