# Findings and fixes — cold-start machinery (re-audit)

Verdict **READY-WITH-GAPS**: freezing weather is live in the breakdown roll, wear, cold-soak
condition loss and a binding refusal, and winter diesel is now a reachable mitigation. The gaps are
that the cold uplift is rolled per phase, the winter-fuel mitigation is a tank-wide boolean, a full
tank can no longer switch grade, and the wear/risk constants are uncalibrated. No Critical finding.

**Evidence note:** this is a static re-audit. No runtime probe was executed (no tests, no check
chain, no 365-day season; operator compute limit). Labels used: **source-verified** (read in this
checkout, including the uncommitted `git diff` against HEAD `4c62961e3`), **committed-artifact**
(lat.md / HEAD), **historical** (CHANGELOG), **runtime-probed** (none).

## Disposition of the previous report's findings

| Old | Title | Status against current code |
|---|---|---|
| F1 | Cold risk excludes machines without a fuel tank | **Partially resolved** — the opening fleet, `buy_machine` and `lease_machine` stamp `winterExposureEligible`, and the Night roll gives tankless eligible machines `sprayerWaterFreezeRisk`; the binding refusal and the empty-tank branch are still tank/eligibility-driven (CS-M9). |
| F2 | Advertised 4× wear is actually 8× | **Still present** — `(freezing ? 4 : 0.5)` at `machinery-system.ts:439`; no warm constant (CS-M1). |
| F3 | Winter diesel cannot be chosen through the tool surface | **Resolved** — `refuel` `source: 'pump'` + `grade: 'winter'` sets `winterDiesel` (`machinery-logistics.ts:840-958`). Adjacent gaps are now CS-M5 and CS-H3. |
| F4 | Flat cold-start probability, temperature-blind | **Still present** — `coldStartFailureRisk` takes no temperature (CS-M2). |
| F5 | No paired cold-readiness lens | **Partially resolved** — `COLD_START_LENSES` and a real 365-day `runLensCounterfactual` path exist, but the synchronous row is a 1-day proxy and the lens is test-only (CS-H4). |
| F6 | No breakdown cause attribution | **Still present** (CS-L1). |

## Resolved since previous audit

- **F3:** winter grade is now a public choice on `refuel` (`source: 'pump'`, `grade: 'winter'`), which stamps `winterDiesel: true` and clears `coldStartRiskPct` (`src/farmbench/tools/registry/machinery-logistics.ts:808-958`). **source-verified**
- **Stage-1 readout gap (not numbered):** `get_machinery_status` now publishes `freezing`, `freezingBasis`, live `coldStartRiskPct`, `winterDiesel` and `coldExposureApplicable` (`src/farmbench/tools/registry/machinery.ts:646-759`). **source-verified**
- **Stage-4 header claim (not numbered):** the previous report said headers never receive cold risk; in this checkout `coldRisk` is passed for both header and non-header base hazards (`src/farmbench/engine/machinery-system.ts:423-437`). **source-verified**

## Open findings

### High

#### CS-H1 [High] Cold-start risk is rolled on every worked phase, not per start
- **Where:** `src/farmbench/engine/machinery-system.ts:367-373,423-437` (roll), `src/farmbench/engine/machinery.ts:446-463` (`rollBreakdown`, coordinate includes `phase`).
- **Evidence:** the 0.25 uplift is added each tick an order progressed (M/A/E), with independent per-phase RNG coordinates. A worked machine gets three 0.25-uplifted breakdown rolls per day, ≈58% daily chance from cold alone, modelling a per-ignition failure as continuous risk. **source-verified**
- **Fix:** stamp `lastColdStartRollDay` on the machine and pass `coldRisk` only on the first worked phase of a day (or move it to the Night summary); add an invariant and expose the stamp.

