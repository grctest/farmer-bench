# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`.

Method: fixed-seed runtime probes (`probes/probe-wet-traffic-compaction.seed1.ts`, seed `1`) through the public dispatcher + static source verification. Severity is from the audit's perspective: how much the finding blocks an AI agent from exercising or observing the wet-traffic compaction lens.

## High

### F1 — Till compaction debit is zero in the live scheduler path

**Finding.** `completeWorkOrder` releases the machine binding (`machineId: null`, records `lastMachineId`) before the scheduler calls `applyFieldOperationCompletion`. The till branch calls `machinePhysicsForOrder`, which resolves the machine from `order.machineId` only; it never falls back to `lastMachineId` or to a catalog implement weight. On a real till pass `machinePhysicsForOrder` returns `{}` → `compactionUplift({})` = 0 → the pass writes `deepCompaction: 0` and `rootingDepthCm: 60` but omits `compaction`.

**Evidence.** `runtime-probed`: seed-1 wet till (8,000 kg / 180 kPa, `trafficOverride`) completed with `compactionAfter: null`, while `applyFieldOperationCompletion` on the same still-bound order produced `0.0491`. `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` → `withReleasedBindings`; `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`; `src/farmbench/engine/scheduler/index.ts` (till completion around line 2635).

**Fix.**
- `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`: resolve the machine via `order.lastMachineId ?? order.machineId`, and when no `configure` stamp exists fall back to `catalogImplementWeightKg(attachmentEquipmentId)` (as `applyPlantCompletion` already does).
- Add a dispatcher-level regression test that creates, activates and completes a till order through `invokeTool` and asserts `field.compaction > 0`.

### F2 — Zoned planting never writes compaction (all default fields are zoned)

**Finding.** `plant` is a zone D/E op (`ZONE_DE_OPS`). On a zoned field the scheduler skips the whole-field `applyCropWorkOrderCompletion`/`applyPlantCompletion` path and settles per zone through `applyZoneDECommit` → `plantZone`, which has no compaction write. Every opening field ships with two zones (`SPATIAL_DEFAULTS`), so a planting pass never persists compaction on the shipped surface. The only planting compaction code is `applyPlantCompletion` in `crop-completion.ts`, which requires `order.acres === field.acres` (whole-field).

**Evidence.** `runtime-probed`: zoned default planting → `compactionAfter: null`; unzoned control → `0.0187`. `source-verified`: `src/farmbench/engine/scheduler/index.ts` (`deGated && deZoned` branch), `src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.

**Fix.** Apply the pass compaction once at field level for zoned plant completion: in `applyZoneDECommit` (final zone / all zones covered) or in the scheduler's `deGated && deZoned` branch, call `compactionAfterPass` with the resolved machine physics (`configure_machine` stamped weight / catalog fallback) and write `field.compaction` (and `deepCompaction`/`rootingDepthCm` if the zone path is to match the legacy path).

### F3 — Refusing a wet till returns an unregistered result code (`HARNESS_ERROR`)

**Finding.** `start_work_order` returns `workWindowGateForOrder(...).code` directly. When the field is not trafficable the code is `TRAFFICABILITY`, which is not in `CANONICAL_TOOL_ERROR_CODES`. The dispatcher classifies it as `HARNESS_ERROR` and records it in `session.harnessErrors` — a programmer-fault class that feeds attempt-level scoring. An agent that obeys the trafficability gate (the correct behaviour) gets a harness fault instead of a clean refusal.

**Evidence.** `runtime-probed`: `start_work_order {operation:'till'}` on a saturated field → `HARNESS_ERROR`, message "tool start_work_order returned unregistered result code TRAFFICABILITY". `source-verified`: `src/farmbench/tools/registry-work-orders.ts` (raw `windowGate.code`), `src/farmbench/runner/dispatcher.ts` (`isKnownToolCode` → `pushHarnessError`), `src/farmbench/tools/work-window-gates.ts#workWindowBlock` (the correct `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` wrapper used by harvest/spray).

