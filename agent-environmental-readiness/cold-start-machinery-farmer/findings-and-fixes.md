# Findings and fixes — cold-start machinery farmer

Severity-ranked findings from a source-verified audit of the cold-start operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`: `isFreezingSeason`, `coldStartFailureRisk`, `breakdownHazard`, `applyMachineWear` (`engine/machinery.ts`), `COLD_START_UPSET_PCT`, `createMachinerySystem` (`engine/machinery-system.ts`), `buildObservation` (`engine/observe.ts`), and `input-schema-fallbacks.*`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `FileSystem.stat` failures on many `src/**` files and on the `bun` binaries; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `coldStartFailureRisk` (0.25) is unwired dead code; the live mechanic is a flat `COLD_START_UPSET_PCT = 0.05`, and the doc says the helper gates availability. | 3 |
| F-02 | **Critical** | Cold path is dormant on a fresh farm: starting machines have no `fuelTankL`; hazard and gelling notice both require it, and nothing tells the agent to refuel. | 1, 3 |
| F-03 | **Critical** | No cold-season wear doubling exists; wearFactor is fixed (0.5 normal, 2 on breakdown) and `physics.ts#wearHours` has no callers. | 5 |
| F-04 | **High** | `isFreezingSeason` is a static calendar band (`day <= 45 || day >= 330`) that never reads temperature and is not exposed to the agent. | 2 |
| F-05 | **High** | Hazard only rolls on a tick with active field work; freezing soil blocks that work, so real exposure is near zero and avoidance is costless. | 3, 4 |
| F-06 | **Medium-High** | Orientation blind spot: no freezing/cold-risk fields on `get_machinery_status`, no cold alert source, gelling notice has no enabling tool, dead `MACHINE_BREAKDOWN` notice case. | 1, 3, 4 |
| F-07 | **Medium-High** | Winter fuel has no price premium and a stamping bug on delivered fuel; no engine-warming tool exists. | 6 |
| F-08 | Medium | Probabilities and wear factors are provisional hard-coded constants with no catalog/source-register calibration. | 3, 5 |
| F-09 | **Critical** | No fixed seed is profitable; no cold-start driver/scenario or counterfactual exists, so cold readiness cannot move the score. | 7 |
| F-10 | Info (works) | `get_machinery_status`, tick wiring, breakdown → `outOfService`/work-order pause, repair/resume, `refuel(grade:'winter')`, gelling notice, fallback schemas, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — documented cold-start helper is dead code; live effect is 5%

- **Evidence:** `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:641-648`) returns `0.25` for summer diesel in freezing weather. It has **no production caller**; the machinery tick imports `isFreezingSeason` (`machinery-system.ts:23`) but not this helper. The operative rule is the module-local `COLD_START_UPSET_PCT = 0.05` (`machinery-system.ts:67`) added at `:123-130`. `[[lat.md/machinery-labor#Machinery wear]]` states the helper "gates availability", which is false. The same gap is recorded as MSH-09 in `agent-readiness-v3/maintenance-shop-farmer/findings-and-fixes.md` and is still open.
- **Effect:** two competing cold-start numbers (25% vs 5%); the live one is five times smaller, and an agent/document reader reasoning from the helper overestimates the mechanic by 5×.
- **Fix:** make one source of truth — call `coldStartFailureRisk(machine.winterDiesel !== true, isFreezingSeason(clock.day, tempC))` in `createMachinerySystem` at `:123-130` in place of the hard-coded add-on, or delete the helper and correct `[[lat.md/machinery-labor#Machinery wear]]`. Publish the chosen value through `get_machinery_status.coldStartRiskPct`.

## F-02 — Critical — cold path dormant on a fresh farm

- **Evidence:** starting machines are built at `src/farmbench/engine/scenario.ts:312-325` with `machineId`, `equipmentId`, `condition`, `engineHours`, `lastServiceEngineHours`, `resaleValueCents`, `fullConditionValueCents` only — no `fuelTankL`, `fuelCapacityL`, or `winterDiesel` (type declares them optional at `src/farmbench/engine/state/land-state.ts:56-58`). The hazard requires `machine.fuelTankL !== undefined && machine.fuelTankL > 0` (`machinery-system.ts:124-126`) and the gelling notice requires `fuelTankL !== undefined` (`:750-754`).
- **Effect:** a 365-day default run with no refuel never models summer diesel at all. The persona's edge cannot engage unless the agent independently discovers it must refuel first, and orientation gives no such hint.
- **Fix:** give every starting machine a defined `fuelTankL`, `fuelCapacityL`, and `fuelGrade: 'summer'`; add `inFuelRegime` to `get_machinery_status`; add a setup hint to `buildObservation` that refuelling is required to bring machines into the fuel/cold regime.

## F-03 — Critical — no cold-season wear doubling

- **Evidence:** `applyMachineWear` (`machinery.ts:46-62`) takes only `{ hours, wearFactor }` and computes `min(5, hours · wearFactor · 0.1)`; no day, temperature, or season input. Callers pass constants: `0.5` at `machinery-system.ts:159`, `scheduler/index.ts:1178-1181`, `tools/registry/machinery.ts:1264`, and `2` only on breakdown at `machinery-system.ts:146`. `wearHours` (`physics.ts:188-204`), the one helper that accepts a factor, has no callers.
- **Effect:** winter work wears machines identically to summer work; the persona's "doubled wear" accounting is impossible and the breakdown multiplier is easy to misread as the cold multiplier.
- **Fix:** in the working-tick branch (`machinery-system.ts:159`) and scheduler completion (`scheduler/index.ts:1178-1181`), compute `wearFactor = isFreezingSeason(clock.day, tempC) ? COLD_WEAR_MULTIPLIER : 0.5`, keep the breakdown `2` separate, and either use `wearHours` or delete it. Add `coldWearActive`/`wearFactorApplied` to tool results and a seed-1 equal-hours summer-vs-winter regression.

## F-04 — High — freezing detection is calendar-only and unobservable

- **Evidence:** `isFreezingSeason(day)` (`machinery.ts:598-600`) is `day <= 45 || day >= 330`; it never reads `DailyWeather.tempC` or `weatherForRunDay`. It drives the hazard (`machinery-system.ts:127`), gelling notice (`:736`), and `realism_v1` lay-up (`:809`). No tool returns the flag.
- **Effect:** warm days inside the band raise cold-start risk; hard freezes outside it get none. The agent cannot time winter preparation against the true weather.
- **Fix:** pass temperature into the predicate, seed it from the day's weather in the tick context, and expose `freezing`, `freezingBasis`, and `daysUntilFreezingSeason` through `get_machinery_status` and `buildObservation.deadlines`. Keep the calendar band only as a planning prior.

## F-05 — High — hazard needs active work that freezing weather blocks

- **Evidence:** the machine loop only considers an order with `status === 'active'`, `lastProgressTick === clock.ticks`, and `lastProgressHours > 0` (`machinery-system.ts:86-92`); idle machines never roll. Field work in cold soil is blocked because `isTrafficable` returns false when soil temperature < 2 °C (`src/farmbench/engine/soil.ts:448-456`). Lay-up is `realism_v1`-only (`:807-824`), so standard runs have no idle cold failure.
- **Effect:** the "freezing disables equipment" claim is rarely exercised; an agent that simply avoids winter work eliminates the downside at zero cost.
- **Fix:** model an idle cold-soak hazard (gelled fuel / blocked start on the first start attempt after a sub-zero night) independent of active work orders, and make the first cold-season activation roll a start-up check rather than folding cold into the generic working hazard. Add a `cold_start` cause to the breakdown state.

## F-06 — Medium-High — no cold observability and a dead enabling-tool case

- **Evidence:** `get_machinery_status` data (`tools/registry/machinery.ts:185-216`) has no `freezing`, `coldStartRiskPct`, `breakdownHazardPct`, or `fuelGrade` risk field. `buildObservation` alert assembly (`observe.ts:885-970`) has ~30 alert sources but none for machinery/cold; `FUEL_GELLING_RISK` appears only in the capped `notices` slice (`:42, 1006-1020`). `noticeEnablingTool` (`:2165-2179`) lacks a `FUEL_GELLING_RISK` case and has a `MACHINE_BREAKDOWN → repair_machine` case for which no emitter exists in `machinery-system.ts`.
- **Effect:** the only cold signal is a text notice with no tool hint; breakdown recovery guidance exists only when a work order is paused (`:908-910`), not for a grounded machine in general.
- **Fix:** add `machineryAlerts()` and `coldStartAlerts()` to the `allAlerts` array with `enablingTool: 'refuel'` / `'repair_machine'`; add the gelling case to `noticeEnablingTool`; emit the `MACHINE_BREAKDOWN` notice (or delete the dead case) in the roll branch.

## F-07 — Medium-High — free winter fuel, grade-stamping bug, no warming tool

- **Evidence:** `refuel` (`machinery-logistics.ts:173-395`) prices both grades identically — `fuelDeliveryCostCents(litres)` (`machinery.ts:573-580`) has no grade parameter and the pump branch uses one price (`:234-236`). Grade defaults to `'summer'` (`:198`). In the yard path `winterDiesel` is stamped only when `fromYard > 0` (`:340`), so a fill drawn entirely from a pending delivery keeps the old grade. No `warm_engine`/`block_heater` tool exists; `winterise_irrigation` is water-only.
- **Effect:** "cold readiness" is free, can be silently mis-stamped, and has no active mitigation path — it cannot be a costly, differentiating edge.
- **Fix:** add a catalog-backed winter-grade cents/L premium; stamp grade for all fuel added and when `deliverDueFuel` (`machinery-system.ts:407-483`) lands a delivery; add a bounded `warm_engine` action that clears that day's cold-start risk at a fuel/labour cost; return risk-before/after from `refuel`.

## F-08 — Medium — uncalibrated constants

- **Evidence:** `COLD_START_UPSET_PCT = 0.05` (`machinery-system.ts:67`), `breakdownHazard`'s `0.01 + 0.15·…` (`machinery.ts:64-75`), and wear factors `0.5`/`2` are provisional hard-coded numbers with no `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` entry; `[[lat.md/catalog-domains#Registers and realism data]]` expects sourced constants.
- **Fix:** register each constant in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` with a source citation, or move them to a catalog-backed calibration band; add a metamorphic check that winter fuel weakly dominates summer fuel in a fixed-seed freeze.

## F-09 — Critical — no profitable seed and no cold scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seed 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` throughout. `README.md:3-7` and `[[lat.md/validity-evidence#Baselines]]` confirm fixed-cost/yield calibration remains external and no profitability floor is enforced. `src/farmbench/cli/commands/run.ts:22-23` exposes only `noop_loop`, `scripted_farm_year`, `ai`; `src/farmbench/runner/scripted.ts` has no refuel/winter-fuel path. [[lat.md/validity#Calibration and performance]]
- **Effect:** cold readiness changes at most a small repair bill and cannot lift NAV above zero; there is no published counterfactual showing a cold-aware agent beating a naive one.
- **Fix:** after F-01–F-08, add a seeded `cold_start_readiness` driver/counterfactual asserting strictly higher NAV and fewer downtime days for the winter-ready arm; rebalance fixed costs/yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates.

## F-10 — Info — verified working, no fix required

- `get_machinery_status` is live, phase `'*'`, and returns condition/hours/out-of-service/grounded/fuel/grade/parts/repair fields (`tools/registry/machinery.ts:145-221`). [[lat.md/tool-catalog#Machinery and labor]]
- `createMachinerySystem` is wired into `createStandardSystems` (`systems.ts:171-177`) and `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-35`); the fleet pass runs on every one of the 1460 ticks.
- Breakdown roll mutates real state: `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, doubled wear, fuel debit (`machinery-system.ts:133-158`), and pauses bound work orders (`:175-188`). [[lat.md/scheduler#Carry-over and resume]]
- `repair_machine` posts real ledger costs/restores condition (`tools/registry/machinery-repair.ts:26-120`) and `activate_work_order` resumes a paused order (`tools/registry-work-order-activation.ts:725-734`; `work-orders.ts:486-503, 552-560`).
- `refuel(grade:'winter')` genuinely clears the cold term (`machinery-logistics.ts:198-205, 269, 340`; `machinery-system.ts:126`), and `FUEL_GELLING_RISK` reaches observation notices (`machinery-system.ts:735-768`; `observe.ts:1006-1020`).
- Generated fallback schemas expose `grade`/`litres`/`machineId`/`source` for `refuel` (`tools/input-schema-fallbacks.json`), so the mitigation is reachable through the provider schema. [[lat.md/tool-domains#Schema fallbacks]]
- No duplicate machinery tool registrations were found: `src/farmbench/tools/registry.ts:162` spreads `machineryToolEntries` once. [[lat.md/tool-domains#Registry groups]]

## Recommended fix order

1. **F-01, F-02, F-03** — unify the cold-start helper with the live hazard, give fresh machines a fuel regime, and make cold work genuinely wear machines. Without these three the persona's edge does not exist.
2. **F-04, F-05** — make freezing detection temperature-driven and add an idle/start-up cold failure so the hazard fires in real freezing conditions rather than only on work ticks.
3. **F-06** — expose freezing, risk, grade, wear, and gelling signals through tools/alerts with enabling hints so an agent can perceive and act on the mechanic.
4. **F-07, F-08** — price winter fuel, fix the delivered-fuel grade stamp, add an active warming action, and calibrate/register all cold constants.
5. **F-09** — add a cold-readiness counterfactual/driver, rebalance economics, and enforce a profitability floor; verify with seed 1 that the cold-aware arm beats the naive one once runtime probes are available.