#### CS-H2 [High] Winter-diesel protection is a tank-wide boolean flipped by a 1 L top-up
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:808-958` (pump path), `:1045-1073` (yard path); consumers `machinery.ts:1589-1595`, `machinery-system.ts:368-373,2635-2638`.
- **Evidence:** `refuel` accepts any positive integer litres; 1 L of pump winter diesel sets `winterDiesel: true`, which zeroes start risk, halves cold-soak loss and lifts `COLD_START_REFUSED` until a later refuel with summer grade (yard fuel is always summer). A ~140-cent purchase buys full winter protection for a 200–500 L tank. **source-verified**
- **Fix:** persist a winter blend share (`winterDieselShare` 0..1 from litres drawn over tank volume) and compute risk as `COLD_START_UPSET_PCT * (1 - share)`; charge a winter blend premium; require a meaningful share before the binding refusal is lifted.

#### CS-H3 [High] A full tank in freezing weather deadlocks after the remediation
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:900-916` (`TANK_FULL`); `src/farmbench/engine/scheduler/machine-capability.ts:270-289` (`COLD_START_REFUSED`, `enablingTool: 'refuel'`).
- **Evidence:** with `space <= 0`, `refuel` refuses with "a full tank cannot take a fuel load; burn fuel before switching grade". In freezing weather the binding gate refuses the same machine for work and points at `refuel`; there is no drain/siphon tool. The uncommitted remediation **removed** the `winterSwap` branch that HEAD had (`git diff src/farmbench/tools/registry/machinery-logistics.ts`, hunk at the `TANK_FULL` check), so this is a regression: HEAD could swap a full tank to winter grade in place. **source-verified**
- **Fix:** restore a grade-switch path for a full tank (swap in place, or add a `drain_fuel` action that returns fuel to the yard/pump), and make `COLD_START_REFUSED` cite that action when `fuelTankL >= fuelCapacityL`.

#### CS-H4 [High] The 365-day cold-start evidence row is a one-day condition swap
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1943-2094` (`COLD_START_DRIVER_SPEC`, `coldStartRow`, `coldStartDriverCounterfactual`).
- **Evidence:** `coldStartRow` reads `machineryConditionRepairProjection(state)` and `computeNav(state)` from the opening snapshot; it returns `horizonDays: 365` and `proxy: false` only because they are copied from the spec. `seed` is echoed, never used, so all three seeds return identical numbers. The arm transform changes condition (95 vs 35), `laidUp`, `outOfService` and `winterDiesel` together, so the NAV delta is dominated by the condition swap. **source-verified** (Legacy F5.)
- **Fix:** mark the synchronous row `proxy: true, horizonDays: 1` (or delete it) and use `runLensCounterfactual` results for the profit verdict; split the arms into single-variable transforms.

### Medium

#### CS-M1 [Medium] The 4× wear multiplier is applied against a 0.5 warm factor (8×)
- **Where:** `src/farmbench/engine/machinery-system.ts:438-440`; duplicates `src/farmbench/tools/registry/inputs.ts:997` and `src/farmbench/tools/livestock/registry-livestock.ts:1840`; constant `src/farmbench/engine/machinery.ts:167`.
- **Evidence:** `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` with `COLD_WEAR_MULTIPLIER = 4` is an 8× ratio; no `WARM_WEAR_MULTIPLIER` exists and the 0.5 literal is repeated three times. **source-verified** (Legacy F2.)
- **Fix:** publish `WARM_WEAR_MULTIPLIER = 0.5` (or 1) and use it everywhere; rename the cold constant to the true relative factor or correct the warm branch.

#### CS-M2 [Medium] Cold-start probability is a flat 0.25, temperature-blind
- **Where:** `src/farmbench/engine/machinery.ts:1585-1595`.
- **Evidence:** `coldStartFailureRisk(winterDiesel, freezing)` takes no temperature; −1 °C equals −25 °C. **source-verified** (Legacy F4.)
- **Fix:** add an optional `temperatureC` and scale 0 at 2 °C to the cap at −20 °C; pass the resolved temperature at every call site.

#### CS-M3 [Medium] Multiple freeze authorities disagree, and the calendar band skips Dec 1–Jan 23
- **Where:** `machinery.ts:1520-1531` (2 °C, band 330/45), `machinery.ts:179-224` (hardcoded 2), `inputs.ts:993-997` (hardcoded 2), `observe-views.ts:2806-2808` (`tMinC < 0`), `phenology.ts:618-619` (band 320/45), `calibration.ts:458-469` (band 45/330).
- **Evidence:** the crop year is March–February (`core/calendar.ts:15-18`), so `day >= 330 || day <= 45` is Jan 24–Apr 14; November–December fall outside it. Auto lay-up (`machinery-system.ts:2445,2449`) uses this calendar-only form while cold-soak uses temperature, so December cold can damage machines while the protecting lay-up pass is off. **source-verified**
- **Fix:** export one threshold, derive all callers from it, align the calendar band to the real cold season (e.g. Nov 1–Apr 14), and publish the window in observations.

#### CS-M4 [Medium] Cold wear stacks with frozen-ground wear (up to 12.8×)
- **Where:** `src/farmbench/engine/machinery-system.ts:438-440,518` + `src/farmbench/engine/machinery.ts:179-202` (`FROZEN_WEAR_MULTIPLIER = 1.6`).
- **Evidence:** the season factor 4 and the frozen-ground factor 1.6 both apply to the same below-2 °C condition: `4 × 1.6 = 6.4` versus warm `0.5 × 1`, i.e. 12.8×. **source-verified**
- **Fix:** choose one cold-wear authority or document and cap the composition.

#### CS-M5 [Medium] Winter fuel cannot be bought in bulk, and bulk diesel can be unburnable
- **Where:** `machinery-system.ts:1182-1190` (yard deliveries summer), `input-market.ts:1099-1113` (input deliveries mint diesel lots with no `fuelGrade`), `machinery.ts:2238-2254` (`stampMachineFuelQuality`, unused), `tools/registry/observe.ts:421-438` (`get_inventory` has no `fuelGrade`), `machinery-logistics.ts:1029-1044` (ungraded lot refusal points to `get_inventory`).
- **Evidence:** no code path ever creates a winter-grade diesel lot, so the yard path can never set `winterDiesel`; the only winter source is the elevator pump. Worse, diesel bought through `order_input` arrives ungraded, and `refuel` refuses an ungraded lot ("drawn diesel lot has no persisted fuel grade") while the suggested `get_inventory` does not display grade and no tool can stamp it. **source-verified** (adjacent to resolved F3.)
- **Fix:** accept a grade on bulk/input orders, persist it on lots, project it in `get_inventory`, and price a winter premium; default input diesel to summer so it is at least burnable.

#### CS-M6 [Medium] No warm-up / preheat mitigation exists
- **Where:** tool registry (`src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`).
- **Evidence:** no block-heater, heated-shed or warm-up action is registered; only fuel grade, lay-up and avoidance change cold outcomes. **source-verified**
- **Fix:** add a priced `warm_machine` action (or a heated-shed structure effect) that removes the cold uplift for the next N hours.

#### CS-M7 [Medium] `lay_up_machine` advertises arguments it silently ignores
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:1526-1538` (schema), `:1539-1743` (handler); `input-schema-fallbacks.json` `lay_up_machine` keys.
- **Evidence:** `daysUntilFreeze` and `fuelLitres` are declared but never read by the handler; the fallback table lists them, so the ignored-argument policy treats them as honoured and never rejects or echoes them. **source-verified**
- **Fix:** read them (drain `fuelLitres`, use `daysUntilFreeze` for urgency) or delete them from both the schema and the table.

