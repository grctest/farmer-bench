# Findings and fixes — The grain-dryer operator (`grain_dryer`)

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/` unless marked otherwise. Each names the exact source authority to change and a paired positive/negative regression scenario. No source was modified by this audit.

| ID | Severity | Status | Title |
|---|---|---|---|
| GD-06 / GD-ASSET-DEAD | High | Open (re-verified current) | The `grain_dryer` fixed asset cannot be acquired, sold or valued |
| GD-CTRL | High | Open (re-verified current) | `grain_dryer_controller` is a distinct automation kind but permanently idles without a dryer |
| GD-RECOVERY | High | Open (re-verified current) | A broken dryer has no reachable repair/service path; refusal codes name dead enabling tools |
| GD-WEATHER | Medium | Open (re-verified current) | No storm/flood exposure or protection reaches the dryer; service/derating helper is dead |
| GD-REFUEL-SCHEMA | Medium | Open (re-verified current) | `refuel_dryer` needs `amountCents`, which the provider-facing `manage_storage` schema does not declare |
| GD-HEAT-CROP | Medium | Open (re-verified current) | Crop-specific heat ceiling is bypassed on the Night controller path and in the public `dryGrainLot` helper |
| GD-OBSERVE | Medium | Open (re-verified current) | No dryer/batch observation or specific wet-lot/dryer alert is published |
| GD-FUEL-UNIT | Low | Open (re-verified current) | Plan fuel is disclosed in a litres field fed by a gallons constant/provisional rate |
| GD-CALIBRATION | Low | Open (re-verified current) | No reachable dryer calibration action; the 0.018–0.022 band is compile-time only |

---

## GD-06 / GD-ASSET-DEAD — The dryer fixed asset cannot be acquired, sold or valued

**Severity:** High. **Evidence class:** source-verified.

**Claim.** The prompt's central entity — one `grain_dryer` fixed asset carrying `capacityBuPerHour`/`fuelLitresPerBu` — cannot be bought, built, sold or scored. `DryerState` (`engineering/drying.ts#39-42`, actually `src/farmbench/engine/drying.ts`) and `DryerAssetState` (`src/farmbench/engine/state/types.ts#562-572`) exist and `FarmState.dryer?` is declared (types.ts#462-463), but no current source creates that field in a reachable run. `src/farmbench/engine/scenario.ts#buildStartingState` never sets `dryer` (no `dryer` token in the file; `STRUCTURES` at line 113 has no dryer), and there is no `grain_dryer` row anywhere under `src/farmbench/catalog/` (grep: no matches). The only writers of `state.dryer` are `refuelDryer` and the two fuel-burn branches in `src/farmbench/tools/registry/storage.ts` (lines 692, 1443, 1666) — all require the asset to exist first. Disposal/valuation helpers `src/farmbench/engine/machinery.ts#dryerResaleValueCents` (2067), `#dryerAuctionSettlement` (2085) and `#withDryerDisposed` (2096) have **no callers anywhere in `src/`**. `src/farmbench/engine/scoring.ts#scoreFarmRun` has no `dryer` reference, so neither capital nor residual fuel liability enters NAV.

