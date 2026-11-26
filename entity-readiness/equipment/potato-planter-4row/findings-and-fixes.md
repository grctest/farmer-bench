# Findings and fixes — potato planter (4-row) (`potato_planter_4row`)

Ranking: **Critical** core-loop blocker, state corruption, harness crash or money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings are **source-verified** against current `src/`; none is runtime-probed (no dispatcher probe was authorized). Counts: **Critical 2 / High 5 / Medium 6 / Low 2**. Prior audits were read only after these findings were formed from source and are used for nothing but ID continuity.

---

## PP4-01 — Critical: overdue planter calibration is a notice, never a stand consequence

`applyCalibrationConsequences` computes `planterSeedErrorPct(true)` and interpolates `unevenEmergencePenaltyPct(errorPct)` into a `PLANTER_UNCALIBRATED` notice string (`src/farmbench/engine/machinery-system.ts:690-702`). Neither helper is read by `applyPlantCompletion`, which takes `effectData.populationFactor` at face value for both `yieldPotential` and `createCropStand` (`src/farmbench/engine/crop-completion.ts:584,650`). `planterSeedErrorPct` has exactly one live caller (the notice at `machinery-system.ts:691`); `unevenEmergencePenaltyPct` has exactly one (the notice string at `:700`). Worse, the whole branch is gated by `machine.calibrationDays !== undefined` (`machinery-system.ts:640`), and `buy_machine`/`lease_machine` never stamp `calibrationDays` (`tools/registry/machinery.ts:430-462,785-811`), so a **never-calibrated** new planter emits no notice at all while still being treated as perfectly calibrated. The advertised 365-day `planter` interval (`engine/calibration.ts:56-63`) therefore has no production consequence; stages 5 and 10 are dead for this machine.

**Fix:** in `src/farmbench/engine/machinery-system.ts:620-716`, when `order.operation === 'plant'`, persist a bounded error on the order (or machine) rather than only emitting a notice; in `src/farmbench/engine/crop-completion.ts:439-678`, read that persisted error and multiply `populationFactor` by `1 - planterSeedErrorPct(overdue)` and `yieldPotentialPerAcre` by `1 - unevenEmergencePenaltyPct(...)`. Remove the `machine.calibrationDays === undefined` early skip at `machinery-system.ts:640` so a never-calibrated planter is treated as overdue via `calibrationOverdue('planter', undefined, now)` (`engine/calibration.ts:202-230`).

- **Positive regression:** calibrated planter stamped this year → stand `populationFactor` equals the seeded `seedUnits`-derived value, no `PLANTER_UNCALIBRATED` notice; lapsed/never-calibrated planter → stand population reduced by 12% and yield potential reduced, with exactly one actionable notice naming `calibrate_equipment`.
- **Negative regression:** an uncalibrated planter must never produce the same stand as a freshly calibrated one; a sprayer-only calibration lapse must not change a potato stand; a freshly calibrated planter must not post an extra cash debit.

## PP4-02 — High: `[potato]` crop scope is not enforced on `plant` work orders

`machineCapabilityVerdict` checks bound-equipment capability only for `spray`/`harvest` (`src/farmbench/engine/scheduler/machine-capability.ts:122-140`) and restricts header crop scope to `order.operation === 'harvest' && effectData.kind === 'harvest_crop'` (`:142-218`). `checkMachineConfigure` validates only power and `operation ∈ implementCapabilities` (`engine/machinery.ts:463-524`). `headerCoversCrop` is a pure `cropScope.includes(cropId)` helper (`machinery.ts:527-532`) whose live callers are harvest activation, the configure tool and the harvest branch of the capability verdict — none for `plant`. `createPlantingWorkOrder` never compares `crop.id` to the bound machine's catalog `crop_scope` (`tools/registry-work-order-planting.ts:385-1123`). A `plant` order on corn, soybean or sugar beet can therefore bind the `[potato]`-scoped planter even if the caller labels the field potato.

