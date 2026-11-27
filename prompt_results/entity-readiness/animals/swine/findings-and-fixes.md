# Findings and fixes — swine (`swine`)

All findings are `source-verified` from current `/workspace/farmer-bench/src` and catalog JSON. No runtime probe was executed. Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localised schema/document/helper drift.

| ID | Severity | Title |
|---|---|---|
| SW-01 | High | 100-head cap skipped whenever a housing is named; 8-sow cap has no implementation |
| SW-02 | High | ASF/PRRS 30-day trace-back lock is caller-controlled; 3-mile standstill radius has no consumer |
| SW-03 | High | 160-day farrowing interval, 0.4 replacement rate and 900-day sow lifespan are advisory only; no swine cull class |
| SW-04 | High | Unweighed purchased herd settles carcass deliveries at zero payout |
| SW-05 | High | Ration/heat penalties suppressed for an "unmanaged" herd |
| SW-06 | Medium | `housingId` absent from the provider-facing `buy_livestock` schema |
| SW-07 | Medium | Ventilation and density are absent from thermal outcome; water intervention does not change heat intake |
| SW-08 | Medium | Caller `gestationDays` forges the parturition due date |
| SW-09 | Medium | Bought swine have no age stamp; breeding readiness assumes maturity |
| SW-10 | Medium | Caller-controlled `costCents` / `hours` in `manage_water` |
| SW-11 | Medium | Husbandry chores charge cash but never bind qualified worker capacity |
| SW-12 | Medium | `ANIMAL_IDS` anchor absent; catalog feed list names `layer-ration` where the ration card requires `fodder-roots` |
| SW-13 | Low | `advanceReproduction` (sow eligibility + litter) has zero live callers |
| SW-14 | Low | `REBREEDING_WAIT_DAYS.sow = 21` vs `REPRODUCTION_CURVES.sow.voluntaryWaitDays = 5` |
| SW-15 | Low | Manure handling labour explicitly unmodelled; 114 vs 115-day gestation drift |

---

## SW-01 (High) — 100-head cap skipped with a housing; 8-sow cap unimplemented

**Evidence (source-verified).** `tools/livestock/registry-livestock-sales.ts#buyLivestock:1156-1191`: `const cap = HERD_CAPACITY_CAPS[speciesId] ?? 100` (`:1156`, `swine: 100` at `:1050`), but the species cap is checked only in the `else if (currentHead + head > cap)` branch (`:1185-1191`). When `housingStruct !== undefined`, the code calls `checkHousingCapacity(housingStruct, assigned, head)` (`:1164-1184`) and returns before the species cap check. `engine/livestock-constants.ts#HERD_HOUSING_CAPS.swine = 100` (`:13`) is used only as a density penalty in `livestock-tick.ts:747-750`. Catalog facilities `design_head_capacity` 1000/2400/3500 (`animals.json:169-203`) are consumed only by `manure-management.ts:315,322`; `tools/registry/housing.ts:152-201` accepts any positive caller `capacityHead`. The `0-8 sows` limit is catalog prose (`animals.json:97`); grep over `src/` for `sows|sowCount|maxSows` finds no implementation.

**Impact.** A cash-rich agent can field >100 (or >8-sow-equivalent) swine; the published capacity and every dependent density/welfare constant are bypassed. Not a money mint (cash is debited) but a caller-reachable compliance/capacity hole.

**Exact fix.** In `buyLivestock`, make the species cap unconditional: after resolving `housingStruct` and computing `currentHead`, check `if (currentHead + head > cap) return HOUSING_CAP_EXCEEDED` **before** the facility `checkHousingCapacity` branch. Add a persistent sow counter (e.g. `herd.sowHead`) derived from `breedingSpecies`/purchase role and clamp `sowHead <= 8` in `buyLivestock` and in `assertLivestock` (`engine/state/invariants-livestock.ts:262`). Remove or lower the misleading `design_head_capacity` values if they are not binding.