**Fix.** In `src/farmbench/tools/registry-work-orders.ts`, return `{ code: 'PRECONDITION_FAILED', data: { fieldId, operation, code: WORK_WINDOW_CLOSED, reason: windowGate.code, enablingTool, day, restartDelayHours } }` (mirror `workWindowBlock`), or register `TRAFFICABILITY` in `src/farmbench/tools/tool-codes.ts`.

### F4 — The wet-uplift branch is unreachable on any valid persisted soil state

**Finding.** `compactionUplift` and `compactionAfterPass` switch to the wet branch only at `WFPS > 0.85`. `assertSoilState` bounds `waterMm <= fieldCapacityMm`, and `dynamicWaterFilledPoreSpace` divides by `saturation × 1000`; the maximum reachable WFPS is 0.462–0.578 across the six textures (field-capacity ratios from `soil.ts`). So the `+0.15` wet base, the wet `0.12` weight term and the wet `0.08` pressure term are all unreachable. `soilGradingQualityFactor`'s `wetUplift` (which feeds the same function) is likewise always 0. Trafficability also refuses the field at 85% plant-available water (loam WFPS 0.455), far below 0.85.

**Evidence.** `runtime-probed`: `purePhysics.maxWfpsByTexture` and `trafficabilityLoam`; `source-verified`: `src/farmbench/engine/soil.ts#assertSoilState`, `#fieldWaterFilledPoreSpace`, `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace`, `src/farmbench/engine/soil-grading.ts#compactionUplift`, `#soilGradingQualityFactor`, `src/farmbench/engine/crop-operations.ts#compactionAfterPass`.

**Fix.** Re-base the wetness input on field-capacity-relative water (e.g. `plantAvailableWaterFraction(soil)` where 1.0 = field capacity, or `waterMm / fieldCapacityMm`), or lower the wet threshold to the real wet range (e.g. WFPS ≥ 0.45 = field capacity, with a continuous ramp). Update both `compactionUplift` and the `soilGradingQualityFactor` `wetUplift` caller together; calibrate against `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` so the wet penalty begins before the gate refuses the pass (or in the forced-override band).

### F5 — Deep-rip work order cannot be created through the public tool schema

**Finding.** `planDeepTillEffect` reads `deepDepthCm/deep_depth_cm`, `deepDepthMm/deep_depth_mm`, `deepDepthIn/deep_depth_in`, `shankSpacingCm/shank_spacing_cm`, `spacingCm/spacing_cm`. Those keys are absent from `start_work_order`'s closed `inputSchema` (`schemaWithExtraArgs('start_work_order', 'scheduler', {...})` in `registry/scheduler.ts` adds only `requiredAttachmentId`, `attachmentKind`, `depthCm`, `passes`). Every dispatcher call containing them is rejected with `VALIDATION_ERROR` ("must NOT have additional properties"). The deep-rip relief of `deepCompaction` and the `rootingDepthCm` extension are therefore unreachable for an agent.

**Evidence.** `runtime-probed`: public create → `VALIDATION_ERROR` (two additional properties); handler control → `OK`, `effectKind: 'deep_till'`, completion changes `deepCompaction` 0.6 → 0.27 and `rootingDepthCm` 60 → 120. `source-verified`: `src/farmbench/tools/registry-work-orders.ts#planDeepTillEffect`, `src/farmbench/tools/registry/scheduler.ts:353`.

**Fix.** Add the deep-rip keys (with bounds from `MACHINE_PHYSICS_BOUNDS`) to the `start_work_order` `inputSchema` in `src/farmbench/tools/registry/scheduler.ts`; or add them to `TOOL_ARG_KEYS_BY_NAME` / the fallback table so the provider schema accepts them.

## Medium

### F6 — `get_soil_report` is the compaction enabling tool but rejects `fieldId` and returns no compaction