#### CS-M8 [Medium] Cold constants are uncalibrated and unregistered
- **Where:** `machinery.ts:1585` (`0.25`), `:167` (`4`), `:1609` (6-night cap), `machinery-system.ts:2646-2648` (0.25 decay), `:439` (0.5).
- **Evidence:** no claim for cold-start risk, cold wear, the night cap or the decay appears in `calibration-registry.ts`; the doc comments state no measured basis. **source-verified**
- **Fix:** register calibration claims with measured bands or mark the constants provisional in the published status.

#### CS-M9 [Medium] Cold exposure is keyed on tank/eligibility, not on residual fluids
- **Where:** `src/farmbench/engine/machinery-system.ts:368-373`; `machinery.ts:1674-1680` (comparator); `machine-capability.ts:270-277` (refusal).
- **Evidence:** a machine with no tank and no `winterExposureEligible` gets zero cold risk; an empty-tank machine is treated as water-freeze risk; the binding refusal is tank-only. Acquisition paths do stamp eligibility (`scenario.ts:606`, `registry/machinery.ts:1173,1867`), so the practical exclusion is narrower than the previous report claimed, but the semantics remain fuel-record-driven. **source-verified** (Legacy F1, partial.)
- **Fix:** derive risk from residual fluids (diesel litres, water tank) with a reason distinguishing fuel gelling from water freeze, and feed the same risk into the refusal gate.

#### CS-M10 [Medium] The winterisation advisory is unreachable in live runs
- **Where:** `src/farmbench/engine/machinery-system.ts:2878-2927`; `src/farmbench/engine/systems.ts:189-192`; `src/farmbench/engine/calibration.ts:461-484`.
- **Evidence:** `createMachinerySystem` is called with only `{ equipment }`, so `machineWinterisationGateEnabled` and `partsLeadTimeSettlementEnabled` are never true and the notice never emits. `machineWinterisationDue` also counts tankless machines as due because it filters only on `winterDiesel`. **source-verified**
- **Fix:** expose the flags through run config/CLI or delete the branch; filter to machines with a tank or eligibility.

#### CS-M11 [Medium] Cold-start risk/alert goes stale and the cold-soak budget is hidden
- **Where:** `machinery-system.ts:2442-2565` (lay-up does not clear), `machinery-logistics.ts:1517-1958`, `observe-alerts.ts:1668-1677` (alert has no `laidUp` guard), `machinery-system.ts:2639-2659` (counter), `registry/machinery.ts:691-820` (status omits it).
- **Evidence:** a laid-up machine can carry `coldStartRiskPct = 25` and its alert all winter; `coldExposureCount` never surfaces. **source-verified**
- **Fix:** clear the stamp on lay-up/draw/repair and publish the counter and remaining nights.

