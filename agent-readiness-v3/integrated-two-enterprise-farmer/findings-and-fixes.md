# Findings and fixes — integrated two-enterprise farmer (v3 re-analysis)

Severity-ranked by **current actionability**: still-open High→Low items first, then verified-FIXED items (listed in their original severity order), then NEW findings. **Critical** = the agent cannot express or complete the two-enterprise loop through the public surface; **High** = the loop runs but a seam, arbitration path, or settlement is broken or unproven; **Medium** = correctness/legibility gaps that degrade agent decisions; **Low** = dead code, advisory, or doc drift. Every v1/v2 finding (IE-1..IE-15) is restated with its **current** status and freshly verified evidence; NEW findings start at IE-16. v1/v2 line numbers were not reused — all citations were re-checked against the current tree and seed-1 probes.

---

## IE-8 — High — STILL-OPEN — Reference still unprofitable; no two-enterprise driver or baseline

**v1/v2 claim.** Seed 1 loses ~5.5M¢ and sells no crop; no two-enterprise baseline. **Current status: still open (profitability half), crop-sale FIXED.**

**Evidence.** `docs/reference/scripted-year-baseline.json:14-44`: seed 1 opening NAV `26,586,000¢` → terminal `20,951,406¢`, `profitCents -5,634,594`, `profitable:false`; seeds 2/3 also negative (`-5,100,325`, `-4,928,778`). Only `noop_loop`/`scripted_farm_year` ship (`src/farmbench/cli/commands/run.ts:22-23`), and the scripted driver is crop + layer, not two enterprises. `scripts/check-reference-year.ts` verifies NAV/hash but enforces no profitability floor (`lat.md/validity-evidence.md#Baselines`). Crop sale itself is fixed: default delivery enforcement is off (`src/farmbench/engine/market-system.ts:47-65`) and the driver dries a wet lot and sells graded lots through `sell_spot` (`src/farmbench/runner/scripted.ts:571-594`).

**Fix.** Calibrate fixed costs/yields from external economic data; add two-enterprise drivers with published fixed-seed baselines exercising both sale paths; enforce a profitability floor only once a seed clears it. This is a data/product decision, not an arbitrary constant.

---

## IE-4 — High — PARTIAL — Capacity + arbitration FIXED; livestock chores still bypass the scheduler

**v1/v2 claim.** No enterprise identity, fixed capacity, no arbitration, livestock work outside scheduler. **Current status: first three FIXED, chores STILL-OPEN.**

**Evidence — FIXED.** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) derives slots and feeds `runScheduler` (`src/farmbench/engine/scheduler/index.ts:244`) and `get_action_capacity`. Seed-1 probe: `{ crew:1, machines:10, schedulableMachines:10 }`. `WorkOrderState`/`CreateWorkOrderInput` carry `domain`/`enterpriseId` (`src/farmbench/engine/scheduler/work-orders.ts:244-245,305-306,382-383`), and `sortWorkOrders` round-robins enterprise queues within each priority band (`:1085-1129`). Probe: `plant_field` → `WO-001:plant:dom=crop:ent=F-001:queued`. `lat.md/scheduler.md#Crew capacity caveat` documents this.

**Evidence — STILL-OPEN.** A source search for `createWorkOrder` in `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry/herd-work.ts`, and `src/farmbench/tools/registry/species-husbandry.ts` returns nothing: feeding, watering, care and herd-work mutate herd state directly with zero capacity cost, so fairness applies only among crop orders. `lat.md/scheduler.md:3` still overstates "single mutation path for field and livestock operations."

**Fix.** Route the main livestock chores through `createWorkOrder` with `domain:'livestock'`, `enterpriseId:<herdId>`, or charge a `choreHours` debit against the same `CapacityResources`; correct the doc claim.

---

## IE-10 — Medium — STILL-OPEN — One-tick cross-domain lag / stale trafficability

**v1/v2 claim.** Trafficability consumed before produced; livestock/apiary after agronomy. **Current status: still open (verified).**