**Finding.** `compactionProjection.enablingTool` and `DEEP_COMPACTION_ENABLING_TOOL` are both `get_soil_report`; the alerts say "review with get_soil_report". But:
- `get_soil_report({fieldId})` → `VALIDATION_ERROR` ("additional properties") because the read-tool schema narrows arguments from the description, which does not name a field id;
- `get_soil_report({})` → `OK` with soil-test/lime fields only — no `compaction`, `deepCompaction`, `rootingDepthCm` or `compactionProjection`;
- `get_soil_status` (alias) accepts `fieldId` but returns the same soil-test-only payload.

**Evidence.** `runtime-probed`: `orientation.soilReportCode = VALIDATION_ERROR`, `soilReportHasCompaction = false`, `soilStatusHasCompaction = false`. `source-verified`: `src/farmbench/tools/registry/observe.ts#get_soil_report`, `src/farmbench/engine/soil-grading.ts#COMPACTION_PROJECTION_ID`, `#DEEP_COMPACTION_ENABLING_TOOL`.

**Fix.** Add the field id to the `get_soil_report` description (so the read schema admits `fieldId`), and include `compaction`, `compactionProjection`, `deepCompaction` and `rootingDepthCm` in its per-field payload; or change the enabling tool to `get_field_status` / `get_observation`.

### F7 — `manage_work_windows` read ignores trafficability for the spray window

**Finding.** `manage_work_windows action=read` calls `assessWorkWindow(state, field?.trafficable ?? true)` with no options. `assessWorkWindow` reads the positional `trafficable` only for `harvest` and `outdoor`, while the `spray` verdict reads `options.sprayTrafficable` (default `true`). The read therefore reports `spray: open` on a saturated field while `spray_field` (via `workWindowBlock`, which passes `sprayTrafficable: trafficable`) blocks the action.

**Evidence.** `runtime-probed`: saturated-field read `spray` = `{status: 'marginal', reasons: ['smoke:42'], code: 'OK'}` while `harvest`/`outdoor` are `closed`/`TRAFFICABILITY`. `source-verified`: `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `src/farmbench/tools/registry/work-windows.ts`, `src/farmbench/tools/work-window-gates.ts#workWindowBlock`.

**Fix.** In `src/farmbench/tools/registry/work-windows.ts`, call `assessWorkWindow(state, field?.trafficable ?? true, { sprayTrafficable: field?.trafficable ?? true })`.

### F8 — Per-tick tillage-policy relief is inverted and over-scaled

**Finding.** `tillagePolicySettlement` multiplies `field.compaction` by `1 - 0.02 × (1 - policy.compactionFactor)` every tick (4 ticks/day), only when `field.tillageSystem` is defined. `no_till` has `compactionFactor = 0.7` → 0.994 per tick → `0.994^1460 ≈ 0.00015` per year (erases compaction in months). `conventional` (1.0) gets no per-tick relief, and the default `undefined` (legacy conventional) gets none. `compactionFactor` is the per-pass survivor multiplier, not a relief rate, so using it as a relief rate inverts the intent (no-till heals fastest).

**Evidence.** `runtime-probed`: `relief.tillagePolicy` → `0.5` (undefined), `0.5` (conventional), `0.497` (no_till after one tick). `source-verified`: `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `#TILLAGE_COMPACTION_RELIEF_PER_TICK`, `src/farmbench/engine/agronomy-field-weather.ts:162`.

**Fix.** Decouple relief from `compactionFactor`: introduce a documented `COMPACTION_RELIEF_PER_DAY` (applied once per Night, not per quarter-day), or drive relief from cover fraction/earthworm/OM rather than the tillage multiplier.

### F9 — `deepCompactionCarryover` has no writer (disclosure only)

**Finding.** The 0.9/year carry is only computed by `deepCompactionCarryoverAlerts`. No year-rollover or settlement path writes the carried value back to `field.deepCompaction`, so the persisted subsoil value never decays across seasons. Within the 365-day audit horizon this is not observable, but in multi-year seasons the alert would over-report.

**Evidence.** `source-verified`: grep shows only `observe-alerts.ts` and `soil-grading.ts` reference `deepCompactionCarryover`; no state writer. `runtime-probed`: pure `deepCarry` gives 0.6 → 0.54 over one boundary.