**Positive regression.** Seed 3, `buy_livestock species=swine head=100` succeeds; a second `head=1` is rejected `HOUSING_CAP_EXCEEDED` both with and without a `housingId`; `buy_livestock species=swine head=9` with sow role is rejected by the 8-sow guard.

**Negative regression.** Caller supplies a housing with `capacityHead: 100000`: purchase is still capped at 100; caller `sows: 999` is ignored and the guard uses persisted `herd.sowHead`.

---

## SW-02 (High) — Caller-controlled ASF/PRRS standstill; 3-mile radius unwired

**Evidence (source-verified).** `tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup:365-379` calls `orderStandstill(herd, { pathogen, standstillDays: numberArg(input, 'standstillDays', 30), severity: numberArg(input,'severity',0.6) })`. `engine/livestock-reportable.ts#orderStandstill:114-117` computes `Math.max(1, Math.floor(input.standstillDays ?? standstillDaysFor(input.pathogen)))`, so an explicit `standstillDays: 0/1` overrides the calibrated 30-day `traceBackLockDays` (`calibrated-livestock.ts:386`) with a floor of 1 day. `CALIBRATED_DISEASE_RESPONSE.asfSwine.standstillMiles = 3` (`:385`) has no consumer anywhere in `src/` (grep). The default path is correct: `standstillDaysFor` uses `traceBackLockDays` for `asf`/`prrs` (`livestock-reportable.ts:78-82`), the disease state persists and `advanceHerdDisease:150-167` decrements days, and `livestockSaleGate:281-290` blocks movement/sale while quarantined.

**Impact.** An agent can self-shorten a reportable-disease lock from 30 days to 1 day, undermining the major compliance gate; the advertised 3-mile geographic standstill is a published number with no effect.

**Exact fix.** In `orderStandstill`, ignore caller `standstillDays`: derive it solely from `standstillDaysFor(input.pathogen)` for reportable pathogens (allow a caller override only for non-reportable/natural pathogens, and echo ignored values in `data.ignoredArgs`). In `reportDiseaseFollowup`, stop forwarding `numberArg(input,'standstillDays',30)`. Add a persisted standstill radius from `asfSwine.standstillMiles` (e.g. on `herd.disease.standstillRadiusMiles`) and consume it in `livestockSaleGate`/movement certificate checks for premises inside the radius.

**Positive regression.** `report_disease pathogen=asf standstillDays=0` results in `herd.disease.daysRemaining = 30`, `standstill_status` reports 30, and a sale is blocked for 30 Night decrements. A premises within 3 miles is blocked until the radius clears.

**Negative regression.** A non-reportable pathogen cannot be promoted to reportable by `standstillDays: 999` or `severity: 1`; the caller value appears in `ignoredArgs` and the lock is 0/notifiable-false.

---

## SW-03 (High) — 160-day interval / 0.4 replacement / 900-day lifespan advisory; no swine cull class

**Evidence (source-verified).** `engine/livestock-growth.ts#REPRODUCTION_CURVES.sow:373-378` has `targetCalvingIntervalDays: 160` and `SPECIES_GROWTH_CURVES.swine:64-75` has `replacementRate: 0.4`, `lifespanDays: 900`. Grep shows `targetCalvingIntervalDays` for sow has no consumer outside its definition (only the dairy path in `dairy-operations.ts` uses that field); `replacementRate` is read only by `projectAgeStructure:464-495` from the *caller* argument, and `lifespanDays` is used only as the mature-weight asymptote in `weightAtAgeKg:157-165`. `engine/livestock-cohorts.ts#cullClassForHerd:1242-1295` returns only `open_cow | spent_hen | lame_ewe | prime`; a 900-day, condition-3, bred sow falls into the generic `open ? open_cow : prime` branch and stays `prime`. `REBREEDING_WAIT_DAYS.sow = 21` (`dairy-operations.ts:644-651`) is measured from `daysSinceBirth`, not farrowing, so a late rebreeding forfeits no litter.

**Impact.** The advertised farrowing cadence, replacement policy and lifespan cull never change state, price or NAV; a second farrow-to-finish cycle has no enforceable 160-day boundary.