**Evidence.** `field.trafficable` is written in agronomy (`src/farmbench/engine/agronomy.ts:679,746`) but read by the scheduler (`:385,524,828,870` in `src/farmbench/engine/scheduler/index.ts`) which is system index 3 before agronomy index 4 in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`). Livestock (5) and apiary (6) run after agronomy, so pollination/forage effects are read before the partner systems update them.

**Fix.** Re-derive `isTrafficable(field.soil)` inside the scheduler or move the write into climate; document the unavoidable one-tick lag otherwise. Reordering livestock/apiary ahead of agronomy changes golden hashes and needs a ruleset gate.

---

## IE-13 — Medium — STILL-OPEN — Canonical opening is not a clean two-enterprise start

**v1/v2 claim.** Opening pre-seeds a layer herd; "exactly two" requires divesting. **Current status: still open (verified).**

**Evidence.** `src/farmbench/engine/scenario.ts:113-126` seeds `H-001` layer, 60 head; `src/farmbench/engine/state/opening-scenarios.ts` offers only `standard` plus three seed-varied variants, no two-enterprise opening and no divest tool. Seed-1 probe confirmed `get_herd_status` → `H-001:layer:60`.

**Fix.** Add a `two_enterprise` opening (one field + one partner herd, no layers) to `opening-scenarios.ts` and expose via run config, or add a `retire_enterprise` tool that releases the herd's ledger/NAV cleanly.

---

## IE-9 — Medium — PARTIAL — Compost/haul/manure-sale residuals

**v1/v2 claim.** Compost cargo, mispriced cost, lot-less manure sale, flat manure seeding, unsellable feed. **Current status: most sub-items FIXED, three residuals.**

**Evidence — FIXED.** `applyFinishedCompost` routes through `applySoilAmendment` **and** computes N/P/K via `calculateManureNutrients` + `applyNutrients`, returning the actual ledger charge (`src/farmbench/engine/manure-storage.ts:513-562`). `dailyManureKg` uses calibrated `manureForDays` (`:217-221`). `process_livestock` mints cull/carcass lots (`src/farmbench/tools/registry/animal-care.ts:761-768`). A dedicated `sell_forage` tool is now exposed (seed-1 `listTools()` probe).

**Evidence — STILL-OPEN.** `haulManure(sell=true)` credits cash directly with no lot (`src/farmbench/engine/manure-storage.ts:330`). Feed-category kg lots are not accepted by `sellLivestockProduct`; agents must use `sell_forage`. Compost nutrient basis hardcodes `speciesId:'beef_cow_calf'` (`:530`) regardless of feedstock species (NEW IE-19).

**Fix.** Append a manure lot on sale and route through sale accounting; document `sell_forage` as the feed outlet; carry feedstock species on the windrow.

---

## IE-11 — Medium — PARTIAL — Resume/validator/forecast fixed; applied-resume and validation gating remain

**v1/v2 claim.** Dead resume machine, no-op forecast, uncalled domain validator, night-only invariants. **Current status: most FIXED, two residuals.**

**Evidence — FIXED.** `autoResumePlan` is called in the Night scheduler block (`src/farmbench/engine/scheduler/index.ts:1089-1095`); `setResumeConditions` has a tool caller (`src/farmbench/tools/registry/scheduler.ts:962`); `predictedClearTick` receives `resumeForecastForOrder` (`:196`); auto-cancel uses `AUTO_CANCEL_PAUSED_DAYS` (`scheduler/index.ts:1023`); `assertDomainCapabilities` is composed into `createRun`/`restoreRun` (`src/farmbench/engine/facade.ts:155,211`). `manage_herd_work trim` now completes hoof-trim sessions (`src/farmbench/tools/registry/herd-work.ts:78-80`).

**Evidence — STILL-OPEN.** `autoResumePlan` decisions are only counted into telemetry, not applied to the persisted `workOrders` (`scheduler/index.ts:1089-1114`) — NEW IE-17. Full invariant validation is gated `validateAlways || phase === 'night'` (`src/farmbench/engine/facade.ts:268`), with `validateAlways` opt-in via env (`src/farmbench/settings.ts:159`) — NEW IE-18.

**Fix.** Apply resume decisions to work orders; enable per-tick validation for two-domain runs from run config.

---

## IE-14 — Low — PARTIAL — Dead code and doc drift

**v1/v2 claim.** Dead fields, dual hay economies, productId-blind storage, dead zone manure. **Current status: partial.**

**Evidence — FIXED.** `ForageLotRecord.depleted` is now set on consumption (`src/farmbench/engine/forage.ts:353`); unique notice ids, quality clamps, compost N via `applyNutrientFlux`, and `GENETICS_LEDGER_CAP` landed (`lat.md/agent-readiness.md#Post-v2 remediation pass`).