**Fix.** Apply the carry at the crop-year transition (the same place field history rolls over) or mark the alert `advisoryOnly: true` with an explicit disclosure.

### F10 — Cell infiltration modifier never reaches the scalar water/trafficability truth

**Finding.** `waterCellTick` applies `infiltration *= 1 - 0.5 * compaction01` to the grid raster, but `applyGridTickToState` never writes the raster water back into `field.soil.waterMm`. Trafficability, scalar water stress, irrigation advice and the scalar grading factor all read the scalar field soil, so the infiltration penalty's only route to yield is the grid quality channel (`waterQuality` → `qDay` → `gridQualityFactorFor`), which is typically neutral on a normal-rain year.

**Evidence.** `runtime-probed`: `consequence.infiltration`: 20 mm → 11 mm infiltration at `compaction01 = 0.9`; `source-verified`: `src/farmbench/engine/spatial/kernels.ts#waterCellTick`, `src/farmbench/engine/spatial/grid-tick.ts` (no `fields:` write, `#gridQualityFactorFor`), `src/farmbench/engine/crop-completion-harvest.ts` (`gridFactor` multiplies stand quality/yield).

**Fix.** Either feed the grid-mean moisture back into `field.soil.waterMm` at Night (single moisture authority), or mirror the compaction infiltration penalty into the scalar `updateSoilWithFlux` path so trafficability and water stress respond to compaction.

### F11 — No paired compaction counterfactual lens

**Finding.** The prompt's own current-implementation note records this caveat and it is still true. `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts`) has `compaction_stone` (a static careful/control state swap) and `COUNTERFACTUAL_SPECS` has `mud-trafficability-machine-wear-farmer` (compaction + machine wear) and `heavy-rain-crusting-farmer` (compaction + soil N), but no `wet-traffic-compaction-farmer` spec. There is no paired careful-vs-neglect evidence for this lens.

