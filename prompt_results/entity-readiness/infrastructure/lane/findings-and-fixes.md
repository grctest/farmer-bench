# Findings and fixes — `lane`

Re-derived on 2026-12-29 from current `src/` and `lat.md/`; evidence class `source-verified` for every finding below. `runtime-probed`: none.

Prior audit IDs (CULVERT-01…14, DITCH-01…14) were used only as pointers; every claim below was re-checked against today's source.

---

## LANE-01 — Annual overdue clock adds a full year after any inspection (High)

- **Source:** `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` (lines 87–103).
- **Problem:** `overdue = (clock.yearIndex − origin) × 365 + clock.day − dueDay` with `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1`. An inspection records only the *year* it happened, so on the due day of the next year the formula returns `365` (not `0`). Source-derived example: lane inspected on day 160 of year 0, `dueDay = 150`; on day 150 of year 1 `overdue = 365`. The Night failure risk in `advanceInfrastructureNight` is then `min(0.9, ((100−condition)/100)×0.2 + 365×0.002) = 0.73` for a pristine (condition 100) lane. `get_infrastructure_status` also reports `overdueDays ≈ 365` from day 1 of the new year, well before the 150-day deadline.
- **Fix:** compute the next due year from the coverage year, e.g. `const dueYear = asset.lastInspectedYearIndex !== undefined ? asset.lastInspectedYearIndex + 1 : (asset.registeredYearIndex ?? state.clock.yearIndex - 1); return Math.max(0, (state.clock.yearIndex - dueYear) * 365 + state.clock.day - asset.dueDay);` and derive `infrastructureDaysUntilDue` as `-overdue` (see LANE-06).
- **Positive regression:** register lane (due 150), inspect day 160 year 0, advance to day 150 year 1 → `infrastructureOverdueDays === 0` and Night failure risk is `0`.
- **Negative regression:** never inspect across two years → `overdue` grows by 365 per missed year (375 at day 120 year 2 for due 110), preserving the never-inspected behaviour tested in `tests/unit/asset-fixes-infrastructure.test.ts`.

---

## LANE-02 — Infrastructure assets have no condition decay (High)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts` — `conditionPct` is only written by `inspectInfrastructureAsset` (−15 on failure), `advanceInfrastructureNight` (−15 on failure), `applyStructureWeatherDamage`/`applyFloodAssetExposure` (weather), `applyInfrastructureConstruction` (+10), `repairInfrastructureAsset` (→100), and storage-explosion losses. There is no time/use decay in `advanceInfrastructureNight`.
- **Problem:** a newly registered lane starts at `conditionPct: 100` and stays at 100 forever unless a weather event hits it. In year 0, inspection risk is `(100−100)/100×0.3 + 0×0.002 = 0` — the 150-day inspection can never fail. The prompt's "condition decay" stage is absent.
- **Fix:** add a bounded nightly wear step inside `advanceInfrastructureNight` (before the failure roll), idempotent on `(yearIndex, day)`: e.g. `conditionPct = max(0, conditionPct − INFRASTRUCTURE_WEAR_PCT_PER_DAY)` with a published constant and `lastWearYearIndex/Day` stamp; validate the new stamp in `assertInfrastructureState`.
- **Positive regression:** from registration, advance 365 nights → lane condition < 100; failed roll probability > 0.
- **Negative regression:** same-day re-run of the Night pass (same `yearIndex/day`) does not decay twice.

---

## LANE-03 — `construct_infrastructure` completion is inert (High)

