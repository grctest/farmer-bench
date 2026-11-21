# Findings and fixes — integrated two-enterprise farmer (v2 re-analysis)

Severity-ranked. "Critical" = the agent cannot express or complete the loop through the public surface; "High" = the loop runs but a seam, arbitration path, or settlement is broken; "Medium" = correctness/legibility gaps that degrade agent decisions; "Low" = dead code or doc drift. Every v1 finding (IE-1..IE-14) is re-stated with its **current** status and fresh evidence; NEW findings start at IE-15. All citations were re-checked against current source; v1 line numbers were not reused.

---

## IE-2 — Critical — STILL-OPEN — Night automation effects discarded by the carry-over rebuild

**v1 claim.** Night automations clobbered every night. **Current status: still open (verified).**

**Evidence.** In `createSchedulerSystem.run` (`src/farmbench/engine/scheduler/index.ts:919-1015`), `working = automation.state` and `AUTOMATION_EXECUTED` notices are appended at `:928-952`. The night carry-over block then rebuilds from the **pre-automation** `state`: `const notices = [...state.notices]` (`:957`), `const workOrders = state.workOrders.map(...)` (`:959`), `working = { ...state, workOrders, notices }` (`:1015`). Automation notices, proposed `irrigate` orders, and asset effects from `runNightAutomations` (`src/farmbench/engine/automation.ts`) are dropped because `state.pausedOrderCarryover?.enabled !== false` is the default (`:953-956`). `lat.md/scheduler.md#Standing night automations` and `lat.md/weather.md#Climate regimes` still claim these are applied.

**Fix.** Derive the carry-over block from `working` rather than `state` — `[...working.notices]`, `working.workOrders.map(...)`, `working = { ...working, workOrders, notices }` — preserving `extendedSystems.resumeTelemetry` from `working`. Add a regression test that an `irrigation_timer` rule yields a persisted `irrigate` order after a Night tick.

---

## IE-3 — Critical — STILL-OPEN — `beef_cow_calf` has no manure nutrient profile

**v1 claim.** Default cattle entry cannot return manure to soil. **Current status: still open (verified by source + probe).**

**Evidence.** `MANURE_PROFILE_BY_SPECIES` (`src/farmbench/engine/manure-application.ts:99-107`) still lists only `swine`, `feedlot`, `dairy_cow`, `layer`, `broiler`; `manureProfileIdForSpecies` returns `null` for `beef_cow_calf` (`:415-419`). Seed-1 probe (beef `H-002`, 10 kg): `apply_manure` → `UNSUPPORTED {"reason":"no provisional manure nutrient profile is available"}`, soil N unchanged (`62.66745071833845`). Same call on feedlot `H-003` → `OK`, soil N `62.66745071833845 → 62.66822099214474`. The cattle→soil seam is dead for beef cows.

**Fix.** Add `beef_cow_calf: 'beef_solid_feedlot'` to `MANURE_PROFILE_BY_SPECIES`, or a dedicated calibrated beef-cow profile in `MANURE_PROFILES`; cover in `tests/unit/runner/manure-application.test.ts`.

---

## IE-1 — Critical — FIXED — Provider-visible schemas now carry seam arguments

**v1 claim.** Exported schemas omitted required args (`apply_manure`, `manage_bees`, `manage_livestock`, `manage_manure`). **Current status: fixed (verified).**

**Evidence.** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-169`; used at `src/farmbench/tools/registry.ts:228,310`). The shared set now includes `site`, `inventoryLotId`, `quantityKg`, `colonyId`, `species`, `head`, `offerId`, `hiveCount`, `focus`, `unit`, `components`-adjacent keys; the inventory JSON includes `manureKg`, `applicationMethod`, `hoursToIncorporation`, `components`, `feedstockKg`. Seed-1 direct calls with these arguments succeeded. This is the Wave A fix recorded in `agent-readiness/implementation-status.md#Provider-facing schema fallbacks — fixed` and documented at `lat.md/tool-domains.md#Schema fallbacks`.

**Residual.** Some hand-written schemas remain closed by design; `lat.md/tool-domains.md#Schema fallbacks` notes the generated schemas are closed (`additionalProperties:false`). Any newly added handler arg must be added to the shared key set to stay callable.