**Evidence.** `source-verified`: `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`ENVIRONMENTAL_LENSES`, `COUNTERFACTUAL_SPECS`).

**Fix.** Add a `fieldLens('wet-traffic-compaction-farmer', 'field.compaction', { compaction: 0, ...FERTILE }, { compaction: 0.9, ...DEPLETED }, ['firm', 'smeared'])` (or a dedicated entry with the wet/forced pass inputs) to `COUNTERFACTUAL_SPECS`, matching the existing lens naming scheme.

## Low

### F12 — A shallow till seeds `deepCompaction` from surface compaction

**Finding.** `deepCompaction = clamp((field.deepCompaction ?? field.compaction ?? 0) * (1 - 0.55 * deepRelief) + uplift * 0.15)`. On a field with surface compaction and no subsoil record (the normal default), any shallow till copies the surface value into `deepCompaction`, which then applies the `1 - 0.08 × deepCompaction` rooting penalty.

**Fix.** Only read from the previous `field.deepCompaction` (default 0) and only change it on a validated `deep_till`; keep the shallow pass from writing the subsoil layer.

### F13 — Freeze-thaw/biology relief is skipped at field capacity

**Finding.** The agronomy Night pass applies `× 0.999` only when `liveWfps < 0.5` (`DENITRIFICATION_ONSET_WFPS`). A loam at field capacity is exactly WFPS 0.5 and anything wetter (e.g. clay_loam at field capacity 0.578) gets no relief; only drier fields self-heal by 0.1%/night.

**Fix.** Gate the relief on a moisture band expressed relative to field capacity (e.g. below 0.85 PAW) or on a freeze/thaw event rather than `WFPS < 0.5`.

### F14 — `get_field_status` omits the compaction projection/deep state

**Finding.** `get_field_status` exposes `compaction` (number), `waterFilledPoreSpace`, `soilWaterMm`, `soilTempC`, `trafficable`, `trafficabilityReason`, but not `compactionProjection`, `deepCompaction` or `rootingDepthCm` (those appear only in `get_observation` once a compaction record exists). An agent orienting on the narrower status read cannot see its yield drag or subsoil state.

**Fix.** Project `compactionProjection`, `deepCompaction` and `rootingDepthCm` in the `get_field_status` row (same helper as `projectFieldBlocks`).

### F15 — Work-window seam is absent before the first tick

**Finding.** `createRun` leaves `extendedSystems.workWindow` undefined; `createClimateSystem` enables it on the first tick. Before that, `assessWorkWindow` treats smoke/lightning as neutral (all open) rather than computing from `workWindowForDay`.

**Fix.** Seed the seam in `buildStartingState`/`createRun` (as the climate system does) so a day-1 read is accurate.

### F16 — `no_till` forbids deep ripping

**Finding.** `TILLAGE_FORBIDDEN_OPERATIONS.no_till` contains `till`; deep ripping is built as a `till` work order, so a no-till field cannot be deep-ripped (`TILLAGE_SYSTEM_CONFLICT`, `NO_TILL_FORBIDS_TILL`).

**Fix.** Treat a `deep_till` effect as a distinct operation for the tillage-conflict check (`tillageConflictReason` / `start_work_order` call) so no-till forbids surface tillage but allows a subsoiler pass.

---

## Implementation status (2026-12-30)

All sixteen findings were re-verified against the current `src/` tree and
implemented at the root cause. Verification used focused dispatcher scripts
(seed `1`) plus the targeted compaction unit test; no golden/reference hashes
were regenerated.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#catalogImplementWeightKg` (shared); `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` (resolves `machineId ?? lastMachineId`, attachment + catalog weight floor); `crop-completion.ts` reuses the shared helper | Dispatcher wet till (8,000 kg / 180 kPa, `trafficOverride`): order `complete`, `field.compaction = 0.2814` (was `null`) |
| F2 | High | Implemented and verified | `src/farmbench/engine/crop-completion.ts#applyZonedPlantCompaction`; `src/farmbench/engine/scheduler/index.ts` (called once on zoned plant completion, both zone-order and fan-out); zoned till final zone in `scheduler/zone-commit.ts#applyProportionalFieldEffect` | Dispatcher `plant_field` on shipped zoned F-001 (day 50, 16 °C, saturated, forced): order completes, both zones planted, `field.compaction = 0.3264` (was `null`) |
| F3 | High | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (createOperationWorkOrder + fertilize path return `PRECONDITION_FAILED` with `{ code: WORK_WINDOW_CLOSED, reason: windowGate.code }`) | Dispatcher wet till without override: `PRECONDITION_FAILED`, `code: WORK_WINDOW_CLOSED`, `reason: TRAFFICABILITY` (no `HARNESS_ERROR`) |
| F4 | High | Implemented and verified | `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (PAW fraction drives the wet branch); `soilGradingQualityFactor` call sites already pass `plantAvailableWaterFraction` | Pure physics at loam field capacity (water 200, 8,000 kg / 180 kPa): `{ wetBase: 0.15, uplift: 0.1764 }` (wet branch now reachable) |
| F5 | High | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `start_work_order` `inputSchema` (deep depth/spacing keys with `MACHINE_PHYSICS_BOUNDS`); `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` | Dispatcher `start_work_order {operation:'till', deepDepthCm:45, shankSpacingCm:30}` → `OK`, `effectData.kind: 'deep_till'` |
| F6 | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_soil_report` payload publishes `compaction`, `compactionProjection`, `deepCompaction`, `rootingDepthCm` | `get_soil_report({fieldId:'F-001'})` after state set: `compaction 0.42`, projection present, `deepCompaction 0.5`, `rootingDepthCm 90` |
| F7 | Medium | Implemented and verified | `src/farmbench/tools/registry/work-windows.ts` passes `sprayTrafficable`; engine default already fell back to the positional `trafficable` | `manage_work_windows action=read` on saturated F-001: `spray.code = TRAFFICABILITY`, `harvest.code = TRAFFICABILITY` |
| F8 | Medium | Implemented and verified | `src/farmbench/engine/tillage-policy.ts` (`TILLAGE_COMPACTION_RELIEF_PER_DAY`, residue-cover daily relief, no `compactionFactor`) | One-tick settlement at compaction 0.5: conventional `0.49995`, no-till `0.49991` (was `0.497` no-till / `0.5` conventional) |
| F9 | Medium | Implemented and verified | `src/farmbench/engine/agronomy.ts` writes `deepCompactionCarryover(...).carried` at the day-365 night boundary (`DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`) | Full-year pure carry: `0.6 → 0.54` (`yearsElapsed: 1`, `daysElapsed: 365`); persisted writer uses the same boundary |
| F10 | Medium | Implemented and verified | `src/farmbench/engine/soil.ts#UpdateSoilWithFlux` `infiltrationFactor`; `src/farmbench/engine/agronomy-field-weather.ts` passes `1 - 0.5 * compaction01` | Direct flux: 20 mm event with `infiltrationFactor: 0.55` reduces infiltration from 20 mm to 18.91 mm and end water from 160 to 158.91 mm |
| F11 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` (`wet-traffic-compaction-farmer` field lens) | `COUNTERFACTUAL_LENSES.some(id === 'wet-traffic-compaction-farmer') === true` |
| F12 | Low | Implemented and verified | `src/farmbench/engine/crop-operations.ts` till branch reads `field.deepCompaction ?? 0`; shallow pass leaves subsoil/rooting untouched | Shallow till on surface compaction 0.4: `deepCompaction: null` (was seeded from surface) |
| F13 | Low | Implemented and verified | `src/farmbench/engine/agronomy.ts` night relief gated on PAW band (`PAW ≤ 1`) instead of `WFPS < 0.5` | Source-verified: field capacity no longer skips the nightly `× 0.999` relief |
| F14 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_field_status` row publishes `compactionProjection`, `deepCompaction`, `rootingDepthCm` | `get_field_status({fieldId})` after state set: projection present, `deepCompaction 0.5`, `rootingDepthCm 90` |
| F15 | Low | Implemented and verified | `src/farmbench/engine/facade.ts` calls `enableWorkWindows(state, options.seed)` at run creation | `createRun({seed:'1'})` opening `extendedSystems.workWindow.today` is non-null |
| F16 | Low | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` deep-rip args bypass the tillage conflict; `src/farmbench/engine/state/invariants-extra.ts#assertTillageState` exempts `deep_till` | On a `no_till` field: shallow till still `TILLAGE_SYSTEM_CONFLICT`, deep-rip `{deepDepthCm:45, shankSpacingCm:30}` returns `OK` with `effectData.kind = 'deep_till'` |