- **Source:** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (line ~1651): `if (order.operation === 'construct') { if (effectData?.kind !== 'construct_structure') return state; ... }`. `construct_infrastructure` is created by `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (line ~876) with `{ kind: 'construct_infrastructure', assetId, conditionGain: 10 }`.
- **Problem:** completing a `construct` order on a lane consumes labour/fuel/wear (and is blocked anyway, LANE-04) and mutates nothing; no condition gain, no notice. The gain is only reachable via the extra `repair_infrastructure_asset(assetId, work_order_id)` call, which the completion result never hints at.
- **Fix:** in `applyFieldOperationCompletion`, add `if (effectData?.kind === 'construct_infrastructure') return applyInfrastructureConstruction(state, { assetId: effectData.assetId, workOrderId: order.id, machineId: order.lastMachineId ?? order.machineId, clock: completedClock }).state;`. Keep `lastConstructWorkOrderId` / `constructYearIndex` idempotency so the recovery call cannot double-apply.
- **Positive regression:** complete a bound `construct` order on a lane at condition 80 → condition 90, `INFRASTRUCTURE_CONSTRUCTED` notice, `conditionGainApplied === 10`.
- **Negative regression:** complete the same order id twice → second application gains 0 (`NO_CONSTRUCT_REMAINING` / `applied:false`).

---

## LANE-04 — Construct work order is paused by the failed lane it is meant to repair (Medium)

- **Source:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` assigns `fieldId = asset.fieldId` for `assetId`; `src/farmbench/engine/scheduler/index.ts` lines 987, 1265, 1835, 1913 pause/skip any order on a field where `infrastructureBlocksField(state, order.fieldId)` is true.
- **Problem:** the only alternative to the paid `repair_infrastructure_asset` is a `construct` work order, but that order inherits the failed lane's field and is paused by the same lane → deadlock. The only live recovery is the direct cash repair.
- **Fix:** in the scheduler gate, exempt a `construct` order whose `effectData.kind === 'construct_infrastructure'` and `effectData.assetId` is the blocking asset (or add a `bypassInfrastructureBlock` flag set only for the bound asset).
- **Positive regression:** failed lane `lane-1` on field `north`; create construct order with `assetId: 'lane-1'`; order progresses to completion in the scheduler instead of pausing with `FIELD_BLOCKED_BY_LANE`.
- **Negative regression:** the same order on another field still pauses when a different failed lane blocks that field.

---

## LANE-05 — `field.infrastructureServiceFactor` is persisted but has no live reader (Medium)

- **Source:** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (lines 262–290) writes `field.infrastructureServiceFactor`; repository-wide search finds no consumer (only its own equality check and the write).
- **Problem:** the only live service reads of a lane are `drainageAssetServiceFactor` → `field.drainage.assetServiceFactor` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`. A lane on a field with no tile system therefore has **no** service consequence (only the work-order block). The "general field derate" advertised in the post-remediation notes is dead state.
- **Fix:** consume `field.infrastructureServiceFactor` in a live field settlement read (e.g. trafficability / work-window / drainage-adjacent yield term), or remove the field from `FieldState`.
- **Positive regression:** fail a field-scoped lane on an un-tiled field → `field.infrastructureServiceFactor === 0.75` and a live read (work-window coefficient or trafficability) reflects it.
- **Negative regression:** a field with no lane keeps factor 1 and identical behaviour.

---

## LANE-06 — `get_infrastructure_status.daysUntilDue` is not year-aware (Medium)

- **Source:** `src/farmbench/tools/registry/infrastructure.ts` line ~460: `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`.
- **Problem:** it contradicts the year-aware `infrastructureOverdueDays` in the same row and the asset-watch row, which uses `infrastructureDaysUntilDue`. After New Year it reports `dueDay − day` (e.g. 150 on day 1) instead of the time to the next due date, and it clamps to 0 after the due day even when the next deadline is next year.
- **Fix:** use `infrastructureDaysUntilDue(state, asset)` and fix that helper's year arithmetic together with LANE-01.
- **Positive regression:** lane inspected day 160 year 0 → day 1 year 1 reports `daysUntilDue === 149` and `overdueDays === 0`.
- **Negative regression:** day 151 year 1 reports `daysUntilDue === -1` (or 0 under a clamped contract) and `overdueDays === 1`.

---

## LANE-07 — Re-inspecting a failed lane returns `OK` / `failed:false` while state stays failed (Medium)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (lines 1075–1141); `src/farmbench/tools/registry/infrastructure.ts` (`inspect_infrastructure_asset`, lines 273–318).
- **Problem:** `const failed = draw < risk; const newlyFailed = failed && existing.failed !== true;` — for an already-failed asset the returned `failed` is the new roll (usually `false`), so the tool returns `code: 'OK'`, `data.failed: false` while the persisted `asset.failed` stays `true` and still blocks work. The agent reads success on a still-broken lane.
- **Fix:** return the persisted state flag: `return { state, code: asset.failed === true ? 'INSPECTION_DEFECT' : 'OK', data: { asset, failed: asset.failed === true } }`.
- **Positive regression:** inspect an already-failed lane → `data.failed === true` and `data.asset.failed === true`.
- **Negative regression:** a healthy lane that passes the draw returns `OK`/`failed:false` unchanged.

---

## LANE-08 — `STRUCTURE_STORM_DAMAGE` notice write-down excludes infrastructure asset loss (Medium)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (lines 1495–1640): `writeDownCents` accumulates only structure resale deltas; `damagedAssetIds` is counted in the message count but its NAV delta is not added.
- **Problem:** a storm that damages a lane reports `0c write-down` in the notice while the lane's NAV (and condition) do move, so the alert under-reports the loss.
- **Fix:** compute the before/after `infrastructureAssetNavValueCents` delta for `damagedAssetIds` and add it to `writeDownCents`.
- **Positive regression:** hail on a lane with condition 100 → notice message reports the 40%-cap write-down cents, not 0.
- **Negative regression:** an event with no targets still returns `writeDownCents: 0` and no notice.

---

## LANE-09 — Construct repair keeps the same-year failure-notice suppression stamp (Low)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` (line ~1289) spreads `...rest` (only failed fields removed) and does not call `withoutNoticeStamps`; contrast `repairInfrastructureAsset` which does.
- **Problem:** if a construct repair lifts a failed lane above the threshold, `lastFailureNoticeYearIndex` remains for the year, so a later failure in the same year emits no failure notice.
- **Fix:** use `withoutNoticeStamps(existing)` in `applyInfrastructureConstruction` when the asset transitions out of failed.
- **Positive regression:** construct-restore a failed lane, fail it again in the same year → `INFRASTRUCTURE_FAILED` is emitted.
- **Negative regression:** a repeated no-op construction does not clear the stamp.