**Fix:** in `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:105-140`), extend the bound-equipment check to `plant`: when `boundEquip` exists, reject with `CROP_SCOPE_MISMATCH` if `boundEquip.capabilities.includes(order.operation)` but `!headerCoversCrop(boundEquip.crop_scope ?? [], order.effectData?.cropId ?? '')` for `plant` orders. Mirror the same check in `maybeActivateCropWorkOrder`/`checkMachineConfigure` path (`tools/registry-work-order-activation.ts:852-869`) so both the direct and auto-bind paths fail closed, and surface `enablingTool: 'plant_field'` with a valid-potato-field hint.

- **Positive regression:** a `plant` order with `cropId: 'potato'` binds `potato_planter_4row` and completes; a `plant` order with `cropId: 'corn'` is refused with `CROP_SCOPE_MISMATCH` at activation and again at scheduler dispatch.
- **Negative regression:** relabelling the field with an alias cannot bypass the catalog crop scope; a `plant` order with no bound machine still queues with `activate_work_order`; a grain planter is not newly blocked from planting its own scoped crops.

## PP4-03 — High: catalog 3 m / 3 ac/h never govern work rate; rate is caller-controlled

`createOperationWorkOrder` builds `implementWidthM: numberArg(input,'implementWidthM',6)` and `speedKmh: numberArg(input,'speedKmh',6)` with `baseEfficiency: 0.8` (`src/farmbench/tools/registry-work-orders.ts:316-320`). `planOperation` derives `areaRateHaH = width × speed × efficiency / 10` (`engine/physics.ts:66-78`), and `advanceWorkOrder` advances acres as `hours × areaRateAcH` (`engine/scheduler/work-orders.ts:847,863`). `machineWorkRateFactor(machine.condition)` scales productive hours (`engine/scheduler/index.ts:598-602`), but the base rate never consults the planter's catalog `working_width_m: 3` / `acres_per_hour: 3` (`catalog/data/equipment.json:726-728`); those literals are read only by a provisioning estimate (`catalog/economics.ts:148-163`) and a transport-width fallback (`registry-work-order-activation.ts:877-879`). A caller can pass an arbitrary width/speed and complete a field in one tick, so the 150 hp / 3 m / 3 ac/h T2 identity is not simulated.

**Fix:** in `createOperationWorkOrder` (`tools/registry-work-orders.ts:316-320`), when `operation === 'plant'` and `context?.catalog` is present, derive `implementWidthM` from the bound machine's catalog `working_width_m` and cap the derived `areaRateAcH` at the catalog `acres_per_hour`; echo any caller width/speed that would exceed the cap in `ignoredArgs` instead of using it. Thread `context.catalog.equipment` into the builder (it is already available at the crop-work call sites).

- **Positive regression:** a 4-row potato plant order plans 3 m width and ≤3 ac/h; a used planter at condition 58 advances ~0.86× as many acres per day as a new one.
- **Negative regression:** a caller passing `implementWidthM: 60` or `speedKmh: 100` cannot exceed 3 ac/h; a mismatched implement cannot borrow the potato planter's rate by relabelling; with no catalog the legacy default remains unchanged.

## PP4-04 — Critical: exported machinery tool schemas omit the handler arguments that make the loops usable

Every machinery tool except `lay_up_machine` has no hand-written `inputSchema` (`tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts` — only `machinery-logistics.ts:714-720` declares one). Their provider-facing schemas come from `fallbackInputSchema`/`fallbackArgKeysFor` (`tools/registry.ts:243-256,392-428`; `tools/input-schema-fallbacks.ts:404-413,570-581`). The handler arguments `used`, `financed`, `options`/`optionIds`, `conditionGain`, `vendor`, `express`, `litres`, `reservePriceCents`, `implementWidthM` and `speedKmh` do not appear in `ALL_TOOL_ARG_KEYS` or `COMMON_TOOL_ARG_KEYS` (verified by exhaustive symbol search of `input-schema-fallbacks.ts`). The exported schema is closed (`additionalProperties: false`, `registry.ts:611-614`), so a schema-conformant provider cannot express used purchase, financing, factory options, repair variants, a refuel quantity or an auction reserve. Dispatch itself stays permissive because generated tools validate against the broader `validationInputSchema` (`runner/tool-validation.ts:54`), which is why source-only handlers look alive while the advertised surface is not. This blocks the core acquisition, fuel and repair loops for a schema-following agent.