**Exact fix.** Add a `StateCullClass` value `aged_sow` (or `cull_sow`); in `cullClassForHerd`, for `speciesId === 'swine'`, derive `cullClass` from persisted `daysSinceBirth >= SPECIES_GROWTH_CURVES.swine.lifespanDays`, `conditionScore <= 2`, `healthPct < 75` or `breeding.status === 'open'` past a state-derived days-open floor; compute `monthsLate` from age beyond 900 days. Enforce the 160-day interval in `breedLivestock` (`registry-livestock-husbandry.ts:260-280`) by checking days since last farrowing (persist `lastFarrowingDay`/`yearIndex`) against `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays`, and consume `replacementRate` in the cull/replace decision rather than only in `projectAgeStructure`.

**Positive regression.** Seed 3, advance a sow herd past `daysSinceBirth = 900` with condition 3: `cullQuoteForHerd` reports `aged_sow` with bounded `monthsLate`, `manage_livestock action:sell`/`send_to_processing` pays a distinct cull grade below market pork, and breeding before 160 days since last farrowing is refused `REBREEDING_TOO_SOON`.

**Negative regression.** Caller `cullClass: 'prime'`, `ageDays: 100`, `replacementRate: 0` cannot downgrade an aged sow; state values win. A bred 200-day sow in good condition remains `prime`.

---

## SW-04 (High) — Zero-value carcass delivery on an unweighed herd

**Evidence (source-verified).** `tools/registry/markets.ts#send_to_processing:1070`: `const avgWeightKg = herd.avgWeightKg ?? animalSpec?.weight_kg ?? 0;` — no animal in `catalog/data/animals/animals.json` has `weight_kg`. `engine/livestock-processing.ts#processorWeightBounds:158-183` with `catalogWeight === undefined` and `fallbackWeightKg = 0` yields `minWeightKg = maxWeightKg = 0`, so `processorDeliveryAcceptance:623-665` accepts `avgWeightKg = 0` (no under/overweight reason). Payout at `markets.ts:1079-1081` is `Math.round(weightLb * 0.74 * priceFor('pork'))` = 0. `buyLivestock` never sets `avgWeightKg` (`registry-livestock-sales.ts:1299-1328`) and the opening scenario has no swine herd (`scenario.ts:145`). Caller `avgWeightKg`/`weightKg` are ignored (`:1104-1107`). Weighing lives in the optional `manage_herd_work` seam (`herd-work.ts#runWeighSession`).

**Impact.** The 140 kg endpoint and 75¢/lb × 74% dressing never apply to a bought herd unless the optional weigh tool is used; a carcass receivable of zero is settled and the head/value write-down still occurs.

**Exact fix.** In `send_to_processing`, reject when `avgWeightKg <= 0` with `VALIDATION_ERROR` + `enablingTool: 'manage_herd_work action:run_weigh_session'`, or fall back to `DEFAULT_CULL_WEIGHT_KG[speciesId]` / a catalog `weight_kg` for market species (do not accept a caller weight). In `processorWeightBounds`, treat a zero fallback as "unknown" and return a nonzero band from `DEFAULT_CULL_WEIGHT_KG`; persist the chosen basis on the receivable.

**Positive regression.** Buy 10 swine, run a weigh session to 140 kg, `send_to_processing species=swine headCount=10`: payout = round(140×2.20462×0.74×75)¢ per head, a positive receivable posts, and head is removed once.

**Negative regression.** Same herd before weighing: call returns a rejection naming `manage_herd_work`, no receivable and no head write-down; caller `avgWeightKg: 99999` is ignored.

---

## SW-05 (High) — Ration/heat penalties suppressed for an unmanaged herd