---

## LANE-10 — `dispose_infrastructure_asset` leaves stale field service derates (Low)

- **Source:** `src/farmbench/tools/registry/infrastructure.ts` lines 1249–1305 removes the asset without calling `applyInfrastructureServiceDerates`.
- **Problem:** after disposing a failed lane, `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor` retain the derated values until some other inventory mutation runs; `get_drainage_status` and tile drainage still read the stale factor.
- **Fix:** wrap the returned state in `applyInfrastructureServiceDerates`.
- **Positive regression:** dispose a failed lane → `field.drainage.assetServiceFactor === 1` in the same call.
- **Negative regression:** disposing a healthy lane leaves factors at 1.

---

## LANE-11 — Status `enablingTool` is null for a worn non-failed lane (Low)

- **Source:** `src/farmbench/tools/registry/infrastructure.ts` line ~460: `enablingTool: asset.failed ? 'repair_infrastructure_asset' : infrastructureOverdueDays > 0 ? 'inspect_infrastructure_asset' : null`. Also `serviceFactor` (`infrastructureKindFactor`, 0.75 floor on failure) vs `serviceAvailable` (`infrastructureServiceFactor > 0`, false on failure) use different bases.
- **Problem:** a lane at condition 60 (not failed, not overdue) returns `enablingTool: null` though `repair_infrastructure_asset` is the next tool; the two service fields can read as contradictory.
- **Fix:** point `enablingTool` at `repair_infrastructure_asset` when `conditionPct < 100`, and document/align the service fields.
- **Positive regression:** condition-60 lane returns `enablingTool: 'repair_infrastructure_asset'`.
- **Negative regression:** healthy, not-overdue lane returns `null` or the status tool.

---

## LANE-12 — Inspection RNG draw is not year-scoped (Low)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` line ~1096: `uniform(seed, 'machinery', state.clock.day, \`infrastructure:${assetId}\`, 0)` — no `yearIndex`.
- **Problem:** the same calendar day in a later year repeats the same draw; a lane that passed inspection on day 150 in year 0 sees the identical draw in year 1 (so repeated risk values produce correlated, not independent, outcomes).
- **Fix:** include `state.clock.yearIndex` in the label (e.g. `infrastructure:${state.clock.yearIndex}:${assetId}`).
- **Positive regression:** the draws for day 150 of year 0 and year 1 differ for the same seed/asset.
- **Negative regression:** a replay of the same `(seed, yearIndex, day, assetId)` is byte-identical.