**Evidence — STILL-OPEN.** `storedQuantityInStructure`/`storedQuantityByUnit` ignore `productId` (`src/farmbench/engine/storage-logistics.ts:102-125`); `applyManureToZones` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:866`) has no production caller; `lat.md/scheduler.md:3` and parts of `lat.md/livestock.md#Apiary` overstate behavior.

**Fix.** Add productId filters, wire or delete the zone-manure helper, correct doc claims.

---

## IE-1 — Critical — FIXED — Provider-visible schemas carry seam arguments

**v1/v2 claim.** Exported schemas omitted required seam args. **Current status: fixed (verified).**

**Evidence.** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into generated schemas (`src/farmbench/tools/input-schema-fallbacks.ts`), including `site`, `inventoryLotId`, `quantityKg`, `colonyId`, `species`, `head`, `offerId`, `hiveCount`, `fieldId`, `lotId`, `manureKg`, `applicationMethod`. Seed-1 `listTools()` showed these keys on `manage_bees`, `manage_forage`, `manage_pasture`, `buy_livestock`, `manage_livestock`, `apply_manure`, `manage_manure`, `sell_spot`, `sell_product`, `sell_forage`. Direct `invokeTool` calls with these args succeeded (manure, feed, bees, plant_field). Documented at `lat.md/tool-domains.md#Schema fallbacks`.

**Residual.** Hand-written closed schemas stay closed by design; any new handler arg must be added to the shared key set.

---

## IE-2 — Critical — FIXED — Night automation survives the carry-over rebuild

**v1/v2 claim.** Night automations clobbered every night. **Current status: fixed (verified).**

**Evidence.** `createSchedulerSystem.run` runs `runNightAutomations` first (`src/farmbench/engine/scheduler/index.ts:980-1004`) and the Night carry-over block now rebuilds from `working`: `[...working.notices]` (`:1009`), `working.workOrders.map(...)` (`:1015`), `working = { ...working, workOrders, notices }` (`:1084`), preserving `resumeTelemetry` from `working` (`:1101-1114`). `lat.md/scheduler.md#Standing night automations` and `lat.md/weather.md#Climate regimes` now match.

**Fix (already applied).** None; regression test recommended: assert an `irrigation_timer` rule yields a persisted `irrigate` order after a Night tick.

---

## IE-3 — Critical — FIXED — Beef manure reaches soil

**v1/v2 claim.** `beef_cow_calf` had no manure nutrient profile → cattle→soil seam dead. **Current status: fixed (verified by source + probe).**

**Evidence.** `MANURE_PROFILE_BY_SPECIES` now maps `beef_cow_calf` and `feedlot` to `beef_solid_feedlot` (`src/farmbench/engine/manure-application.ts:99-108`); `apply_manure` calls `calculateManureNutrients` (`:353-370`). Seed-1 probe: `apply_manure` on `H-002` (feedlot) and `H-003` (beef_cow_calf) both returned `OK`, created `MANURE-*` records, and raised soil N on `F-001` from `52.5 → 81.7569 → 81.7573`. The profile is defined at `:45-51,76-82`.

**Fix (already applied).** None.

---

## IE-5 — High — FIXED — Forage→ration is state-driven

**v1/v2 claim.** Manual inventory lookup; cover constant ~100× too small. **Current status: fixed (verified by source + probe).**