**Evidence (source-verified).** `engine/livestock-husbandry.ts#herdDiscipline:173-180`: `if (!herdUnderManagement(herd) && !newborn && !calvedSwine) return quiet;` with `quiet.gainMultiplier = 1`, `healthPenalty = 0`, `mortalityRate = 0`. `evaluateRation` completeness at `:203-218` is inside that block, and `heatIntakeFactor` at `:410-427` is inside it too. A herd with reserves but no `feedLot`/care seam (the default purchased herd: `buyLivestock` sets reserves but no `feedLot`) gets no soy-deficiency or 38 °C heat penalty; only `newborn`/`calvedSwine` bypass the gate.

**Impact.** The "grew corn, forgot soy" trap and heat-wave mortality are not consequences of the agent's ration unless it also writes the management seam; bad practice can be costless.

**Exact fix.** Remove the early `quiet` return for herds that have a species ration card and positive head, or make `herdUnderManagement` default true for detail modes / for any herd with feed or water reserves. Keep `quiet` only for genuinely absent management *and* benign weather (e.g. `tMaxC < 32` and no feedLot signals), and publish a `UNMANAGED_RATION` notice naming `manage_livestock action:feed`.

**Positive regression.** Buy 20 swine, fill only cattle-grain (no soy-meal), advance a hot day: `herdDiscipline` reports `missing soy-meal`, `gainMultiplier <= 0.7`, and a Night `HUSBANDRY_DISCIPLINE` notice; average weight and NAV are lower than a complete-ration control.

**Negative regression.** A complete four-component ration at 22 °C keeps `gainMultiplier = 1` and emits no deficit notice; caller `rationComplete: true` cannot bypass the engine check.

---

## SW-06 (Medium) — `housingId` absent from provider-facing `buy_livestock` schema

**Evidence (source-verified).** `tools/livestock/livestock.ts:24-34` registers `buy_livestock` with no `inputSchema`; `registry.ts#fallbackInputSchema:243-256` builds a closed schema from `fallbackArgKeysFor`. `TOOL_ARG_KEYS_BY_NAME['buy_livestock']` (in `input-schema-fallbacks.json`) contains `herd_id`, `animal_id`, etc. but not `housingId`; `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:9125+`) adds `housing` but not `housingId`. `fallbackArgKeysFor` (`:276`) merges only those two plus V6 livestock keys. The handler reads `housingId` (`registry-livestock-sales.ts:1160-1166`). Dispatch validation uses the broad open `validationInputSchema` (`registry.ts:411`, `tool-validation.ts:54`), so `housingId` validates at dispatch but is invisible/rejected at the provider schema boundary.

**Impact.** Facility siting — a core part of the persona — is unreachable from a native provider tool call even though the handler supports it.

**Exact fix.** Add `housingId` and `facilityId` to `COMMON_TOOL_ARG_KEYS` (or specifically to `TOOL_ARG_KEYS_BY_NAME['buy_livestock']`) in `tools/input-schema-fallbacks.ts` and regenerate `input-schema-fallbacks.json`; add an explicit `inputSchema` to `buy_livestock` declaring species/head/housing/housingId as required alternatives. Keep the dispatch schema in parity.

**Positive regression.** Provider schema for `buy_livestock` lists `housingId`; a call `{speciesId:'swine', head:20, housingId:'facility_swine_finisher_small'}` validates and the herd persists that `housingId`.

**Negative regression.** A bogus `housingId` still returns `HOUSING_NOT_FOUND` from the handler, not an Ajv schema error; an unknown key like `facilityIdBogus` is rejected by the closed schema.

---

## SW-07 (Medium) — Ventilation/density absent from thermal outcome

**Evidence (source-verified).** `engine/livestock-ration.ts#heatIntakeFactor:727-731` signature is `(tMaxC: number)`; its only live caller passes `weather.tMaxC` (`livestock-husbandry.ts:411`). `engine/livestock-tick.ts#thermalReserveForHerd:163-223` uses `thermalBandsForDay`, `coldStressIndex(tMinC, windMs)`, `herd.shelterKind` and `mitigateThermalLoad`; there is no ventilation or density argument. Water touches only reserve quantities and `waterQuality.frozenFraction` (`:237-245`). Ventilation exists as `buy_automation asset:ventilation_controller` (`automation-assets.ts:18,89`, `automation-effects.ts:268,460`), not as a per-herd thermal lever. Density affects disease risk and condition via `densityRatio` (`livestock-tick.ts:748-763`), not heat intake.