**Why it matters.** `manage_storage#dry_batch` still works with a provisional dryer (`resolveDryer`, storage.ts#571-583), so the *mechanic* appears to work while the *asset* the persona is asked to own, maintain, resell and score does not exist. This is an advertised-capability gap and an NAV blind spot, not an arithmetic impossibility.

**Exact fix.**
1. Add a `grain_dryer` catalog/equipment row (or a `DryerAssetState` profile) with published `capacityBuPerHour`, fuel band and full-resale basis; owner module `src/farmbench/engine/drying.ts`/`scenario.ts`.
2. Add a single acquisition action in `src/farmbench/tools/registry/storage.ts#storageToolEntries` (e.g. `buy_dryer`/`build_dryer` action) that debits cash and owner hours once and writes `state.dryer`; reuse `withDryerFuelBurned` as the only tank writer.
3. Wire `src/farmbench/engine/machinery.ts#dryerAuctionSettlement` + `#withDryerDisposed` into a provider-visible disposal action and add a dryer NAV bucket to `src/farmbench/engine/scoring.ts#scoreFarmRun` (capital minus condition/resale haircut; outstanding fuel as liability-free cash already covers burn).
4. Keep caller `capacityBuPerHour`/`fuelLitresPerBu` echoed as `ignoredArgs` (storage.ts#1225-1231) so acquisition cannot mint favourable capacity.

**Regression scenarios.**
- **Positive:** buy a dryer → one `equipment`/`cash` ledger line, `state.dryer` present; dispose it via the new action → `dryerAuctionSettlement` posts one condition-derived credit and `withDryerDisposed` removes the asset; `scoreFarmRun` drops the dryer bucket and NAV reconciles once.
- **Negative:** a run without a dryer is byte-identical to today's provisional-dryer run (no new ledger lines, no NAV bucket, no state field).

---

## GD-CTRL — `grain_dryer_controller` permanently idles without a dryer

**Severity:** High. **Evidence class:** source-verified.

**Claim.** The controller is *not* a shadow registration: it is a distinct kind in `src/farmbench/engine/automation-profiles.ts#6-16`, has a distinct profile (`#118-128`, `ruleKind: 'overnight_work_continuation'`, 900,000c capital), a distinct case in `src/farmbench/engine/automation-effects.ts#1022`, and is buyable through `buy_automation` (`src/farmbench/tools/registry/operations.ts#706-764`) with the generic schema keys `["action","assetKind","kind","linkedId"]` (`input-schema-fallbacks.json`). But `autoGrainDrying` (`automation-effects.ts#781-798`) returns `AUTOMATION_NO_DRYER` whenever `state.dryer` is undefined — the only reachable opening state. `src/farmbench/engine/automation.ts#runNightAutomations` lines 743-845 executes a bound asset only when enabled and powered; `set_automation` (operations.ts#495-510) binds an asset only when `rule.kind === profile.ruleKind`, so the agent must set `kind: 'overnight_work_continuation'` **and** `assetId`, otherwise `assetForRule` is ambiguous with `auto_scraper`/`egg_collector`. The purchase is also gated at `minScale: 60` acres while the opening field is 40 acres (`scenario.ts#710`). Net: the advertised automation cannot dry any lot in any fresh run.

**Exact fix.**
1. Resolve the GD-06 acquisition seam so `state.dryer` can exist; then `autoGrainDrying` becomes reachable.
2. Lower or scope the dryer controller's `minScale`/`scaleBasis` in `automation-profiles.ts#grain_dryer_controller` to grain acres actually present at opening, or add a `buy_automation` result field disclosing `requiresPersistedDryer: true` and the enabling dryer acquisition action.
3. In `src/farmbench/tools/registry/operations.ts#buy_automation`, add a distinct result code / `enablingTool` for `grain_dryer_controller` so the agent learns the dryer prerequisite before paying 900,000c.

**Regression scenarios.**
- **Positive:** acquire dryer + buy `grain_dryer_controller` + `set_automation(kind='overnight_work_continuation', assetId)` → Night dries a wet lot, records one batch, posts one fuel ledger line, emits `AUTOMATION_GRAIN_DRIED`.
- **Negative:** controller without dryer emits `AUTOMATION_NO_DRYER`, state unchanged, no charge; a 40-acre farm without added land is refused with `SCALE_NOT_MET`.

---

## GD-RECOVERY — A broken dryer has no reachable repair/service path

**Severity:** High. **Evidence class:** source-verified.

**Claim.** `manage_storage#dryBatch` refuses a failed dryer with `DRYER_BROKEN` and names `enablingTool: 'repair_infrastructure_asset'` (`src/farmbench/tools/registry/storage.ts#1209-1219`). That tool (`src/farmbench/tools/registry/infrastructure.ts#301-315`) only looks in `state.extendedSystems?.infrastructure?.assets` and returns `UNKNOWN_ID` for a dryer id. The purpose-built, priced recovery `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` (2607-2658, 15,000c repairs/cash posting) has **no caller**. `manage_storage`'s action dispatcher (storage.ts#2355-2404) has no `service_dryer`/`repair_dryer` action. The Night note `AUTOMATION_DRYER_UNSERVICED` (`automation-effects.ts#803-812`) says "repair it with manage_storage" — also false. A broken dryer therefore cannot be restored through any public tool.

**Exact fix.**
1. Add `if (action === 'service_dryer') return serviceDryerFromTool(...)` to `src/farmbench/tools/registry/storage.ts` action dispatcher, calling `infrastructure-assets.ts#serviceDryer`; return `NO_DRYER`/`NO_SERVICE_NEEDED`/`INSUFFICIENT_FUNDS` codes and stamp a `dryer-service:` once key so a second claim cannot post twice.
2. Change `DRYER_BROKEN.data.enablingTool` to `manage_storage` + `enablingAction: 'service_dryer'`.
3. Change the `AUTOMATION_DRYER_UNSERVICED` note to name the same reachable action.
4. Optionally extend `repair_infrastructure_asset` to accept dryer ids if the dryer is moved into the infrastructure asset list.

**Regression scenarios.**
- **Positive:** a dryer with `outOfService: true` is serviced → conditionPct 100, `outOfService` cleared, exactly one 15,000c `repairs`/`cash` entry; a following `dry_batch` succeeds.
- **Negative:** a second service call in the same tick posts no additional entry and leaves condition at 100; a run with no dryer returns `NO_DRYER` non-destructively.

---

## GD-WEATHER — No storm/flood exposure or protection reaches the dryer

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1307-1447) writes only `state.structures` and `state.extendedSystems.infrastructure.assets`; `protectAssetsFromFlood` (1670-1735) writes only machines, structures and those infrastructure assets. `state.dryer` is a separate optional field, so neither function damages nor protects it. `src/farmbench/engine/events.ts#createEventSystem` line 1189 calls `applyStructureWeatherDamage` with real event severity, but the dryer is never in scope. The condition/breakdown derating helper `infrastructure-assets.ts#dryerServiceAdjustedBatch` (2492-2598) — which computes `serviceFactor`, `fuelStarved`, overflow and `commercialFeeCents` — has **no caller**; `storage.ts#dryBatch` uses `resolveDryer`/`planDryerBatch` directly and never applies condition derating.

**Exact fix.**
1. Extend `applyStructureWeatherDamage` to write `state.dryer.conditionPct` (with `lastStormDamageEventId`, `stormDamagePct` and a write-down mirrored once via the dryer NAV bucket from GD-06) when the event exposes the dryer site.
2. Extend `protectAssetsFromFlood` to stamp `floodProtected`/`floodProtectedThroughDay` on `state.dryer` and have `applyFloodAssetExposure` consume/clear it.
3. Call `dryerServiceAdjustedBatch` from `storage.ts#dryBatch` (and `automation-effects.ts#autoGrainDrying`) so worn/fuel-starved dryers throttle real accepted bushels and price commercial overflow.

**Regression scenarios.**
- **Positive:** a storm lowers dryer condition and emits `STRUCTURE_STORM_DAMAGE`; a protected dryer takes no loss; a derated dryer accepts fewer bushels and prices overflow at `commercialDryingFeeCents`.
- **Negative:** a protected/new dryer is unchanged by a no-storm tick and a single batch on a new dryer does not derate.

---

## GD-REFUEL-SCHEMA — `refuel_dryer` needs an argument the provider schema does not declare

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `NO_DRYER_FUEL` (`src/farmbench/tools/registry/storage.ts#1361-1376`, #1495-1510) advertises `enablingTool: 'manage_storage'`, `enablingAction: 'refuel_dryer'`. `refuelDryer` (storage.ts#635-708) requires a positive `amountCents` (`numberArg(input,'amountCents',NaN)` + validation at 652-663). But `manage_storage` has no hand-written `inputSchema`; its generated provider schema comes from `src/farmbench/tools/input-schema-fallbacks.json#manage_storage`, whose key list does **not** include `amountCents`, and `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392-413) only keeps fallback keys whose words appear in the tool description (which mentions no fuel amount). Dispatch validation happens to accept `amountCents` through the broad domain `VALIDATION_ARG_KEYS` (registry.ts#638-653), but the provider-visible tool schema never tells the agent to send it. Combined with GD-06 (no persisted dryer exists), the advertised refuel recovery is doubly unreachable.

**Exact fix.**
1. Add `amountCents` to `src/farmbench/tools/input-schema-fallbacks.json#manage_storage`, and add a short phrase such as "refuel a metered dryer with a positive amountCents budget" to the `manage_storage` description in `src/farmbench/tools/registry/storage.ts#storageToolEntries` so `mutationToolArgKeys` retains it.
2. Alternatively add a dedicated `refuel_dryer` tool entry with an explicit hand-written schema (`amountCents`, `dryerId`) and keep `manage_storage` for lot operations.
3. Keep the dispatch-side once guard so a paid refuel posts one `fuel_expense`/`cash` entry.

**Regression scenarios.**
- **Positive:** provider-visible schema lists `amountCents`; `refuel_dryer` adds gallons to the tank and posts one balanced ledger line; a subsequent batch that was fuel-starved now completes.
- **Negative:** a call without `amountCents` is refused with `VALIDATION_ERROR` and unchanged state; a call with `amountCents` above cash is clamped by `budgetCents`.

---

## GD-HEAT-CROP — Crop-specific heat ceiling bypassed on the Night path and in the public helper

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** The public manual path is correct: `storage.ts#dryBatch` derives `dryingTempC` from persisted dryer state (`effectiveDryingAirTempC`, storage.ts#1256) and applies `plan.heatDamageShare` to grade/value (`storage.ts#1344-1359`, #1640+). `src/farmbench/engine/drying.ts#heatDamageShare` (1935-1949) returns 0 at or below `MAX_DRYING_AIR_TEMP_C = 60` (1893). However:
- `dryGrainLot` (788-967) applies a heat-damage stamp only when `lot.productId === 'dry_bean'`; a direct caller of this exported/public helper (`src/farmbench/public/engine.ts#dryGrainLot`) can pass a hot `dryingTempC` for corn/wheat and get no damage.
- `src/farmbench/engine/automation-effects.ts#settleNightDriedLot` (674-684) uses the generic `heatDamageShare` (60 °C) for **every** crop, ignoring `maxDryingAirTempCForCrop`/`DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` (drying.ts#1902-1912). A Night-controller dry-bean batch at 40 °C would be graded sound by the Night path while the manual path grades it `heat_damaged`.

**Exact fix.**
1. In `drying.ts#dryGrainLot`, generalize the heat-damage branch from `dry_bean` to all crops using `cropHeatDamageShare({...}, lot.productId)` and `maxDryingAirTempCForCrop`, keeping the existing once-stamp/idempotency guard (`dryingHeatDamageApplies`).
2. In `automation-effects.ts#settleNightDriedLot`, replace `heatDamageShare(...)` with `cropHeatDamageShare(..., lot.productId)` and pass the same `maxDryingAirTempC` into the batch result.
3. In `automation-effects.ts#autoGrainDrying`, call `planDryerBatch` with `{ cropId: lot.productId, dryingTempC }` so the plan reports the crop-specific ceiling.

**Regression scenarios.**
- **Positive:** corn at 65 °C and dry beans at 40 °C both receive a bounded `heatDamageShare`, `heat_damaged` grade and docked sale value on both manual and Night paths.
- **Negative:** air at ≤60 °C (≤35 °C for beans) produces zero heat damage and no stamp; a re-dry does not re-dock the same share.

---

## GD-OBSERVE — No dryer/batch observation or specific wet-lot/dryer alert

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `src/farmbench/engine/observe.ts#buildObservation` contains no `dryer`, `dryingBatches` or `WET_HOLDING` token (grep: no matches). `src/farmbench/engine/observe-alerts.ts` maps only generic codes to `manage_storage`: `ELEVATOR_REJECTED` (4438), `WET_HOLDING_LIMIT` (4443), `SILO_HEATING` (4445). There is no enabling-tool mapping for `NO_DRYER_FUEL`, `DRYER_BROKEN` or `AUTOMATION_NO_DRYER`, and no published incoming moisture, ambient temperature/humidity and next-batch hint for a wet lot before it spoils. `get_storage_status` (`src/farmbench/tools/registry/observability.ts#232-284`) publishes a *provisional* warm-grain temperature and aeration equilibrium but has no dryer asset/batch view; `_elysia` observation.ts#4176 has a `dryerAssetView`, but `state.dryer` is absent (GD-06).

**Exact fix.**
1. Add a dryer/batch projection to `src/farmbench/engine/observe.ts#buildObservation`: asset id, capacity, calibrated fuel rate, condition, metered gallons, `dryingBatches` tail and the next enabling action (`dry_batch`, `refuel_dryer`, `service_dryer`).
2. Add `NO_DRYER_FUEL`, `DRYER_BROKEN`, `AUTOMATION_NO_DRYER`, `AUTOMATION_DRYER_UNSERVICED` to `src/farmbench/engine/observe-alerts.ts#ENABLING_TOOL_BY_CODE` (around line 4438), each pointing at the reachable tool/action from GD-RECOVERY and GD-REFUEL-SCHEMA.
3. Emit a wet-lot alert naming incoming `moisturePct`, `grainTemperatureC`/ambient RH and `enablingTool: 'manage_storage'` with `action: 'dry_batch'` ahead of `WET_HOLDING_LIMIT`.

**Regression scenarios.**
- **Positive:** a wet 20 % lot at harvest yields an observation with ambient conditions, the safe target and the `dry_batch` enabling tool; a fuel-starved batch surfaces `NO_DRYER_FUEL` with `refuel_dryer`.
- **Negative:** a dry lot or a run with no dryer emits no dryer alert and observation is unchanged.

---

## GD-FUEL-UNIT — Plan fuel disclosed in a litres field fed by gallons/provisional rates

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `src/farmbench/engine/drying.ts#planDryerBatch` returns `fuelLitres` computed from `dryer.fuelLitresPerBu` (lines 1145-1149, 1180-1184). The provisional fallback in `src/farmbench/tools/registry/storage.ts#resolveDryer` is `0.02` **L/bu/point** (line 565), while the calibrated band is `0.018–0.022` **gal/bu/point** (`calibrated-livestock.ts#668`, midpoint 0.02 gal ≈ 0.0757 L). `src/farmbench/engine/automation-effects.ts#autoGrainDrying` assigns `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (a gallons rate) into the `fuelLitresPerBu` field (line 821). Settlement is unaffected because `dry_batch` and the Night path burn via `dryerBatchFuelGallons` with the calibrated gallon rate (storage.ts#1360, automation-effects.ts#860-864), but the disclosed `plan.fuelLitres` (and the dead `dryerServiceAdjustedBatch`, which consumes it at infrastructure-assets.ts#2552) understates fuel by ~3.8× and can mislead a dryer-vs-commercial comparison.

**Exact fix.**
1. Rename/unify the dryer rate to one unit in `DryerState`/`DryerAssetState` (e.g. `fuelGallonsPerBuPerPoint`) or convert at the boundary: in `planDryerBatch`, compute `fuelLitres = dryerBatchFuelGallons(acceptedBu, points, gallonsRate) * DRYER_LITRES_PER_GALLON`.
2. In `automation-effects.ts#autoGrainDrying`, stop assigning a gallons constant to `fuelLitresPerBu`; use `dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON`.
3. Set the storage provisional litres constant from the calibrated midpoint × 3.785411784, not the bare 0.02.

**Regression scenarios.**
- **Positive:** `planDryerBatch(...).fuelLitres` equals the litres settled by `dryerFuelCostCents`/`recordFinishedDryingBatch.fuelUsedL` for the same batch.
- **Negative:** a zero-point (already-dry) plan reports zero litres and zero burn.

---

## GD-CALIBRATION — No reachable dryer calibration action; band is compile-time only

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** The calibrated band `0.018–0.022` gal/bu/point exists as `src/farmbench/engine/calibrated-livestock.ts#668` and feeds `dryingFuelGalPerBuPerPoint()` (`#688-697`) → `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` → `estimateDrying`/`dryerBatchFuelGallons`. `manage_storage/estimate` publishes catalog `propane_gal_per_bu_per_moisture_point` as a min/max range (`storage.ts#2215-2229`), so the provisional-vs-calibrated distinction is *visible*. But there is no calibration action: `dryer.capacityBuPerHour`/`fuelLitresPerBu` are only bounded for finiteness/0–100 by `assertDryerAssetState` (`invariants-extra.ts#1230-1259`), and caller keys are ignored by `dryBatch` (storage.ts#1225-1231). An out-of-band persisted setting is not rejected against the 0.018–0.022 band; it simply changes `planDryerBatch` litres (GD-FUEL-UNIT). No reachable mechanism recalibrates it.

**Exact fix.**
1. Add a `get_dryer_calibration` read action (or fields on `get_storage_status`) publishing `capacityBuPerHour`, `fuelRate` and the catalog `calibrationBand` with `source: 'calibrated'` vs `source: 'provisional'`.
2. Add a `calibrate_dryer` action in `storage.ts#storageToolEntries` that validates a supplied rate against `CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint` and returns `OUT_OF_BAND` non-destructively; persist the accepted value once.
3. Have `assertDryerAssetState` reject a persisted rate outside the published band when a calibration stamp is present.

**Regression scenarios.**
- **Positive:** a rate of 0.020 gal/bu/point calibrates and `estimateDrying`/`planDryerBatch` both use it; the status tool reports `source: 'calibrated'`.
- **Negative:** a rate of 0.05 is refused with `OUT_OF_BAND` and leaves state unchanged; a fresh run without a dryer still uses the catalog band for settlement.

Back to the [pack index](README.md).