**Fix:** add the missing keys to `V6_HANDLER_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:367-413`, or give `buy_machine`, `lease_machine`, `repair_machine`, `refuel`, `list_machine_auction`, `plant_field` etc. explicit closed `inputSchema` objects in their registry entries with typed properties for those arguments and the `allOf` required alternatives in `REQUIRED_TOOL_ARGS` (`tools/registry.ts:259-313`). Keep the dispatch validation schema and the exported schema identical.

- **Positive regression:** `exportToolSchemas()` entries for `buy_machine` admit `equipmentId`, `used`, `financed` and `options`; `refuel` admits `litres`, `source`, `grade`; `repair_machine` admits `conditionGain`, `vendor`, `express`; the dispatcher accepts the same keys.
- **Negative regression:** unknown keys remain rejected; `get_machinery_status` and other read tools keep their schemas unchanged; no duplicate tool name is introduced by `TOOL_BY_NAME` (`registry.ts:431-441`).

## PP4-05 — High: a leased potato planter never returns and becomes a permanent zero-basis asset

`lease_machine` appends a machine with `purchaseCostCents: 0`, `resaleValueCents: 0`, `fullConditionValueCents: 0`, condition 100 and schedules 12 payments (`tools/registry/machinery.ts:741-837`). `leased: true` and `leaseExpiryYearIndex`/`leaseExpiryDay` exist **only in the tool return data** (`:820-836`) — nothing writes them to `MachineState`. `machineryLeaseNight` only posts due payments and deletes scheduled rows (`engine/finance/obligations-night.ts:335-383`); no Night pass removes the machine. Consequently `scoreFarmRun` keeps summing its `resaleValueCents` (zero) in NAV forever (`engine/scoring.ts:461-462`), and the `machine.leased === true` guard in `list_machine_auction` (`tools/registry/machinery-auction.ts:44-50`) never fires, so a leased unit can be listed/auctioned for a zero book basis.

**Fix:** stamp `leased: true`, `leaseExpiryYearIndex`, `leaseExpiryDay` on the machine record in `tools/registry/machinery.ts:785-811`, and add a Night lease-return pass in `engine/machinery-system.ts` (call site near `:301-314`) that removes machines whose expiry ordinal has passed and emits `MACHINE_LEASE_RETURNED`; keep the `leased` guard in `sell_machine` (`machinery.ts:517-546`) so a leased machine cannot be sold for a positive book value.

- **Positive regression:** after month 12 the planter is removed from `machinery.machines`, stops appearing in capacity/NAV, and a `MACHINE_LEASE_RETURNED` notice fires; months 2–12 still post once each.
- **Negative regression:** no `sell_machine` call is needed to remove a leased unit; a within-term leased unit cannot be auctioned; a bought unit is never removed by the lease pass.

## PP4-06 — High: `calibrate_equipment` without `kind` is a free, unlimited +1 condition exploit

The no-kind branch calls `withRecomputedResale(candidate, candidate.condition + 1)` with no cost, no cooldown, no worker hours and no parts (`tools/registry/machinery-logistics.ts:64-75`). Repeated same-day calls restore a grounded (condition <40) or worn potato planter to full condition without a repair quote, downtime or ledger post, bypassing the entire repair economy modelled in stages 7–8.

**Fix:** delete the no-kind branch at `machinery-logistics.ts:64-75`; require `kind ∈ CALIBRATION_KINDS` (return `VALIDATION_ERROR` otherwise) and route any condition restoration through `dealerRepairQuoteCents`/`repairMachine` with the existing ledger post (`engine/machinery.ts:605-615,244-253`; `tools/registry/machinery-repair.ts:181-262`).