**Impact.** The "ventilation matched to stocking density" and "water outage in a heat wave" levers do not change the thermal term in the same tick, so the agent cannot act on heat except via `shelterKind`.

**Exact fix.** Extend `heatIntakeFactor` input to `{ tMaxC, airflowHours?, densityRatio?, waterAvailable? }`, derive `airflowHours` from a persisted `herd.ventilation`/`housing.ventilation` seam (or serviced ventilation asset) and `densityRatio` from `HERD_HOUSING_CAPS`, and apply a bounded relief multiplier. Wire the same persisted inputs into `thermalReserveForHerd` so a Night ventilation/water action changes the next tick's health penalty and mortality.

**Positive regression.** Two identical 80-head herds at 36 °C: one with ventilation + full water, one without; the ventilated herd's `gainMultiplier` and health are measurably higher and its heat notice is milder on the next tick.

**Negative regression.** Caller `ventilation: 1`, `waterAvailable: true` in the tool arguments does not alter intake; only persisted seams do.

---

## SW-08 (Medium) — Caller `gestationDays` forges the parturition due date

**Evidence (source-verified).** `registry-livestock-husbandry.ts#breedLivestock:234-241` accepts `gestationDays` from the caller (`default BREEDING_WINDOWS[expected].gestationDays ?? 283`) and `:515-524` writes `dueDay: state.clock.day + gestationDays` to the scheduled parturition item, with `gestationDays` echoed in `data:572`. The actual gestation authority is `BREEDING_WINDOWS.sow.gestationDays = 114` consumed by `advanceHerdGestation` (`livestock-breeding.ts:253-264`, called `livestock-tick.ts:579-584`); the scheduled item also stores `quantity: 1` while the real litter is 10.

**Impact.** Deadlines/observations disagree with settled truth; an agent can be told a due date that never fires (or fire misleading planning).

**Exact fix.** Remove `gestationDays` from the handler input and always use `BREEDING_WINDOWS[expected].gestationDays`; set `dueDay` from `(state.clock.yearIndex*365 + state.clock.day + gestationDays)` wrapped to day/year, `quantity` from `REPRODUCTION_CURVES[expected].litterSize`, and add any caller `gestationDays` to `ignoredArgs`.

**Positive regression.** `breed` at day 100 → scheduled parturition due day 214 (114 days), litter quantity 10, and the Night gestation pass writes head gain on the same day.

**Negative regression.** Caller `gestationDays: 5` or `999` appears in `ignoredArgs`, due day remains 114 days out.

---

## SW-09 (Medium) — Bought swine have no age stamp; breeding assumes maturity

**Evidence (source-verified).** `catalog/data/animals/animals.json:95-110` has no `purchase_age_days` or `adult` flag for `swine`. `buyLivestock:1209-1219` derives `ageDays` only from those catalog fields (caller `ageDays`/`daysSinceBirth`/`adult` are in `ignoredPurchaseArgs:1199-1205`) and writes `daysSinceBirth` only when defined (`:1314`). `advanceHerdForTick` increments `daysSinceBirth` only when already present. `breedLivestock:284` uses `herd.daysSinceBirth ?? readinessWindow.minAgeDays` (i.e. assumes 240 days), and `cullClassForHerd` defaults age to 0 for non-poultry.

**Impact.** A bought gilt is immediately "mature" for breeding and can never be age-culled; the 240-day eligibility and 900-day lifespan cannot be demonstrated on the persona's purchased stock.

**Exact fix.** Add a documented `purchase_age_days` to the `swine` catalog row (e.g. 180 for a replacement gilt) or initialize `daysSinceBirth` in `buyLivestock` from a catalog-backed species default; ensure `advanceHerdForTick` always increments it and `cullClassForHerd` reads persisted truth only.