---

## LANE-13 — `register_infrastructure_asset` provider schema is the giant generated migration vocabulary (Low)

- **Source:** `src/farmbench/tools/registry/infrastructure.ts` lines 144–271 — no declared `inputSchema`; `exportToolSchemas()` therefore emits ~300 unrelated property names (verified by calling `exportToolSchemas()` in a one-off read-only Bun script) and advertises `conditionPct`, `dueDay`, `repairCostCents` even though the handler ignores them.
- **Problem:** agent-facing schema noise and a tempting set of ignored, money-relevant knobs.
- **Fix:** declare a hand-written `inputSchema` (`assetId`, `kind` enum over `INFRASTRUCTURE_ASSET_KINDS`, `fieldId`) and keep the ignored-arg echo.
- **Positive regression:** exported `inputSchema.properties` for the tool is exactly the three handler keys.
- **Negative regression:** `conditionPct` sent by a caller is echoed in `ignoredArgs` and does not change the stored asset.

---

## LANE-14 — Observation `infrastructure.assets` rows omit fields the status tool exposes (Low)

- **Source:** `src/farmbench/engine/observe-views.ts` `projectInfrastructureView` (~line 4100): asset rows carry `id/kind/conditionPct/dueDay/daysUntilDue/failed/floodProtected*` but not `overdueDays`, `lastInspected*`, `serviceFactor` or `enablingTool`. (`assetWatch` carries `overdueDays`.)
- **Problem:** the plan's "observation discloses due days, overdue days" is only partially true in the primary observation block.
- **Fix:** align the observation rows with the `get_infrastructure_status` row, or explicitly document that `assetWatch` is the full view.
- **Positive regression:** an overdue lane exposes `overdueDays` in both `infrastructure.assets` and `infrastructure.assetWatch`.
- **Negative regression:** a healthy lane shows `overdueDays: 0` without a failure flag.

---

## LANE-15 — Asset-watch `affects` for `lane` omits `drainage` (Low)

- **Source:** `src/farmbench/engine/observe-views.ts` `ASSET_WATCH_AFFECTS_BY_KIND` (~line 3537): `lane: ['field_access']`, while `ditch: ['field_access', 'drainage']`.
- **Problem:** a failed lane also feeds `drainageAssetServiceFactor` (25% floor) when the field has tile installed.
- **Fix:** `lane: ['field_access', 'drainage']`.
- **Positive regression:** failed lane watch row lists both affects.
- **Negative regression:** healthy lane keeps the baseline list.

---

## LANE-16 — Healthy lane provides no positive service; registration is a pure liability (Medium, economic)

- **Source:** `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` only blocks on failure; there is no positive read of a present/healthy lane. `infrastructureRegistrationCostCents('lane') = 100_000` (line ~79) and `repairCostCents = round(100_000 × 0.15) = 15_000`.
- **Problem:** registration is a 100,000c cost that buys no measurable output; the only "service" is avoiding a block you created by registering. Its one positive lever — the 0.75 drainage floor when failed — is a *penalty* to tile drainage, not a benefit.
- **Fix (design):** either give a healthy lane a live positive read (e.g. it removes a baseline "no lane" trafficability/work-window penalty instead of being a pure liability), or remove lane from the registration catalog and treat access as a non-asset baseline. Not a schema patch.
- **Positive regression (post-design):** a field with a healthy lane can dispatch a work order that a lane-less field cannot.
- **Negative regression:** a field with no lane keeps today's behaviour (no block, no cost).

---

## Notes

- No source, test, catalog, config or `lat.md/` file was modified by this audit.
- No fixed-seed dispatcher run exists for the `lane` entity; economic conclusions above are source-derived, not runtime-probed.

---

## Implementation status (2026-12-29 re-implementation pass)