### Intentional behavior changes

- A till pass now charges a wet smear (`compactionAfterPass`) even though
  `completeWorkOrder` releases the machine binding; the resolved physics uses
  the last bound machine and the catalog implement-weight floor.
- Zoned plant and zoned till completions now write one field-level compaction
  value; previously the per-zone paths wrote none.
- A non-trafficable till/fertilize refusal is a domain `PRECONDITION_FAILED`
  (`WORK_WINDOW_CLOSED`) instead of an unregistered `TRAFFICABILITY` code.
- Field capacity is now in the wet-uplift band, so wet passes charge the
  documented `+0.15` wet base and wet weight/pressure coefficients.
- `start_work_order` accepts the deep-rip keys (`deepDepthCm`, `shankSpacingCm`,
  mm/inch and snake_case aliases).
- `get_soil_report` and `get_field_status` publish the compaction projection and
  subsoil state; `manage_work_windows` reports `spray` trafficability.
- Per-tick tillage-policy relief is a small residue-cover-driven daily share
  (not the per-pass `compactionFactor`), and the night freeze-thaw/biology
  relief is no longer skipped at field capacity.
- `deepCompactionCarryover` is now applied at the day-365 night boundary;
  scalar infiltration mirrors the grid `1 - 0.5 * compaction01` modifier.
- `no_till` still forbids surface tillage but permits a validated `deep_till`.
- Added a paired `wet-traffic-compaction-farmer` counterfactual lens.