**Positive regression.** Buy a gilt, check `get_herd_status` reports `daysSinceBirth` matching the catalog default; breeding before 240 days is refused `BREEDING_NOT_READY` with `minAgeDays: 240`.

**Negative regression.** Caller `ageDays: 900` to `buy_livestock` is ignored; no `aged_sow` cull appears before the real age threshold.

---

## SW-10 (Medium) — Caller-controlled water treatment economics

**Evidence (source-verified).** `tools/livestock/registry-livestock.ts:1113-1146` (`manage_water action:treat`) takes `costCents = numberArg(input,'costCents',1200)` and posts it as `utilities` debit / `cash` credit; `:1148-1200` (`thaw`) takes `hours = numberArg(input,'hours',1)` and charges `1800 * hours`. No state-derived price governs either value. `animal-care.ts:259-272` by contrast uses `CARE_TASK_SPECS[task].costCents`.

**Impact.** Caller-controlled economics: an agent can treat/thaw water for 0¢, understating the cost of the persona's water-lever strategy.

**Exact fix.** Derive the costs from a catalog/engine constant (e.g. `CARE_TASK_SPECS.water.costCents` and a published `WATER_TREATMENT_CENTS_PER_HEAD`/`THAW_CENTS_PER_HOUR`) scaled by `herd.head`; drop `costCents` from the fallback schema and echo it in `ignoredArgs`.

**Positive regression.** Treating water for 100 head posts the published per-head charge exactly once; cash decreases accordingly.

**Negative regression.** Caller `costCents: 0`, `costCents: -5000`, `hours: -3` cannot reduce or invert the posted cost; validation rejects or ignores them.

---

## SW-11 (Medium) — Chores bypass qualified-worker capacity

**Evidence (source-verified).** `tools/registry/animal-care.ts:259-273` uses `CARE_TASK_SPECS` cost and `payCost`, then `recordCareTask`/`creditCareReserves`; no `workerAvailable`, `operatorQualifiedForOperation`, capacity slot or `crewHours` debit appears in the path. `lat.md/scheduler.md:3,11` explicitly states "many livestock chores still mutate herd state directly without a capacity cost" and that feeding/watering/herd-work bypass scheduler capacity accounting. `assign_task` (`labor.ts`, `task-assignments.ts`) is a separate worker-bound path that does not drive the care ledger.

**Impact.** Owner-only or fully-booked farms perform unlimited daily chores at flat cash wages; the labour-capacity gate the persona is told to respect is absent for these actions.

**Exact fix.** In the `husbandry_task` handler, resolve an operator from `state.labour`/`workerId`, check `workerAvailable` + qualification via `operatorQualifiedForOperation`, debit `hours` from the phase capacity (`scheduler/capacity.ts#capacityResourcesForState`) or queue with an enabling tool, then post `CARE_TASK_SPECS[task].costCents` once. Keep the no-worker owner path bounded by `SUSTAINABLE_DAILY_HOURS`.

**Positive regression.** With one hired livestock worker whose phase capacity is consumed, a second `husbandry_task` is queued/rejected with `enablingTool: 'assign_task'` and no care stamp or wage is posted.

**Negative regression.** Caller `operatorId: 'ghost'` cannot bypass qualification; a rejected chore leaves the care ledger unchanged and no cash movement.

---

## SW-12 (Medium) — `ANIMAL_IDS` anchor absent; catalog/engine ration drift

**Evidence (source-verified).** The prompt names `catalog/schemas.ts#ANIMAL_IDS`; grep over `src/` finds only `ANIMAL_IDS_PER_OP_CAP` in `livestock-cohorts.ts:61`. The animal id set is implicit in `animals.json` + `AnimalCatalogSchema:295-305`. Separately, `animals.json:99` lists swine `feed` as `layer-ration, cattle-grain, soy-meal, mineral-mix`, while `SPECIES_RATIONS.swine.required:86` is `cattle-grain, soy-meal, fodder-roots, mineral-mix`. `fodder-roots` is buyable (`catalog/data/products/feed.json:46`), but an agent following the catalog's feed line buys `layer-ration` and is penalized as off-card (`assessFeedHazard:301-311` `SPECIES_CROSS_USE`).

