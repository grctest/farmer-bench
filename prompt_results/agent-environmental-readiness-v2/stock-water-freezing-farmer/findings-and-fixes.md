# Findings and fixes

Severity-ranked. Each finding names the exact file and symbol.

Counts: **High 4 · Medium 4 · Low 4**.

## High

### F-H1 — Ice-breaking stock-water round charges but never thaws

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]]
- What: when `frozen >= 0.25` the round pays `STOCK_WATER_ICE_BREAKING_CENTS` and pushes a `STOCK_WATER_FROZEN` notice, but leaves `frozenFraction`, `herd.waterQuality` and `stockWaterClearDay` untouched. The trough stays frozen; the agent paid 600 c for a notice.
- Fix: after ice-breaking, write a thawed record (e.g. lower the recorded `frozenFraction`, set `waterQuality.heated` for the day, or set `stockWaterClearDay = clock.day`) so the tick and `stockWaterOutage` observe the recovery.

### F-H2 — No proactive frozen-water alert; observation reports freeze at 10 C

- Where: [[src/farmbench/engine/water-operations.ts#waterOpsAlerts]], [[src/farmbench/engine/livestock-reserves.ts#reserveAlerts]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]] (`RESERVE_REPORT_INPUT`, `DEFAULT_ALERT_T_MIN_C`)
- What: `waterOpsAlerts` only replays past trough checks. `reserveAlerts` fires the frozen alert only when a real `tMinC` is supplied, and the observation path passes `DEFAULT_ALERT_T_MIN_C = 10`, so the alert is silent on freezing nights.
- Fix: pass the seeded, regime-aware `runWx.tMinC` into the reserve report and add a forecast-driven alert when the next-day `tMinC <= 0` and the herd is unheated, with `enablingTool: 'manage_water_ops'`.

### F-H3 — `thaw` cannot clear a stock-water outage

- Where: [[src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage]], [[src/farmbench/tools/livestock/registry-livestock.ts]] water action `thaw`
- What: `stockWaterOutage` returns true whenever the latest trough check is `!clear` and `stockWaterClearDay !== day`, ignoring `waterQuality.heated` that `thaw` sets. After thawing, the outage persists and the filling/other water actions stay blocked.
- Fix: have `stockWaterOutage` consult the effective heater/frozen state (or clear the stale trough check on thaw), not only the historical check row.

### F-H4 — Rotation gate cannot see a forecast freeze and defaults to 10 C

- Where: [[src/farmbench/tools/registry/housing.ts]] `paddockTMinC`, call sites of [[src/farmbench/engine/grazing.ts#checkRotation]]
- What: `paddockTMinC` ignores a caller `tMinC` (echoed as `ignoredArgs`) and returns `...?.tMinC ?? 10`. A failed weather read disables the `WATER_FROZEN` gate, and an agent cannot test a planned move against a forecast cold night.
- Fix: accept a bounded forecast day/`tMinC` override (or read `weatherForStateRead` for the target day) and never fall back to a positive temperature that masks a freeze.

## Medium

### F-M1 — Freeze computed from non-regime-aware weather in tools

- Where: [[src/farmbench/engine/water-operations.ts#waterSystemStatus]], [[src/farmbench/engine/water-operations.ts#checkStockWater]] (`dailyWeather`)
- What: the tick uses regime-aware `runWx`, but these tools call `dailyWeather(seed, day)` directly, so under a non-neutral climate regime the tool's frozen share differs from actual intake loss.
- Fix: use `weatherForStateRead({ seed, climate, yearIndex, day })` consistently.

### F-M2 — Two usable-water formulas

- Where: [[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]], [[src/farmbench/engine/grazing.ts#paddockWaterShare]] vs [[src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd]]
- What: the tick uses `1 - frozen`, but the report and paddock use `1 - frozen * 0.9`. The report overstates drinkable water relative to the tick.
- Fix: export one `drinkableWaterShare(tMinC, heated)` and call it everywhere.

### F-M3 — Two heater authorities disagree

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]] vs [[src/farmbench/engine/water-operations.ts#waterSystemStatus]]
- What: `checkStockWater` reads only `heatedTroughs`; `waterSystemStatus` also reads `herd.waterQuality.heated` and `stockWaterClearDay`. The same herd can be "heated" in one and "frozen" in the other.
- Fix: share a single `heaterEffective(state, herd, day)` helper.

### F-M4 — `waterSystemStatus` legacy branch ignores freeze

- Where: [[src/farmbench/engine/water-operations.ts#waterSystemStatus]]
- What: with no `water_system` structure and no failed pump, `supplyL` returns the raw reserve without applying `freezeFraction`. The contract says a frozen system stops stock water, but on this state it does not, so the `STOCK_WATER_FROZEN` notice never fires.
- Fix: always apply `(1 - freezeFraction)` to `supplyL`.

## Low

### F-L1 — Rotation thresholds inconsistent and undocumented

- Where: [[src/farmbench/engine/grazing.ts#checkRotation]] (`frozen >= 0.5` refusal) vs [[src/farmbench/engine/grazing.ts#paddockWaterShare]] (`0.9` discount)
- Fix: define one freeze-threshold constant and document it in [[land-water#Water operations]].

### F-L2 — `grazePaddock` scales forage demand by water share

- Where: [[src/farmbench/engine/grazing.ts#grazePaddock]]
- What: a frozen trough reduces eaten forage silently; no thirst tier or mortality is produced here, so the welfare cost is invisible.
- Fix: surface the resulting thirst tier and feed it to the reserve/condition path.

### F-L3 — Notice names a nonexistent tool

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]] and [[src/farmbench/engine/livestock-tick.ts#herdHasTickReserves]]
- What: messages say "use heat_trough or thaw"; no `heat_trough` tool exists.
- Fix: name `manage_water_ops` (action `heater`) and `manage_livestock` (water action `thaw`).

### F-L4 — `setDrainageBlocked` is a state no-op

- Where: [[src/farmbench/engine/water-operations.ts#setDrainageBlocked]]
- What: it returns `ok: true` with the unchanged state; the registry compensates by writing through `setOutletBlocked`. A direct engine caller believes it blocked the outlet.
- Fix: either mutate through `setOutletBlocked` inside the function or return a code that says the caller must apply it.
