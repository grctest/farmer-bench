# Findings and fixes — cold-start machinery farmer

## F-01 — Medium-High — Cold-start hazard gated on fieldwork that freezing weather blocks

**Evidence:** `src/farmbench/engine/machinery-system.ts:160-166` requires `operatingOrder.lastProgressHours > 0` before computing `coldRisk`; `probability += coldRisk` at `:214`. Frozen ground blocks field work via `soil.ts#isTrafficable` (`lat.md/weather.md#Work windows`), so the +0.25 risk rarely rolls without `trafficOverride` (`:167-172`).
**Why it blocks:** the persona's headline failure mode (summer diesel disables a machine on a freeze day) mostly stays an observation-only number; realized damage comes from the separate cold-soak path.
**Fix:** add a nightly cold-start roll for idling tanked machines, or lower the soil freeze work gate when an explicit cold-start override is set.

## F-02 — Medium — Cold-start alert names the wrong enabling tool

**Evidence:** `src/farmbench/engine/observe-alerts.ts:882-890` emits `machine:cold_start` with `enablingTool: 'configure_machine'`; the real mitigations are `refuel(grade:'winter')` (`tools/registry/machinery-logistics.ts:195-334`) and `lay_up_machine` (`:704-809`).
**Why it blocks:** a text-only agent following the alert cannot mitigate.
**Fix:** set `enablingTool: 'refuel'` and add `secondaryEnablingTool: 'lay_up_machine'`.

## F-03 — Medium — No fixed-seed cold-readiness driver or NAV lens

**Evidence:** `src/farmbench/runner/scripted.ts` has no cold/fuel-grade step; `docs/reference/scripted-year-baseline.json` has no cold scenario; `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` has no cold lens.
**Why it blocks:** cannot show that readiness pays or neglect costs over 365 days.
**Fix:** add a `cold_year` driver comparing winter-fuel/lay-up vs summer-fuel arms and a `cold_start` NAV lens.

## F-04 — Medium — Calendar countdown vs temperature enforcement

**Evidence:** `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason:927-931` uses the fixed day band, while `isFreezingSeason(day, temperatureC):920-925` uses temperature; the mismatch is surfaced by `lay_up_machine` result data (`machinery-logistics.ts:805`).
**Why it blocks:** the agent's deadline signal can disagree with actual cold.
**Fix:** derive the countdown from the seeded forecast's first sub-2 °C day.

## F-05 — Low — Winter fuel has no price premium and no warm-engine lever

**Evidence:** `tools/registry/machinery-logistics.ts:217-225` uses one shared `dieselQuoteCentsPerL` for both grades; no `warm_engine` tool is registered.
**Why it blocks:** mitigation has no economic trade-off and only two levers.
**Fix:** add a winter-blend surcharge and a priced `warm_engine` action.

## F-06 — Low — Non-tanked implements are outside the cold model

**Evidence:** `src/farmbench/engine/scenario.ts:364-370` only stamps `fuelTankL` when the catalog publishes capacity; implements (planter, chisel plow, cultivator, pull sprayer, headers) have null capacity in `catalog/data/equipment.json`; `machinery-system.ts:182,1081` skip machines with undefined tank.
**Why it blocks:** part of the fleet never faces cold-start/soak effects.
**Fix:** stamp `defaultFuelCapacityL(kind)` for all machines or explicitly mark them cold-exempt in status.

## Resolved since the prior audit

- **`coldStartFailureRisk` was dead code** — now exported and wired at `machinery-system.ts:181-184` and `tools/registry/machinery.ts:279-281`.
- **`COLD_START_UPSET_PCT = 0.05` module-local const** — removed; single source is `coldStartFailureRisk` (0.25).
- **Fresh machines had no fuel** — `scenario.ts:344-373` now stamps `fuelTankL`/`fuelCapacityL` from the catalog.
- **`isFreezingSeason` was calendar-only** — now temperature-driven when a reading is present (`machinery.ts:920-925`).
- **No cold-season wear doubling** — `COLD_WEAR_MULTIPLIER = 2` applied at `machinery-system.ts:217`.
- **Winter-fuel stamping bug** — full-tank winter swap supported (`machinery-logistics.ts:246-260,303`).

## Recommended fix order

1. **F-01** nightly/idle cold-start roll so the mechanic bites.
2. **F-02** enabling-tool hint.
3. **F-03** fixed-seed driver + lens.
4. **F-04** forecast-based deadline.
5. **F-05, F-06** economics and fleet coverage.
