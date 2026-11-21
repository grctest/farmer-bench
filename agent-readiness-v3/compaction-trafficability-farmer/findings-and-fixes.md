# Findings and fixes — compaction-and-trafficability farmer (v3)

All findings are NEW: prompt 59 is in the 27–91 new-prompt band and no `agent-readiness/compaction-trafficability-farmer/` or `agent-readiness-v2/compaction-trafficability-farmer/` folder exists. Nothing is inherited or copied from earlier audits. "Current status" below is verified against the current tree and seed-1 probes.

## Severity-ranked findings

### CT-01 — Critical — Compaction uplift is dead in live play

**Observed:** `field.compaction` stayed `undefined` through a 365-day seed-1 run even after `configure_machine { machineId: 'chisel_plow_12ft', implementWeightKg: 8000, tyrePressureKpa: 180 }`, a `strip_till`/`conventional` system, and a till order that advanced to `complete`. Direct helper values (dry 0.0184, wet 0.0886) are reachable only by calling the pure function, not through the dispatcher.

**Cause (two independent blocks):**
1. `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1053-1064` sets `machineId: null` / `operatorId: null` on completion. The scheduler then calls `applyFieldOperationCompletion` on that completed order (`src/farmbench/engine/scheduler/index.ts:1195-1200`), so `machinePhysicsForOrder` hits `if (order.machineId === null) return {}` (`src/farmbench/engine/crop-operations.ts:86-119`) and `compactionUplift({...physics, saturation})` receives no weight or pressure. The same applies to the plant/spray completion hook (`src/farmbench/engine/crop-completion.ts:610-635`).
2. Both call sites pass `saturation: field.soil.saturation` (`crop-operations.ts:985`, `crop-completion.ts:634`), a texture constant of 0.415–0.51 from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:88-131`). `compactionUplift`'s `wet = saturation > 0.85` branch (`src/farmbench/engine/soil-grading.ts:101`) and the `+0.15` wet-smear penalty (`crop-operations.ts:988-990`, `crop-completion.ts:638-640`) can never fire.

Consequence: the `(1 - 0.2 × compaction)` quality factor (`src/farmbench/engine/agronomy.ts:849-851`) is 1 all season; `tillagePolicySettlement` relief (`src/farmbench/engine/tillage-policy.ts:92-116`) has no compaction to ease. `trafficLaneId`, which halves uplift (`soil-grading.ts:111-114`), is exposed by no tool schema. **Exact fixes:** preserve machine physics on the effect data at activation or stop nulling ids in `completeWorkOrder`; substitute live water-filled pore space (`waterMm/1000/saturation`, clamped) for the static saturation in both settlement paths; expose `trafficLaneId` through `configure_machine` and fallback arg keys; add a dispatcher-level regression test asserting compaction changes after a configured wet pass.

### CT-02 — High — Tile drainage has no yield effect and its trafficability-reopen path is unreachable

**Observed:** seed-1 soil water peaked at 144.1 mm vs 200 mm field capacity; `tileReopensField` needs water above 190 mm. `install_tile` changed cash and the drainage record but not water, trafficability, or yield over a full year. `drainedWaterloggingFactor` received the same static saturation (0.463) and returns 1 regardless of tile.

**Cause:** `src/farmbench/engine/agronomy.ts:841-848` passes `soil.saturation` to `waterloggingStressFactor`/`drainedWaterloggingFactor`; `src/farmbench/engine/yield.ts:82-92` and `src/farmbench/engine/tile-drainage.ts:119-145` both return 1 below 0.85. `dailyTileDrainageMm` (`:103`) and `drainageTrafficabilityGain` (`:183`) have no callers anywhere in `src/`. `outletControl` is accepted by `tileBlowoutProbability` (`src/farmbench/engine/tile-drainage.ts:261-264`) but never read. **Exact fixes:** feed live water-filled pore space into the waterlogging factors; call `dailyTileDrainageMm`/`effectiveDrainageCoefficientMmPerDay` in the night soil update (`agronomy.ts:589-593`); either wire or delete `drainageTrafficabilityGain`; make `outletControl` change blowout/drainage math.

### CT-03 — High — Work windows are advisory only; spray is not trafficability-gated

**Observed:** `manage_work_windows read` returned `marginal` (smoke) after `enable`, but no work-order tool or scheduler check consults `assessWorkWindow`. A cloned non-trafficable field produced `outdoor: closed` yet `spray`/`harvest: open`. `FIELD_NOT_TRAFFICABLE` responses from plant/harvest contained only `{ fieldId }`.

**Cause:** `assessWorkWindow` is called only by `src/farmbench/tools/registry/work-windows.ts:44`. It ignores `trafficable` for spray/harvest (`src/farmbench/engine/work-windows.ts:116-124`). `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:855-974`) never checks `field.trafficable`. Plant/harvest refusals (`registry-work-order-planting.ts:193`, `registry-work-order-harvest.ts:71`) omit `enablingTool`. **Exact fixes:** apply trafficability to spray/harvest assessments; add window gating to scheduler dispatch and spray creation; add `enablingTool: 'install_tile'|'manage_work_windows'` to refusals.

### CT-04 — Medium — Orientation omits the reason, texture, compaction and drainage

**Observed:** `get_field_status` returned boolean `trafficable` plus water/temp but no `reason`, `texture`, `compaction`, or tile/blowout/outlet fields. `soilTrafficabilityReason` has zero callers in `src/`. `manage_work_windows read` before `enable` reported all `open` rather than "not enabled".

**Cause:** row builder at `src/farmbench/tools/registry/observability.ts:158-192`; `src/farmbench/engine/observe.ts#buildObservation:648-682` publishes only the boolean; `src/farmbench/engine/work-windows.ts:105-114` defaults neutral flags. **Exact fixes:** extend `get_field_status` and `FieldObservation` with reason/texture/compaction/drainage and a combined `workWindows` view; return `enabled: false` when the seam is absent.