- **Positive regression:** `calibrate_equipment {machineId, kind:'planter'}` stamps `calibrationDays.planter`, consumes 1 owner hour, leaves condition unchanged; `repair_machine` is the only condition-restoring tool.
- **Negative regression:** `calibrate_equipment {machineId}` returns `VALIDATION_ERROR`; repeated same-day calls cannot raise condition; no cash or NAV change on a rejected call.

## PP4-07 — Medium: no un-lay-up transition, and a laid-up planter can still be hitched

`lay_up_machine` stamps `laidUp: true` and `layUpRequested: true` (`tools/registry/machinery-logistics.ts:768-775`) and the Night pass charges 8,500¢ and re-stamps yearly (`engine/machinery-system.ts:990-1057`; cost at `:968`). No source writer sets `laidUp: false` or `layUpRequested: false` (exhaustive search found none). Meanwhile neither `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-105`) nor `bindRunnableCropWorkOrder` (`tools/registry-work-order-zones.ts:286-295`) filters on `laidUp`, so a laid-up planter remains bindable — the advertised "cannot be hitched without an activation path" gate does not exist.

**Fix:** add an `unlay` action to `layUpToolEntry` (`tools/registry/machinery-logistics.ts:705-809`) that clears `laidUp`, `layUpRequested` and the lay-up date stamps without a refund; include `machine.laidUp !== true` in the serviceable-machine filters of `machineCapabilityVerdict` and `bindRunnableCropWorkOrder`, returning `MACHINE_LAID_UP` with `enablingTool: 'unlay_machine'`.

- **Positive regression:** `lay_up_machine` then `unlay_machine` returns the planter to service with no second charge; a laid-up planter is refused at activation with `MACHINE_LAID_UP` until unlaid.
- **Negative regression:** a second lay-up in the same year returns `ALREADY_LAID_UP`; un-lay-up on a non-laid-up machine is non-destructive; no cash is refunded.

## PP4-08 — Medium: the 200 lb/ac potato N recommendation is not visible to the agent

`potato.json:103` publishes `nitrogen_reference_lb_ac: 200`, but the only consumer is a provisioning-cost estimate (`catalog/economics.ts:121-137`). `get_nutrient_status` reports soil pools and points the agent at `get_corn_mrtn_n_rate_band` for nitrogen (`tools/registry/observability.ts:1240-1247`); `get_nitrogen_balance` reports fluxes only (`:1254-1291`); `buildObservation` carries `nitrogenProcessFlux` but no per-crop recommendation (`engine/observe.ts:583-588`); `get_advice` has no topic for nutrient rates (`tools/registry/info-advice.ts:142-154`). An agent planting potato cannot see the 200 lb/ac target at planting.

**Fix:** in `src/farmbench/tools/registry/observability.ts:1205-1252`, read `context.catalog.crops.crops` for the target crop (accepted `cropId` argument) and include `nitrogenRecommendationLbAc: crop.nitrogen_reference_lb_ac` plus `enablingTool: 'fertilise_field'` in `get_nutrient_status`; add the same field to `fieldDecisionProjection` (`engine/observe-alerts.ts:1381-1420`) so the compact observation surfaces it.

- **Positive regression:** `get_nutrient_status {fieldId, cropId:'potato'}` returns `200` and the fertiliser enabling tool; observation shows the same number for a potato field.
- **Negative regression:** a crop with no reference (`null`) reports `null`, not `0`; corn keeps its MRTN band; no ledger post occurs on the read.

## PP4-09 — Medium: 28-day lead is disclosed only after ordering, and late orders are accepted

`buy_machine` applies `equipmentLeadTimeDays(equipment)` (28 for this entry via `catalog/data/equipment.json:742`, fallback logic `engine/machinery.ts:348-365`) and stamps `availableYearIndex`/`availableDay` (`tools/registry/machinery.ts:425-461`). The lead appears in the tool **return** (`delivered`, `queuePosition`, `:491-493`) and in `get_machinery_status` (`:249-256`), but there is no catalog-read tool exposing a machine's lead time before purchase (exhaustive tool-name search found none), and the tool description says only "catalog lead time". An order placed too late for the planting window is **not** rejected: it is accepted, debited and delivered next season; the only refusal is `MACHINE_NOT_DELIVERED` later at activation/scheduler dispatch (`engine/scheduler/machine-capability.ts:93-104`).