#### CS-M12 [Medium] The binding cold refusal misses non-field orders in December–January
- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts:257-289`.
- **Evidence:** `temperatureC` comes only from the order's field soil; with no field (haul, transport) it falls back to the calendar band, which is false from Dec 1 to Jan 23, so summer diesel is not refused in mid-winter for those orders even at −20 °C. **source-verified**
- **Fix:** resolve the seeded air temperature for non-field orders (as the Night pass does) instead of the calendar fallback.

### Low

#### CS-L1 [Low] A breakdown records no cause
- **Where:** `src/farmbench/engine/machinery-system.ts:484-509,531-570`.
- **Evidence:** the machine and the pause notice carry no `breakdownCause`; the agent cannot distinguish cold from wear or neglect. **source-verified** (Legacy F6.)
- **Fix:** stamp `breakdownCause` from the dominant uplift and echo it in the pause notice and repair quote.

#### CS-L2 [Low] Dead or duplicated cold seams
- **Where:** `machinery-system.ts:2443` (`const automatic = true`), `:2463` (`layUpRequested` branch), `machinery.ts:2238-2254` (`stampMachineFuelQuality`), `:70` + `machinery-system.ts:499,523` (`appliedWearMultiplier`), `observe-views.ts:2806-2808` (dead cast).
- **Evidence:** `layUpRequested` is never set true; `stampMachineFuelQuality` has no caller; `appliedWearMultiplier` is written but never read; the `freezing` cast targets a field `MachineState` never declares. **source-verified**
- **Fix:** delete the dead branches/fields or wire them to a real readout; remove the cast.

#### CS-L3 [Low] The cold-exposure comparator ignores `laidUp` and repeats daily
- **Where:** `src/farmbench/engine/machinery.ts:1660-1698`; `src/farmbench/engine/observe-views.ts:5151-5183`.
- **Evidence:** the input carries `laidUp`, but `laidUpLossPct` is always 0 and the machine is never checked for being stored; the notice is advisory-only (`settlementInput: false`) and emitted for every machine every freezing day, competing with actionable notices under the 100-notice cap. **source-verified**
- **Fix:** skip or set `laidUpLossPct` for stored machines; rate-limit to one notice per machine per freeze.

#### CS-L4 [Low] `COLD_START_REFUSED` is reported as a fuel-buffer constraint carrying a temperature
- **Where:** `src/farmbench/engine/scheduler/capacity.ts:897-902`.
- **Evidence:** `kind: 'fuel-buffer'`, `limitingValue: data.temperatureC` mixes a °C value into a fuel field. **source-verified**
- **Fix:** add a `cold-start` constraint kind (or set the limiting value to the cold risk) so the UI does not read a temperature as litres.

#### CS-L5 [Low] `winterDiesel` never clears seasonally; the winter exit gate is unused
- **Where:** refuel writers (`machinery-logistics.ts:951-958,1066-1072`), `fuel-pricing.ts:101-114` (`requireWinter`).
- **Evidence:** only a later refuel with summer fuel clears the stamp; `fuelLotExitGate`'s `requireWinter` option is never passed true. **source-verified**
- **Fix:** clear at thaw (or when the blend share reaches zero); either use the winter exit gate at a real winter exit or delete the option.

#### CS-L6 [Low] No invariant validates the cold seam fields
- **Where:** `src/farmbench/engine/state/invariants-foundation.ts:326-334` (checks fuel/winterDiesel only).
- **Evidence:** `coldStartRiskPct` (should be 0..100), `winterExposureEligible`, `coldExposureCount` and `layUpThroughYearIndex` have no bound or type check. **source-verified**
- **Fix:** add cheap checks in `assertStateInvariants`.

## Verified working (source-verified)

- `COLD_START_UPSET_PCT` (0.25) and `COLD_WEAR_MULTIPLIER` (4) are exported and consumed; both already existed in HEAD (`git show HEAD:src/farmbench/engine/machinery.ts:164,1569`).
- Breakdown probability really consumes cold risk, for headers as well as power units, and is capped at 0.6.
- Cold-soak really writes condition and resale, is capped per machine-year, and skips stored/out-of-service machines.
- `refuel` can set winter diesel from the pump and clears the stale risk stamp.
- `lay_up_machine`, `unlay_machine` and `draw_machine_from_layup` are real priced state changes.
- The `MACHINE_COLD_EXPOSURE_COMPARATOR` is published as advisory-only with `settlementInput: false` and an enabling tool.