### CT-05 — Medium — Seed-1 non-trafficable days are freeze, not wet

**Observed:** 90 non-trafficable days in the 365-day probe, all with `temperatureC < 2`; `wetByWater` = 0. Peak water 144.1 mm (72% FC), below the 95% threshold in `isTrafficable` (`src/farmbench/engine/soil.ts:444-452`).

**Cause:** seed-1 weather and `updateSoilWithFlux` drainage-to-field-capacity (`src/farmbench/engine/soil.ts:344-361`) never saturate the profile. **Exact fixes:** add a wet-season scenario seed or calibrate precipitation for a saturation window; document the current freeze-only behaviour in `lat.md/weather.md#Work windows`.

### CT-06 — Medium — Blowout repair is auto-created but not auto-settled

**Observed:** day-231 blowout created a `construct`/`repair_tile` order (`repairCostCents: 304000`) that stayed `proposed`; `tileBlowout: true`, condition 0.6 persisted. Activation failed with `MACHINE_OUT_OF_SERVICE` for the default tractor; with a serviceable tractor the repair applied (condition 0.9, blowout false) but the order ended `failed` and a later blowout recurred.

**Cause:** `src/farmbench/engine/agronomy.ts:465-539` queues but does not bind the repair order; there is no dedicated `repair_tile` tool or enabling-tool hint. **Exact fixes:** emit a high-severity `TILE_BLOWOUT` alert carrying the order id and `enablingTool: 'activate_work_order'`; auto-activate with a serviceable machine/owner when available; investigate why the completed repair order ends `failed`.

### CT-07 — Low — Dead helper and seed inconsistency

**Observed/cause:** `installTile` (`src/farmbench/engine/tile-drainage.ts:78`) is never called; `src/farmbench/tools/registry/field-work.ts:904-990` duplicates its record construction. `enableWorkWindows` seeds day-1 flags with the literal `'farmbench'` (`src/farmbench/engine/work-windows.ts:77`) while the nightly pass uses the run seed (`:93`). **Exact fixes:** call `installTile` from the tool (or delete the helper); pass the run seed into `enableWorkWindows` from the tool context.

### CT-08 — Info — Profitability floor (known external gap)

**Observed:** seed-1 year with a till order scored profit -5,424,418 cents (~-$54k), outcome `completed`. This matches `lat.md/validity-evidence.md#Validity evidence#Baselines` and `lat.md/agent-readiness.md#Agent readiness audits#Post-v2 remediation pass`: fixed-cost/yield calibration is still open across personas. **Fix:** requires external economic data/product decision; do not hardcode a patience reward. Land CT-01/CT-02 first so a calibrated run can distinguish structure strategies at all.

## Current status of v1/v2 findings

Not applicable. No v1 or v2 folder exists for `compaction-trafficability-farmer`; this prompt is a new (27–91) scenario audit, so there are no inherited findings to mark FIXED or still-open. The brief's post-v2 context (profitability floors, perennial horizon, fish data still open) is reflected as CT-08 and is the only carry-over from cross-persona knowledge, restated from current code and probes rather than copied.

## Verification notes

- Probes ran from a byte-identical local copy of `src/` because the workspace mount intermittently returned EIO under Bun's concurrent module loading; no source file was changed. Tool results and state were captured with `createRun`/`createSession`/`invokeTool` at seed `1`.
- Tool registry contains 401 tools; all tools cited here were confirmed present by `listTools()`.
- `get_field_status`, `install_tile`, `set_tillage_system`, `start_work_order`, `activate_work_order`, `configure_machine`, `manage_water_ops`, `manage_work_windows` and `end_day` were exercised successfully unless a finding states the observed rejection.