---

## IE-4 — High — PARTIAL — capacity FIXED, enterprise identity/arbitration STILL-OPEN

**v1 claim.** No enterprise identity, fixed capacity, livestock work outside scheduler. **Current status: split — capacity half fixed, remainder open.**

**Evidence — FIXED half.** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:49-69`) derives `crew` from employed hands and `machines` from delivered, serviceable fleet; used in `runScheduler` (`src/farmbench/engine/scheduler/index.ts:260`) and validated in `createSession` (`src/farmbench/runner/dispatcher.ts:286-289`). Probe: `get_action_capacity` → `machines:10, schedulableMachines:10` (was fixed `1`). `lat.md/scheduler.md#Crew capacity caveat` now documents this; Wave B fix at `implementation-status.md#Capacity and work-order honesty — fixed`.

**Evidence — STILL-OPEN half.** `WorkOrderState`/`CreateWorkOrderInput` still have no `domain`/`enterpriseId` (`src/farmbench/engine/scheduler/work-orders.ts:230-288`); comparator remains strict priority → dueDay → createdTick → id (`:1043-1061`) with longest-wait rotation only inside the top class (`:1161-1177`). Livestock chores (`src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`) still mutate directly with no `createWorkOrder`, consuming zero capacity. `lat.md/scheduler.md:3` overstates "single mutation path."

**Fix (remainder).** Add `enterpriseId` and a domain-fair comparator in `work-orders.ts#sortWorkOrders`; route livestock chores through work orders or charge them against `CapacityResources`.

---

## IE-5 — High — STILL-OPEN — Forage→ration is a manual inventory lookup

**v1 claim.** No state-driven handoff; cover-day constant ~100x too small. **Current status: still open (verified).**

**Evidence.** `evaluateRation` is pure over `string[]` (`src/farmbench/engine/livestock-ration.ts:142`); `feedLivestock` requires explicit `inventoryLotId` and defaults `components` to `[lot.productId]` (`src/farmbench/tools/livestock/registry-livestock.ts:225-268`). `HAY_KG_PER_HEAD_DAY = 0.03` and `setForageBudget` notice-only (`src/farmbench/engine/forage.ts:73,531,578-582,622-629`). Probe confirmed the cut hay lot must be hand-picked for the feed call. `lat.md/crops.md#Forage enterprise` still claims the ordinary `hay` lot lets "existing ration paths consume it" — true only if the agent names the lot.

**Fix.** Add `homeGrownRationComponents(state)` and auto-select `L-FORAGE-*`/`L-PASTURE-*` lots in `feedLivestock`; carry `valueCents` into `feedReserveValueCents`; replace the 0.03 constant with catalog/species demand.

---

## IE-6 — High — FIXED (with cosmetic residual) — Honey grade reaches sale cash

**v1 claim.** Grade multiplier recorded but ignored at harvest and sale. **Current status: sale settlement fixed; harvest readout residual.**

**Evidence — FIXED.** `honeyQualityMultiplier(state)` derives the multiplier from each colony's `honeyGrade`/`priceMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:87-100`) and multiplies revenue at `:182-201,464-470`, reporting `honeyGradeMultiplier` in `data` (`:564-566`). `honeyGrade` returns A/B/C/processing multipliers 1/0.9/0.72/0.4 (`src/farmbench/engine/apiary-quality.ts:45-89`). Wave B premium fix at `implementation-status.md#Premiums and quality reach cash — fixed`; documented in `lat.md/enterprise-economics.md#Chains and sale paths`.