**Impact.** Documentation/source drift plus a concrete wrong-SKU trap; the "forgot soy" / roots component path is mis-advertised.

**Exact fix.** Add an exported `ANIMAL_IDS` constant to `catalog/schemas.ts` derived from the catalog union (or update `lat.md/livestock-systems.md` to point at `AnimalCatalogSchema`), and change `animals.json:99` to `cattle-grain, soy-meal, fodder-roots, mineral-mix`. Regenerate catalog hash and provenance entries.

**Positive regression.** `ANIMAL_IDS.includes('swine')` is true in the public API; a ration built from the catalog feed list satisfies `evaluateRation('swine', ...)` with `complete: true`.

**Negative regression.** A `layer-ration`-only ration remains incomplete/off-card and lowers gain; caller `rationComplete: true` cannot override.

---

## SW-13 (Low) — `advanceReproduction` has no live caller

**Evidence (source-verified).** `engine/livestock-growth.ts#advanceReproduction:391-459` encodes sow eligibility (`ageDays >= curve.gestationDays`, i.e. 114) and a 10-head litter, but grep finds zero call sites outside its definition. Live farrowing goes through `advanceHerdGestation` (`livestock-breeding.ts:233`) which uses `BREEDING_WINDOWS` (240-day/2.5 eligibility handled in `breedLivestock`) and `REPRODUCTION_CURVES.litterSize`.

**Impact.** A published reproduction helper is dead code; its differing eligibility rule (114 vs 240 days) can mislead readers/tests.

**Exact fix.** Either delete `advanceReproduction` or make it the single authority called by `advanceHerdGestation`/`breedLivestock`, with `mature = ageDays >= BREEDING_WINDOWS.sow.minAgeDays`.

**Positive regression.** No behavior change in live farrowing after removal; API manifest regenerated.

**Negative regression.** No test or tool can call a reproduction transition that bypasses the 240-day gate.

---

## SW-14 (Low) — Rebreeding wait constants disagree

**Evidence (source-verified).** `REBREEDING_WAIT_DAYS.sow = 21` (`dairy-operations.ts:644-651`) drives `rebreedingStatus` in `breedLivestock`, while `REPRODUCTION_CURVES.sow.voluntaryWaitDays = 5` (`livestock-growth.ts:375`) is unused for sows. Neither equals the 160-day target interval.

**Impact.** Contradictory published numbers for the same species; agents reading different sources compute different earliest breeding dates.

**Exact fix.** Make `REBREEDING_WAIT_DAYS.sow` derive from `REPRODUCTION_CURVES.sow.voluntaryWaitDays` (or a single documented constant) and publish one value through `get_livestock_guide`.

**Positive regression.** `rebreedingStatus` and the guide report the same `voluntaryWaitDays` for a sow.

**Negative regression.** No caller-supplied wait can override the single constant.

---

## SW-15 (Low) — Manure handling labour unmodelled; gestation constant drift

**Evidence (source-verified).** `livestock-tick.ts:1087-1089` accrues `manureKgPerHead` with the explicit NOTE "manure handling labor cost is explicitly not_modeled". `animals.json:100` says `115 d gestation` while `BREEDING_WINDOWS.sow` and `REPRODUCTION_CURVES.sow` say 114 (`livestock-breeding.ts:40`, `livestock-growth.ts:374`).

**Impact.** The manure byproduct's handling cost is invisible in the ledger, and the two authoritative gestation numbers disagree by one day.

**Exact fix.** Post a bounded per-head manure handling charge in the Night tick from a published `MANURE_HANDLING_CENTS_PER_HEAD_DAY` (or route through `haulManure`), and reconcile the catalog `cycle` string to 114 days (or make both read one constant).

**Positive regression.** A 100-head swine herd posts the published daily manure handling cost; the catalog and engine both report 114 days.

**Negative regression.** Caller `manureHandlingCents: 0` cannot suppress the posted cost.