**Fix:** add an `equipmentId`-keyed catalog read in `src/farmbench/tools/registry/machinery.ts` (near `get_machinery_status`, `:184`) returning `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `cropScope` and `powerRequirementHp` from `context.catalog.equipment`; in the `buy_machine`/`lease_machine` handlers (`:355`, `:782`), when `leadTimeDays > 0` and `availableOrdinal` falls after the crop's final planting day (from `engine/timing-curves.ts#finalPlantingDayForCrop`), return `LEAD_TIME_AFTER_PLANTING_WINDOW` with the computed `availableDay` and `enablingTool: 'buy_machine'` on a used/immediate listing before any cash post.

- **Positive regression:** the catalog read shows `leadTimeDays: 28` before purchase; an order placed day 120 is rejected with the computed day-148 availability and a used-purchase alternative; cash unchanged.
- **Negative regression:** used purchases (lead 0) are not rejected; an order placed early enough still buys once and arrives on the stamped day; a catalogue-less context keeps legacy behaviour.

## PP4-10 — Medium: seed is consumed for queued orders, and `seedUnits` is not integer-checked

`createPlantingWorkOrder` calls `requireSeedInventoryForPlantOrder` and `consumeSeedInventoryForPlantOrder` on the proposed order before `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (`tools/registry-work-order-planting.ts:1044-1068`). When no machine slot is free, `maybeActivateCropWorkOrder` returns `QUEUED` (`tools/registry-work-orders.ts:1514-1531`), so seed is already drawn down though no work was performed; overdue queued orders auto-cancel with sunk cost (`lat.md/scheduler.md:39-41`), losing the seed. `seedUnits` is validated only as finite positive (`:591-602`, `:1240-1244`) and `requireSeedInventoryForPlantOrder` repeats only the finite-positive check (`engine/input-market.ts:1241-1252`), so fractional lb/ac debits are accepted.

**Fix:** move seed consumption to the moment the order binds an `active`/`reserved` slot (into `activateOperationWorkOrder`, `tools/registry-work-order-activation.ts`, or the scheduler's bind step), keeping the reservation on the order; in `createPlantingWorkOrder` (`:591-602`) and `requireSeedInventoryForPlantOrder` (`input-market.ts:1241`), require `Number.isSafeInteger(seedUnits)` or quantize with `assertNonNegativeInteger` (`core/money.ts:34`) before the inventory gate.

- **Positive regression:** a 2,200 lb/ac × acres integer seed draw is consumed exactly once on activation; a queued order holds an uncharged reservation and cancels with no inventory loss.
- **Negative regression:** a fractional `seedUnits` is rejected with `VALIDATION_ERROR`; retrying the same activation returns `ALREADY_CONSUMED` and does not double-debit; a shortage returns `INSUFFICIENT_INVENTORY` with `enablingTool`.

## PP4-11 — High: the frost gate is caller-controlled

`createPlantingWorkOrder` accepts `forecastMinC` directly from tool arguments: `let forecastMinC = typeof input['forecastMinC'] === 'number' ? input['forecastMinC'] : undefined` (`tools/registry-work-order-planting.ts:965-974`), and only falls back to seeded `dailyWeather` when absent. `frostAdjustedForecastMinC` and `frostPlantingGate` then consume that caller value (`:975-1003`), while `finalPlantingOverride` and `frostOverride` are also caller booleans (`:836-843,962-964`). For a crop in `FROST_TENDER_CROPS` an agent can pass a warm `forecastMinC` to bypass `FROST_RISK` and plant into a real freeze, or pass `frostOverride: true` to accept a booked failed-stand risk. This makes a documented risk gate economically exploitable and contradicts the "watches soil temperature and crusting" persona.

**Fix:** in `src/farmbench/tools/registry-work-order-planting.ts:965-983`, derive `forecastMinC` exclusively from `dailyWeather(context.seed, state.clock.day)` (or `forecastWeather` for a planned day); accept a caller `forecastMinC` only as an advisory echo, and record any mismatch in `ignoredArgs`. Keep `frostOverride`/`finalPlantingOverride` as deliberate, disclosed free-will bookings that price `failedStandRisk`/`lateInsuranceFactor` at settlement.

- **Positive regression:** on a forecast freeze day the tool returns `FROST_RISK` with the seeded `forecastMinC` and `requiresOverride: true`; an override books `failedStandRisk` and the stand can fail.
- **Negative regression:** passing `forecastMinC: 25` on that day cannot clear the gate; a warm seeded forecast does not spuriously block planting; no cash moves on a rejected creation.

## PP4-12 — Medium: the 500 km service interval has no live caller in the standard ruleset

`MACHINE_SERVICE_DISTANCE_KM = 500` and `recordMachineDistanceKm` exist (`engine/machinery.ts:338,1375-1390`), but the only live call is inside `applyMachineOdometer(..., 'realism_v1')` (`engine/machinery-system.ts:304-306,980-986`). `machineServiceOverdue` checks hours only (`machinery.ts:405-408`), and the default ruleset is `standard` (`README.md:11-14`), so distance-based service never becomes due for the planter in the default game.

**Fix:** either call `recordMachineDistanceKm` from the shared machinery Night pass for every ruleset (use `SWITCH_TRAVEL_KMH`/worked hours as the standard proxy via `machineOdometerKm`, `machinery.ts:1362-1373`) and make `machineServiceOverdue` consider `MACHINE_SERVICE_DISTANCE_KM`, or explicitly scope the 500 km rule to `realism_v1` and document that the planter is hours-only in `standard`.

- **Positive regression:** in `standard`, accumulated distance reaches 500 km and `machineHoursUntilService`/status shows distance due; `runScheduledMaintenance` can clear it.
- **Negative regression:** a tractor-mounted implement with no distance seam keeps the hours-only behaviour; realism_v1 distances are not double-counted.

## PP4-13 — Medium: frozen/trafficability ground is gated at order creation, not at the Night wear pass

`createPlantingWorkOrder` refuses `!field.trafficable` with `FIELD_NOT_TRAFFICABLE` unless `trafficOverride` (`:532-534`), and the Night pass prices frozen/forced work through `weatherWearMultiplier` (`engine/machinery.ts:95-118`) using `workWeatherContext` (`engine/machinery-system.ts:97-139`). But the machinery Night pass itself never re-checks `isTrafficable` and gives no frost-ground refusal; `weatherWearMultiplier` uses `temperatureC < 2` purely as a wear multiplier, so a field that freezes after a valid order was created is worked with ×1.6 wear rather than paused. The documented frost-pocket and stone-class facts reach observation (`engine/observe.ts:512-558`) but not a live work gate.

**Fix:** in `createMachinerySystem.run` (`engine/machinery-system.ts:159-260`), before applying wear, resolve `soilTrafficabilityReason(field.soil)` for the operating order's field and, when the reason is `frozen` and `trafficOverride` is false, pause the order with `pauseWorkOrder(order,'operator','frozen_ground',...)` and emit a `FROZEN_GROUND` notice with `enablingTool: 'get_field_status'`; let `trafficOverride` continue with the priced ×1.6/×2.5 wear path.

- **Positive regression:** an order active into a freeze is paused with a specific reason and no wear that tick; with `trafficOverride` the pass proceeds and records `weatherWearDeltaPct`.
- **Negative regression:** a trafficable, frost-free seedbed is unaffected; a resumed order still honours 5 L fuel reserve and grounding gates.

## PP4-14 — Low: prompt-referenced `lat.md/seed-populations.md` does not exist

The prompt directs the auditor to `lat.md/seed-populations.md`, but no such file exists under `lat.md/`; the live population logic is `src/farmbench/catalog/seed-populations.ts` (`seedPopulationBandFor`, `seedPopulationForCrop`, `assertSeedPopulations`) and its documentation sits under `lat.md/catalog-domains.md`. This is documentation drift only; all source-linked behaviour (8 seeds/lb for potato, band 8,000–40,000 planted seeds/ac, `typical_final_stand_fraction: null`) is present.

**Fix:** if the prompt set is regenerated, point the seed-populations reference at `lat.md/catalog-domains.md` and `src/farmbench/catalog/seed-populations.ts`; no engine change is required.

- **Positive regression:** an auditor following the corrected reference finds the same band and no final-stand fraction for potato.
- **Negative regression:** no source symbol, catalog literal or NAV value changes as a result of the doc fix.

## PP4-15 — Low: yard-repair skill gate is bypassed by the `W-owner` default

`repair_machine` checks `found.skill < 0.5` only when a named non-owner worker was supplied (`tools/registry/machinery-repair.ts:94-115`); the owner default (`workerId` empty or `W-owner`) skips the skill check entirely (`:202-216`). Half-price yard repair is therefore always available to the owner, which may be intentional, but the advertised "skill ≥0.5 and 4 crew-hours" gate is not uniformly enforced.

**Fix:** decide the intended policy; if the owner is unskilled, add an owner-skill contribution via `routineOperatorSkill`/`workerSkillFactor` in `src/farmbench/tools/registry/machinery-repair.ts:202-216` and apply the same `INSUFFICIENT_SKILL` code; otherwise document the owner exemption in the tool description at `:37-38`.

- **Positive regression:** a named worker with skill 0.4 is refused `INSUFFICIENT_SKILL`; a 0.6 worker pays half cash plus 4 hours.
- **Negative regression:** dealer repairs are unaffected by the yard skill gate; a rejected yard quote consumes no spare-parts lot and posts no cash.

---

## What is source-verified as working (no finding)

These gates were traced to live callers and are **not** findings: single catalog entry + duplicate-ID check (`catalog/equipment.ts:164-197`); price triplet consumed as price/residual/lease (`tools/registry/machinery.ts:352-355,705-725`); used condition 58 / 2,000 h lowering `machineWorkRateFactor` and raising `breakdownHazard` (`machinery.ts:335,214-221,201-211`; `registry/machinery.ts:434-445`); once-only cash/asset posting and `assertStateInvariants` (`equipment-acquisition.ts:17-44`; `state/invariants.ts:699-700,795-903`; `tick.ts:103`); 28-day availability gate at activation (`machine-capability.ts:93-104`); power/capability configure check (`machinery.ts:463-524`); operator certification gate for hired hands (`registry-work-order-activation.ts:193-268`); mud ×2.5 / frozen ×1.6 / forced ×1.5 wear and cold-season wearFactor 2 vs 0.5 in season (`machinery.ts:79-91`; `machinery-system.ts:181,218`); grounding under 40 (`machinery.ts:401-403`); 100 h service countdown (`machinery.ts:151-172`); breakdown hazard with pause + `repair_machine` recovery alert (`machinery-system.ts:204-275`; `observe-alerts.ts:1499`); repair quote/downtime/express/yard paths and non-destructive rejections (`registry/machinery-repair.ts:29-296`); 8,500¢ lay-up charge and 8%/6-night cold-exposure caps (`machinery-system.ts:968,990-1119`; `machinery.ts:1011-1031`); 5 L fuel reserve and dry-tank pause (`machinery.ts:819,912-937`; `machinery-system.ts:253-288`); potato stand built from `populationFactor`, no generic 0.955 final-stand factor, and blight quality fed by persisted pressure (`crop-completion.ts:584,650`; `potato.json:39`; `crop-quality.ts:75-79`; `agronomy.ts:1003`); engine-derived resale/auction fees and once-only NAV (`machinery.ts:1107-1123,1195-1319`; `scoring.ts:461-571`).

No runtime success is claimed for any of the above — they are **source-verified** control flow, not re-probed dispatcher outcomes.