**Residual (Low).** Harvest still values the lot as `quantityLb × base_price` ignoring grade (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:123-124`), so NAV/readout disagrees with sale cash. Fix: price the harvest lot with the grade multiplier too.

---

## IE-7 — High — STILL-OPEN — Pollination weather, crop coverage, contract exclusivity

**v1 claim.** Binary rain switch, five crops, contract hives excluded. **Current status: still open (verified).**

**Evidence.** `forageWeatherFactor(precipMm)` returns `1` only when `precipMm === 0` (`src/farmbench/engine/bees.ts:339-347`); `agronomy.ts:596-605` passes real precipitation, so any rain forces the minimum factor. `REQUIRED_HIVES_PER_ACRE`/`CROP_SENSITIVITY` list five crops (`bees.ts:285-299`). `agronomy.ts:402-407` passes `rentedColonyIds` to `effectiveHives`, which skips them (`bees.ts:382-395`). Honey instead uses calibrated `forageIndex` — two inconsistent weather models. `fieldPestQuality` never reads bee state. `lat.md/livestock.md#Apiary` claims graded weather constraints without disclosing the gap.

**Fix.** Replace `forageWeatherFactor` with a graded function from temperature/wind/rain available at `agronomy.ts:592-604`; pass an empty exclusion set at `:407` or split rental/on-farm pools; add sensitivities for intended entomophilous crops.

---

## IE-8 — High — PARTIAL — crop sale FIXED, profitability/no-driver STILL-OPEN

**v1 claim.** Seed-1 loses 5.55M¢ and sells no crop. **Current status: split.**

**Evidence — FIXED half.** Crop sale now settles: default delivery enforcement is off (`src/farmbench/engine/market-system.ts:47-65`), the scripted driver calls `sell_spot` on graded lots (`src/farmbench/runner/scripted.ts:542-562`), and F2 records `soldCropLots:1, rejectedCropLots:0` across seeds (`implementation-status.md#F2 (partial) — Grain sale path`). The published baseline no longer carries a rejected-lot field (`docs/reference/scripted-year-baseline.json:16-24`).

**Evidence — STILL-OPEN half.** Seed 1 `profitCents: -5,549,834`, `profitable:false`; seeds 2/3 also negative (`docs/reference/scripted-year-baseline.json:16-44`). Only `noop_loop`/`scripted_farm_year` ship (`src/farmbench/cli/commands/run.ts`), and the script is crop+layer. Fixed-cost/yield calibration needs external data (`implementation-status.md#Remaining work...`, `lat.md/validity-evidence.md#Baselines`). No profitability floor in `scripts/check-reference-year.ts`.

**Fix.** Ship two-enterprise drivers with baselines; calibrate until one seed clears positive NAV once both sale paths settle.

---

## IE-9 — Medium — PARTIAL — cull lots FIXED, return-flow gaps STILL-OPEN

**v1 claim.** Compost cargo, mispriced cost, lot-less manure sale, unsellable feed/meat. **Current status: cull/meat lot half fixed; remainder open.**

**Evidence — FIXED.** `process_livestock` mints catalog-priced cull/carcass lots accepted by `sell_product` (`src/farmbench/tools/registry/animal-care.ts:738-774`); `sellLivestockProduct` applies withdrawal/quarantine gates and weight-graded pricing (`implementation-status.md#Caller-trusted money exploits — fixed`, `lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Evidence — STILL-OPEN.** `applyFinishedCompost` routes to a flat amendment and returns `feedstockKg × COMPOST_FINISHED_SHARE` while `applySoilAmendment` charges per acre (`src/farmbench/engine/manure-storage.ts:490-502`, `src/farmbench/engine/soil-amendments.ts`); `haulManure(sell=true)` credits cash with no lot; `NITROGEN_VOLATILIZATION_FRACTION` default vs calibrated incorporation loss; flat seeded `manureKg` (probe: first 500 kg call `INSUFFICIENT_INVENTORY` at 100 kg available); manure export has no lot. Feed lots (`hay`/`silage`, category `feed`) are rejected by both sale paths.

**Fix.** Compute compost nutrients from feedstock via `calculateManureNutrients` + `applyNutrients`; return actual ledger charge; append a lot on manure sale; align volatilization and seeded manure with calibrated rates; accept `category:'feed'` kg lots in a feed-sale tool.

---

## IE-10 — Medium — STILL-OPEN — Tick-order lag and stale trafficability

**v1 claim.** Trafficability consumed before produced; cross-domain work lags a tick. **Current status: still open (verified).**

**Evidence.** `field.trafficable` written by agronomy (`src/farmbench/engine/agronomy.ts:651-661,718`), scheduler (index 3) reads it at `src/farmbench/engine/scheduler/index.ts:340,472,776,818` before agronomy (index 4) in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-34`). Livestock(5)/apiary(6) run after agronomy(4), so pollination is read before the apiary system updates it.

**Fix.** Move the `trafficable` write into climate or re-derive `isTrafficable(field.soil)` in the scheduler; optionally reorder livestock/apiary ahead of agronomy behind a ruleset (golden hashes change).

---

## IE-11 — Medium — PARTIAL — recovery alerts added; resume/validation core still open

**v1 claim.** Dead resume machine, no-op forecast, uncalled domain validator, night-only invariants. **Current status: partial.**

**Evidence — FIXED.** Work-order recovery alerts added for machine breakdown/weather pauses (`src/farmbench/engine/observe.ts`, `lat.md/tools.md#Observations`; F4 in `implementation-status.md#Work-order recovery alerts (high, mitigated)`).

**Evidence — STILL-OPEN.** `autoResumeDecision`/`autoResumePlan` have no engine callers (`src/farmbench/engine/scheduler/carry-over.ts:330-395`, only re-exported in `src/farmbench/public/engine.ts:309-310`); `resumeWeatherPausedOrders` never calls `resumeConditionsMet`; auto-cancel uses literal `21` (`src/farmbench/engine/scheduler/index.ts:964`); `setResumeConditions` has no tool caller; `predictedClearTick(order, [])` always null; `assertDomainCapabilities` uncalled; validation is night-only (`src/farmbench/engine/facade.ts:263-265`, `src/farmbench/settings.ts`). All are listed in the brief's CURRENT still-open set.

**Fix.** Call the resume state machine from the resume path; use `AUTO_CANCEL_PAUSED_DAYS`; wire or remove `setResumeConditions`; pass a real forecast or drop the field; compose `assertDomainCapabilities`; enable per-tick validation for two-domain runs.

---

## IE-12 — Medium — PARTIAL — opportunities/deadlines added; legibility still open

**v1 claim.** No domain/capacity block, work-order view hides arbitration fields. **Current status: partial.**

**Evidence — FIXED.** Observation now publishes up to four opportunities with `id`/`tool`/`label`/`requires` (`src/farmbench/engine/observe.ts:343-349,841-848`) and adds state-backed deadlines on a 60-day horizon (`:920-922`); forage/manure/poultry/herd-work alerts are imported (`:95,99,104,108,697-708`). Wave A fix at `implementation-status.md#Observation and profit levers — fixed`.

**Evidence — STILL-OPEN.** `Observation` (`:353-425`) still has no `domains`/`capacity` block; `WorkOrderObservation` (`:200-208`) still omits `priority`, `dueDay`, `machineId`, `operatorId`, `acres`, domain; alert loop covers only `paused_weather`/`paused_operator`/`proposed` (`:642-648`).

**Fix.** Add `domains` and `capacity` blocks; extend `WorkOrderObservation` and alert branches as in stage 1.

---

## IE-13 — Medium — STILL-OPEN — Canonical opening still seeds a layer herd

**v1 claim.** "Exactly two" requires divesting the pre-seeded layer herd. **Current status: still open (verified).**

**Evidence.** `src/farmbench/engine/scenario.ts:113-126` seeds 60-head layer herd `H-001`; `:429` seeds `apiary: []`. Probe confirmed `get_herd_status` returns `H-001`. No divest-enterprise tool or two-enterprise opening exists.

**Fix.** Add a two-enterprise opening scenario in `src/farmbench/engine/state/opening-scenarios.ts` or a retire-enterprise tool, exposed via run config/CLI.

---

## IE-14 — Low — PARTIAL — crash class fixed, dead seams remain

**v1 claim.** Dead code, duplicate economies, doc drift. **Current status: partial.**

**Evidence — FIXED.** `uniqueNoticeId` dedup everywhere (`src/farmbench/core/ids.ts`), quality clamps, compost N via `applyNutrientFlux`, crop shrink quantization, forage rounding, `GENETICS_LEDGER_CAP 400` (`implementation-status.md#Third pass...`); `terminateIntercrop` now banks the per-cover N credit (`lat.md/crops.md#Intercropping and polyculture`).

**Evidence — STILL-OPEN.** `ForageLotRecord.depleted` never set true; two hay economies with different valuations; `storedQuantityInStructure`/`storedQuantityByUnit` ignore `productId` (`src/farmbench/engine/storage-logistics.ts:102-125`); `grazeCoverCrop` adds unvalued kg; zone-level `applyManureToZones` has no callers; doc claims in `lat.md/scheduler.md:3` and `lat.md/livestock.md#Apiary` still overstate behavior.

**Fix.** Consume/delete dead fields, unify hay valuation, add productId filters, wire or delete `applyManureToZones`, correct doc claims.

---

## IE-15 — Medium — NEW — `manage_livestock feed` commits a mutation but returns a failure code

**Discovery.** Seed-1 probe: `manage_livestock feed` on `H-001` (layer) with hay lot `L-PASTURE-0-1-5`, `quantityKg:100` → tool code `SPECIES_CROSS_USE` (dispatcher `ok:false`), yet the probe read back `feedReserveKg:100`, `feedReserveValueCents:1440`, and a persisted `feedLot.components`. The handler mutates state and then returns the feed hazard code as the tool code: `feedCode = hazard.code === null ? ... : hazard.code` and `return { state: next, code: feedCode, ... }` (`src/farmbench/tools/livestock/registry-livestock.ts:402-411`); `SPECIES_CROSS_USE` is set for a feed not on the species ration card (`src/farmbench/engine/livestock-ration.ts:264-274`; registered code at `src/farmbench/tools/tool-codes.ts:372`).

**Why it matters for this persona.** The seam is a hay→herd handoff. Feeding a species off its ration card will routinely produce this, and the agent sees a failure envelope for a committed, non-rolled-back mutation (the dispatcher records a failed call). A retrying agent double-feeds; a trusting agent believes the seam is broken. This compounds IE-5's manual-lookup problem.

**Fix.** Treat hazard codes as informational: return `OK` from `feedLivestock` and put `hazard.code`/`note`/health penalty inside `data` (mirroring how `record_ancillary_income` reports capped amounts with `OK`). Alternatively make the dispatcher roll back state on non-OK codes for this tool. Add a regression test asserting `feed` returns `OK` and `feedReserveKg` increases for an off-card but accepted feed, with the hazard in `data`.

---

## Cross-cutting still-open items (verified relevance to this scenario)

- `hoof_trim` herd-work sessions can be booked but never completed (`src/farmbench/engine/herd-work.ts:17`; routine husbandry offers the paid procedure instead) — partner-enterprise work dead end.
- `get_advice`/`executeCommand` intentionally unwired (no automatic ops-log entries from the dispatcher) — minor for this persona.
- `record_farm_plan` forbids re-filing for the year (variance cannot re-baseline after a pivot) — only relevant if the two-enterprise agent files a plan.
- `water-rights.ts` irrigation date check, `collect` productUnits pool, and co-op failure capital calls are **FIXED** (`productUnitsByProductId` in `src/farmbench/engine/state/herd-state.ts:121`, `resolveProductUnitDraw` in `src/farmbench/tools/livestock/registry-livestock.ts:163-183`, `src/farmbench/engine/coop-system.ts`); the "collect shares one pool" line in the shared brief is stale.

## Verification summary

- Read all non-test `lat.md/*.md` docs + root `README.md`; read `implementation-status.md`, `CHANGELOG.md`, and the v1 audit.
- Fixed-seed (`seed:'1'`) dispatcher probes: orientation tools, `buy_livestock` (feedlot + beef_cow_calf), `manage_bees establish/place`, `manage_pasture assign/cut`, `manage_livestock feed`, `apply_manure` (beef `UNSUPPORTED` / feedlot `OK`), `manage_manure`, `get_action_capacity`, inventory/lot inspection.
- Confirmed published seed-1 baseline and the current still-open calibration/profitability gap.
- No live model provider invoked. No files outside `agent-readiness-v2/integrated-two-enterprise-farmer/` modified.