Every finding is now implemented and verified by targeted unit tests in
`tests/unit/lane-entity-readiness.test.ts` (20 tests) plus the shared
`tests/unit/engine/enh-asset-watch-list.test.ts`.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| LANE-01 | High | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueOrigin`, `#infrastructureOverdueDays` | `LANE-01` tests: inspected lane is 0 overdue on next-year due day, 1 on day+1; never-inspected grows 365/year. |
| LANE-02 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` (`INFRASTRUCTURE_MONTHLY_WEAR_PCT` monthly wear plus `lastWearYearIndex/lastWearDay` idempotency stamp), `#assertInfrastructureState` wear-date bounds | `LANE-02` tests: 12 monthly Night passes lower condition; same-day re-run is idempotent. |
| LANE-03 | High | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` → `applyInfrastructureConstruction` | `LANE-03` test: complete construct order at 80 → 90, `INFRASTRUCTURE_CONSTRUCTED`, re-apply is a no-op. |
| LANE-04 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#orderBlockedByInfrastructure` (exempts the bound construct target; a different failed asset still pauses) | `LANE-04` tests: own failed lane does not pause construct; a second failed lane on the same field does; till still pauses. |
| LANE-05 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `#applyInfrastructureServiceDerates`; reader `src/farmbench/engine/agronomy.ts` physical-quality fold | `LANE-05` test: healthy lane 1.05, failed lane 0.75 persisted on the field. |
| LANE-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` `get_infrastructure_status` (`daysUntilDue: infrastructureDaysUntilDue(...)`) | `LANE-06` test: day 1 year 1 after day-160-year-0 inspection → 149/0; day 151 → -1/1. |
| LANE-07 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (`failed: asset.failed === true`, `newlyFailed`) | `LANE-07` test: re-inspection of failed lane reports failed:true and keeps condition. |
| LANE-08 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`assetWriteDownCents`) | `LANE-08` test: hail on lane reports non-zero infrastructure asset write-down in the notice. |
| LANE-09 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` (`withoutNoticeStamps`) | `LANE-09` test: construct repair clears `lastFailureNoticeYearIndex`. |
| LANE-10 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` `dispose_infrastructure_asset` wraps `applyInfrastructureServiceDerates` | `LANE-10` test: dispose restores field factor to 1 in the same call. |
| LANE-11 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` and `src/farmbench/engine/observe-views.ts` (`enablingTool` points at `repair_infrastructure_asset` when `conditionPct < 100`) | `LANE-11` test: worn lane advice is `repair_infrastructure_asset` in status and observation; healthy lane is null. |
| LANE-12 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` draw label `infrastructure:${yearIndex}:${assetId}` | `LANE-12` test: year-scoped draws differ for same day. |
| LANE-13 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` `register_infrastructure_asset` `inputSchema` (closed `assetId`/`kind` enum/`fieldId`) | `LANE-13` tests: exported schema has no `conditionPct`/`dueDay`/`repairCostCents`; validation refuses `conditionPct` as unsupported. |
| LANE-14 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` `projectInfrastructureView` asset rows (`overdueDays`, `lastInspected*`, `serviceFactor`, `enablingTool`) | `LANE-14` test: overdue lane observation row carries `overdueDays`, `serviceFactor`, `lastInspectedYearIndex`. |
| LANE-15 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` `ASSET_WATCH_AFFECTS_BY_KIND.lane = ['field_access', 'drainage']`; stale assertion updated in `tests/unit/engine/enh-asset-watch-list.test.ts` | `LANE-15` test: failed lane watch lists both affects. |
| LANE-16 | Medium (economic) | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#FIELD_INFRASTRUCTURE_SERVICE_UPLIFT` (positive healthy-drainage uplift persisted on the field, read by agronomy) | `LANE-16` test: healthy lane raises field service factor above the no-asset baseline. |

### Intentional behaviour changes

- `register_infrastructure_asset` now advertises a hand-written closed schema, so the previously-ignored `conditionPct`/`dueDay`/`repairCostCents` args are refused by schema validation instead of silently echoed in `ignoredArgs`.
- A healthy drainage-scoped lane raises `field.infrastructureServiceFactor` to 1.05 (positive service uplift) instead of the no-asset baseline of 1.0.
- The lane asset-watch row now reports `affects: ['field_access', 'drainage']`.
- Monthly condition wear writes `lastWearYearIndex`/`lastWearDay` on the asset (canonical-state hash changes for runs that pass a 30-day Night boundary).