**Evidence.** `homeGrownRationComponents` (`src/farmbench/engine/livestock-ration.ts:137-148`) is auto-selected in `feedLivestock` when `inventoryLotId` is omitted (`src/farmbench/tools/livestock/registry-livestock.ts:275-282`). `forageCoverDays` divides available forage by per-species `dailyForageAllowanceKgPerHead` (`src/farmbench/engine/forage.ts:657-666`; `src/farmbench/engine/livestock-nutrition.ts:32-41`). Seed-1 probe: `manage_pasture cut forage=hay` → `L-PASTURE-0-1-5` (48,000 kg); `manage_livestock feed` with no lot id → `OK`, `feedReserveKg 0 → 50`, `feedReserveValueCents 900`.

**Fix (already applied).** None.

---

## IE-6 — High — FIXED — Honey grade settles to cash

**v1/v2 claim.** Grade multiplier recorded but ignored at harvest and sale. **Current status: fixed (verified by source + probe).**

**Evidence.** `harvestApiaryHoney` prices the lot with `lotGradeMultiplier` and persists `grade` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:124-125,181,259-266,294-295`); sale applies `honeyQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:110,225`). Seed-1 probe (day 151): harvest → `HNY-0-151-evening-338`, grade `A`, `valueCents 8000`; `sell_product` → `revenueCents 8000`, `netRevenueCents 7980`, `honeyGradeMultiplier:1`.

**Fix (already applied).** None.

---

## IE-7 — High — FIXED — Pollination weather, crop coverage, contract hives

**v1/v2 claim.** Binary rain switch, five crops, contract hives excluded from on-farm yield. **Current status: fixed (verified).**

**Evidence.** `forageWeatherFactor` is graded over temperature/rain/wind (`src/farmbench/engine/bees.ts:437-461`); `pollinationForageWeather` mirrors it in agronomy (`src/farmbench/engine/agronomy.ts:102-116`); 15 crops are listed in `REQUIRED_HIVES_PER_ACRE`/`CROP_SENSITIVITY` (`src/farmbench/engine/bees.ts:344-378`). Agronomy passes no exclusion set to `effectiveHives` (`:426`), so contract hives now count on-farm. Pure-function probe: dry `1.0`, rainy/windy `0.226`; canola 0 hives `0.895` vs 20 hives `1.105`.

**Residual.** Contract-exclusivity side effect is NEW IE-16.

---

## IE-12 — Medium — FIXED — Observation legible for two domains

**v1/v2 claim.** No domain/capacity block; work-order view hid arbitration fields. **Current status: fixed (verified).**

**Evidence.** `Observation` has `domains` and `capacity` (`src/farmbench/engine/observe.ts:450-459`), populated from `activeDomains` / `domainCapabilityMap` (`:1150,1777`). `WorkOrderObservation` includes `priority`, `dueDay`, `machineId`, `operatorId`, `acres` (`:269-281,834-845`). Seed-1 probe: `domains ["farm","livestock","apiary","bees","machinery","storage"]`, `capacity { machineSlots:10, crewSlots:1 }`.

**Fix (already applied).** None.

---

## IE-15 — Medium — FIXED — `manage_livestock feed` commits cleanly

**v1/v2 claim (NEW in v2).** Handler mutates state then returns a hazard code as the tool result, producing a failure envelope for a committed mutation. **Current status: fixed (verified).**

**Evidence.** `feedLivestock` now returns `code:'OK'` and places `feedHazardCode`, `hazard` and `hazardNote` in `data` (`src/farmbench/tools/livestock/registry-livestock.ts:495-536`). Seed-1 probe: feed with no lot id → `OK`, `feedReserveKg 0 → 50`.

**Fix (already applied).** None.

---

## NEW findings

### IE-16 — Medium — NEW — Contracted hives no longer reserved from owner-field pollination

**Discovery.** `activePollinationContractColonyIds` (`src/farmbench/engine/bees.ts:464-480`) and `isColonyReservedForPollination` (`:483`) exist, and the apiary system uses the former to identify rented colonies (`:620`). But agronomy calls `effectiveHives(state.apiary)` with the default empty exclusion set (`src/farmbench/engine/agronomy.ts:426`), so a colony committed to a paid pollination contract still contributes to the owner's crop yield. This is the direct consequence of the v2 IE-7 fix (which removed the old `rentedColonyIds` exclusion).

**Why it matters.** A two-enterprise bee-and-crop agent can sell a pollination contract and still harvest the yield benefit from the same hives; there is no double-count guard or claim ledger. If the intent is exclusivity, the contract premium is overpaid; if the intent is stackable service, it should be explicit.

**Fix.** Decide and document the policy: either pass `activePollinationContractColonyIds(...)` to `effectiveHives` in `agronomy.ts:426`, or add a per-colony `pollinationClaim` record that caps credited coverage across contract and on-farm use.

### IE-17 — Low — NEW — `autoResumePlan` decisions counted but not applied

**Discovery.** The Night block computes `resumePlan = autoResumePlan(workOrders, ...)` and `plannedResumes` (`src/farmbench/engine/scheduler/index.ts:1089-1098`) but only records the count into `resumeTelemetry` (`:1099-1114`); the `workOrders` written back at `:1084` are the carry-over-mapped orders, not the plan's resumed orders. `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330-395`) is therefore still not effectful.

**Fix.** Apply each `decision.action === 'resume'` to the corresponding work order (status/machineId/operatorId) before the `working = { ...working, workOrders }` write, or remove the misleading telemetry.

### IE-18 — Low — NEW — Per-tick validation night-only by default

**Discovery.** `src/farmbench/engine/facade.ts:268` gates validation as `run.validateAlways === true || run.state.clock.phase === 'night'`; `validateAlways` is set only when `FARMBENCH_VALIDATE=always` (`src/farmbench/settings.ts:159`). Dual-domain interactive phases therefore run without the full invariant gate.

**Fix.** Derive `validateAlways` from run config for multi-domain runs (or always enable it for two-enterprise scenarios), and add a regression probe that a mid-day cross-domain mutation is validated.

### IE-19 — Low — NEW — Compost nutrient credit hardcodes beef species

**Discovery.** `applyFinishedCompost` derives nutrients with `speciesId:'beef_cow_calf'` (`src/farmbench/engine/manure-storage.ts:530`) regardless of the windrow's feedstock herd. A bee/crop or layer/compost loop gets a beef nutrient basis.

**Fix.** Store `speciesId` on the windrow at `pile` time and pass it to `calculateManureNutrients` at `:530`.

---

## Cross-cutting notes (verified relevance to this scenario)

- `hoof_trim` sessions now complete via `manage_herd_work action='trim'` (`src/farmbench/tools/registry/herd-work.ts:78-80`; `src/farmbench/engine/herd-work.ts:205-225`) — the v2 partner-work dead end is closed.
- `collect` product units and co-op night capital calls are fixed (`productUnitsByProductId` in `src/farmbench/engine/state/herd-state.ts:121`; `resolveProductUnitDraw` in `src/farmbench/tools/livestock/registry-livestock.ts:206`); the stale "collect shares one pool" line in the shared brief does not apply.
- `get_advice`/`executeCommand` remain intentionally unwired, and `record_farm_plan` forbids re-filing for the year — minor for this persona unless it files a plan.
- Profitability floors, perennial years-to-bearing vs the 365-day horizon, and fish price/catalog data remain open by design/external data across the whole benchmark (`lat.md/agent-readiness.md#Final remediation pass`).

## Verification summary

- Read all non-test `lat.md/*.md` docs + root `README.md`; excluded tests/cache/plans/deferred. Read v1 and v2 audit folders for context only.
- Seed-1 dispatcher probes: orientation (`get_field_status`, `get_herd_status`, `get_apiary_quality`, `get_profit_levers`, `get_action_capacity`, `get_observation`), `buy_livestock` (feedlot + beef_cow_calf), `manage_bees establish/place`, `manage_pasture assign/cut`, `manage_livestock feed` home-grown auto-select, `apply_manure` (feedlot and beef → soil N), `plant_field` work-order tagging, `listTools()` schema keys, pollination pure-function math, honey harvest→sale after nectar season.
- Published baseline confirmed at `docs/reference/scripted-year-baseline.json`; no live model provider invoked; no files outside `agent-readiness-v3/integrated-two-enterprise-farmer/` modified.
