# Findings and fixes

Severity-ranked. Each finding names the exact file and symbol.

Counts: **High 4 · Medium 4 · Low 4** (original) -> **High 4 · Medium 5 · Low 4** after the enhancement pass (NEW-01).

## High

### F-H1 — Ice-breaking stock-water round charges but never thaws

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]]
- What: when `frozen >= 0.25` the round pays `STOCK_WATER_ICE_BREAKING_CENTS` and pushes a `STOCK_WATER_FROZEN` notice, but leaves `frozenFraction`, `herd.waterQuality` and `stockWaterClearDay` untouched. The trough stays frozen; the agent paid 600 c for a notice.
- Fix: after ice-breaking, write a thawed record (e.g. lower the recorded `frozenFraction`, set `waterQuality.heated` for the day, or set `stockWaterClearDay = clock.day`) so the tick and `stockWaterOutage` observe the recovery.
- Re-verified: `src/farmbench/engine/water-operations.ts:528-597` (source-verified) - the paid branch only posts the ledger entry and notice; `livestock` is updated only when `clear` (`:584-588`).

### F-H2 — No proactive frozen-water alert; observation reports freeze at 10 C

- Where: [[src/farmbench/engine/water-operations.ts#waterOpsAlerts]], [[src/farmbench/engine/livestock-reserves.ts#reserveAlerts]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]] (`RESERVE_REPORT_INPUT`, `DEFAULT_ALERT_T_MIN_C`)
- What: `waterOpsAlerts` only replays past trough checks. `reserveAlerts` fires the frozen alert only when a real `tMinC` is supplied, and the observation path passes `DEFAULT_ALERT_T_MIN_C = 10`, so the alert is silent on freezing nights.
- Fix: pass the seeded, regime-aware `runWx.tMinC` into the reserve report and add a forecast-driven alert when the next-day `tMinC <= 0` and the herd is unheated, with `enablingTool: 'manage_water_ops'`.
- Re-verified: `src/farmbench/engine/water-operations.ts:1005-1041`, `src/farmbench/engine/livestock-reserves.ts:722-773`, `src/farmbench/engine/observe-alerts.ts:2485-2489,2637,3079-3086` (source-verified) - `reserveAlerts(state)` is called with no `tMinC`, `RESERVE_REPORT_INPUT.tMinC = DEFAULT_ALERT_T_MIN_C = 10`, and `waterOpsAlerts` iterates only `frostArms` and `troughChecks.slice(-3)`.

### F-H3 — `thaw` cannot clear a stock-water outage

- Where: [[src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage]], [[src/farmbench/tools/livestock/registry-livestock.ts]] water action `thaw`
- What: `stockWaterOutage` returns true whenever the latest trough check is `!clear` and `stockWaterClearDay !== day`, ignoring `waterQuality.heated` that `thaw` sets. After thawing, the outage persists and the filling/other water actions stay blocked.
- Fix: have `stockWaterOutage` consult the effective heater/frozen state (or clear the stale trough check on thaw), not only the historical check row.
- Re-verified: `src/farmbench/engine/livestock-husbandry.ts:1893-1913` and `src/farmbench/tools/livestock/registry-livestock.ts:2247-2309` (source-verified) - `thaw` sets `waterQuality.heated: true` and `frozenFraction: 0` but never `stockWaterClearDay`, and the outage branch reads only the latest check plus `stockWaterClearDay`.

### F-H4 — Rotation gate cannot see a forecast freeze and defaults to 10 C

- Where: [[src/farmbench/tools/registry/housing.ts]] `paddockTMinC` (`:68-82`), call sites of [[src/farmbench/engine/grazing.ts#checkRotation]]
- What: `paddockTMinC` ignores a caller `tMinC` (echoed as `ignoredArgs`, `housing.ts:611-614`) and returns `...?.tMinC ?? 10`. A failed weather read disables the `WATER_FROZEN` gate, and an agent cannot test a planned move against a forecast cold night.
- Fix: accept a bounded forecast day/`tMinC` override (or read `weatherForStateRead` for the target day) and never fall back to a positive temperature that masks a freeze.
- Re-verified: `src/farmbench/tools/registry/housing.ts:68-82,610-614` (source-verified) - `paddockTMinC` resolves the current day through `weatherForStateRead` (`:75-80`), still ignores a caller `tMinC` (echoed as `ignoredArgs`) and still falls back to `?? 10`; there is no forecast-day override.

## Medium

### F-M1 — Freeze computed from non-regime-aware weather in tools

- Where: [[src/farmbench/engine/water-operations.ts#waterSystemStatus]], [[src/farmbench/engine/water-operations.ts#checkStockWater]] (`dailyWeather`)
- What: the tick uses regime-aware `runWx`, but these tools call `dailyWeather(seed, day)` directly, so under a non-neutral climate regime the tool's frozen share differs from actual intake loss.
- Fix: use `weatherForStateRead({ seed, climate, yearIndex, day })` consistently.
- Re-verified: `src/farmbench/engine/water-operations.ts:264-267,537` vs `src/farmbench/engine/livestock.ts:400-405` (source-verified) - the tick uses `weatherForRunDay` (regime-aware), the tools use `dailyWeather`.

### F-M2 — Two usable-water formulas

- Where: [[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]], [[src/farmbench/engine/grazing.ts#paddockWaterShare]] vs [[src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd]]
- What: the tick uses `1 - frozen`, but the report and paddock use `1 - frozen * 0.9`. The report overstates drinkable water relative to the tick.
- Fix: export one `drinkableWaterShare(tMinC, heated)` and call it everywhere.
- Re-verified: `src/farmbench/engine/livestock-reserves.ts:325`, `src/farmbench/engine/grazing.ts:496` vs `src/farmbench/engine/livestock-tick-helpers.ts:208-216` (source-verified).

### F-M3 — Two heater authorities disagree

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]] vs [[src/farmbench/engine/water-operations.ts#waterSystemStatus]]
- What: `checkStockWater` reads only `heatedTroughs`; `waterSystemStatus` also reads `herd.waterQuality.heated` and `stockWaterClearDay`. The same herd can be "heated" in one and "frozen" in the other.
- Fix: share a single `heaterEffective(state, herd, day)` helper.
- Improved fix: a shared helper already exists - `effectiveWaterHeated({ herd, housing, waterOps })` (`src/farmbench/engine/livestock-husbandry.ts:728-738`) covers `herd.waterQuality.heated`, housing paddock heaters and `waterOps.heatedTroughs`. Use it in both `checkStockWater` and `waterSystemStatus` instead of the hand-rolled tests, and decide explicitly whether `stockWaterClearDay === day` (a same-day thaw marker, not a heater) should count; if kept, document it. Regression scenarios: a herd with `waterQuality.heated` but no `heatedTroughs` entry reads heated in both; a herd with only a housing paddock heater reads heated in both; an unheated herd reads frozen in both.
- Re-verified: `src/farmbench/engine/water-operations.ts:260-263,538` (source-verified) - the two heater tests still differ, and `effectiveWaterHeated` has no caller in this file.

### F-M4 — `waterSystemStatus` legacy branch ignores freeze

- Where: [[src/farmbench/engine/water-operations.ts#waterSystemStatus]]
- What: with no `water_system` structure and no failed pump, `supplyL` returns the raw reserve without applying `freezeFraction`. The contract says a frozen system stops stock water, but on this state it does not, so the `STOCK_WATER_FROZEN` notice never fires.
- Fix: always apply `(1 - freezeFraction)` to `supplyL`.
- Re-verified: `src/farmbench/engine/water-operations.ts:277-284` (source-verified) - the no-structure/no-failed-pump branch returns `reserve` unchanged; the freeze fraction is computed at `:264-267` but not applied.

## Low

### F-L1 — Rotation thresholds inconsistent and undocumented

- Where: [[src/farmbench/engine/grazing.ts#checkRotation]] (`frozen >= 0.5` refusal) vs [[src/farmbench/engine/grazing.ts#paddockWaterShare]] (`0.9` discount)
- Fix: define one freeze-threshold constant and document it in [[land-water#Water operations]].
- Re-verified: `src/farmbench/engine/grazing.ts:470-477,489-497` (source-verified) - refusal at `frozen >= 0.5`; the share still discounts `frozen * 0.9` with no shared constant.

### F-L2 — `grazePaddock` scales forage demand by water share

- Where: [[src/farmbench/engine/grazing.ts#grazePaddock]]
- What: a frozen trough reduces eaten forage silently; no thirst tier or mortality is produced here, so the welfare cost is invisible.
- Fix: surface the resulting thirst tier and feed it to the reserve/condition path.
- Re-verified: `src/farmbench/engine/grazing.ts:261-273,292-307` (source-verified) - demand is multiplied by `waterShare` and `GrazeResult` carries only `paddock`, `intakeKg`, `demandKg`, `overgrazed`.

### F-L3 — Notice names a nonexistent tool

- Where: [[src/farmbench/engine/water-operations.ts#checkStockWater]] and [[src/farmbench/engine/livestock-tick.ts#herdHasTickReserves]]
- What: messages say "use heat_trough or thaw"; no `heat_trough` tool exists.
- Fix: name `manage_water_ops` (action `heater`) and `manage_livestock` (water action `thaw`).
- Re-verified: `src/farmbench/engine/water-operations.ts:573` and `src/farmbench/engine/livestock-tick.ts:439` (source-verified) - `heat_trough` appears nowhere in the registry; the heater lives in `manage_water_ops` action `heater` (`tools/registry/water-operations.ts:180-208`).

### F-L4 — `setDrainageBlocked` is a state no-op

- Where: [[src/farmbench/engine/water-operations.ts#setDrainageBlocked]]
- What: it returns `ok: true` with the unchanged state; the registry compensates by writing through `setOutletBlocked`. A direct engine caller believes it blocked the outlet.
- Fix: either mutate through `setOutletBlocked` inside the function or return a code that says the caller must apply it.
- Re-verified: `src/farmbench/engine/water-operations.ts:677-700` and `src/farmbench/tools/registry/water-operations.ts:271-308` (source-verified).

---

## New findings (enhancement pass)

### NEW-01 - Trough check hides frozen state (and is fully silent when cash is short)
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/water-operations.ts` action `trough` (`:165-179`), `src/farmbench/engine/water-operations.ts#checkStockWater` (`:549-575`)
- Why: `checkStockWater` returns `clear`, `frozenFraction` and `costCents`, but the registry action returns only `{ id }` on success, so the agent cannot tell a frozen trough from a clear one or what it paid. Worse, the `STOCK_WATER_FROZEN` notice is only pushed when ice-breaking was actually charged (`paid !== state`); with insufficient cash the frozen trough produces `code: OK`, no notice and no state change. The only later cue is `waterOpsAlerts` replaying the persisted check.
- Fix: return the full `result.data` from the registry action, and always raise the frozen notice (stating that ice-breaking was not charged) or return an explicit `INSUFFICIENT_FUNDS` code instead of `OK`.
- Positive regression: a frozen trough with zero cash returns `OK` with `clear: false` and the frozen fraction, plus a notice, and posts no cost.
- Negative regression: a clear trough returns `clear: true`, posts no cost and raises no notice.

## Enhancement pass summary

- F-H1 Confirmed (water-operations.ts:528-597).
- F-H2 Confirmed (water-operations.ts:1005-1041; observe-alerts.ts:2485-2489,2637,3079-3086).
- F-H3 Confirmed (livestock-husbandry.ts:1893-1913; registry-livestock.ts:2247-2309).
- F-H4 Confirmed (housing.ts:68-82,610-614; ignored caller tMinC and `?? 10` remain, no forecast override).
- F-M1 Confirmed (water-operations.ts:264-267,537 vs livestock.ts:400-405).
- F-M2 Confirmed (livestock-reserves.ts:325; grazing.ts:496; livestock-tick-helpers.ts:208-216).
- F-M3 Confirmed; improved fix: use the existing `effectiveWaterHeated` helper (livestock-husbandry.ts:728-738).
- F-M4 Confirmed (water-operations.ts:277-284).
- F-L1 Confirmed (grazing.ts:470-477,489-497).
- F-L2 Confirmed (grazing.ts:261-273,292-307).
- F-L3 Confirmed (water-operations.ts:573; livestock-tick.ts:439).
- F-L4 Confirmed (water-operations.ts:677-700; registry water-operations.ts:271-308).
- NEW-01 New Medium: trough check hides frozen state and is silent when cash is short.
- Counts: confirmed 12, corrected 0, invalidated 0, new 1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-H1 | High | OPEN | `water-operations.ts:549-597`: the paid ice-breaking branch still posts only the ledger entry and notice; `stockWaterClearDay` is written only when `clear` (`:584-588`), so the trough stays frozen. No register fix. |
| F-H2 | High | OPEN | `observe-alerts.ts:2485-2489` still sets `RESERVE_REPORT_INPUT.tMinC = DEFAULT_ALERT_T_MIN_C = 10`, `reserveAlerts(state)` is called without `tMinC` (`:2637`), and `waterOpsAlerts` replays only frost arms plus `troughChecks.slice(-3)` (`water-operations.ts:1005-1041`). |
| F-H3 | High | OPEN | `livestock-husbandry.ts:1893-1913` still reads only the latest trough check plus `stockWaterClearDay`; `thaw` (`tools/livestock/registry-livestock.ts:2254-2316`) sets `waterQuality.heated`/`frozenFraction` but never the clear day. |
| F-H4 | High | OPEN | `paddockTMinC` (`tools/registry/housing.ts:73-87`) still ignores a caller `tMinC` (echoed via `ignoredTMinC` at `:699-702,712`) and falls back to `?? 10`; no forecast-day override. |
| F-M1 | Medium | OPEN | Tools still call `dailyWeather` (`water-operations.ts:264-265,537`) while the tick uses regime-aware `weatherForRunDay` (`livestock.ts:400-405`). No register fix. |
| F-M2 | Medium | OPEN | Two usable-water formulas remain: `1 - frozen * 0.9` at `livestock-reserves.ts:321-325` and `grazing.ts:496`, versus `1 - frozen` at `livestock-tick-helpers.ts:208-216`. |
| F-M3 | Medium | OPEN | Heater authorities still differ: `water-operations.ts:260-263` honours herd water quality and clear day, `:538` reads only `heatedTroughs`; `effectiveWaterHeated` (`livestock-husbandry.ts:728-738`) still has no caller there. |
| F-M4 | Medium | OPEN | `water-operations.ts:278-284`: with no `water_system` structure and no failed pump, `supplyL` is the raw reserve; `freezeFraction` (`:264-267`) is not applied. No register fix. |
| F-L1 | Low | OPEN | `grazing.ts:470-477` refuses at `frozen >= 0.5` while `:489-497` discounts by `1 - frozen * 0.9`; no shared constant and no `land-water#Water operations` documentation of the thresholds. |
| F-L2 | Low | OPEN | `grazing.ts:261-273` still multiplies forage demand by `waterShare`, and `GrazeResult` (`:292-307`) still carries no thirst tier or welfare signal. |
| F-L3 | Low | OPEN | `water-operations.ts:573` and `livestock-tick.ts:439` still say "use heat_trough or thaw"; no `heat_trough` tool exists (heater is `manage_water_ops` action `heater`, `tools/registry/water-operations.ts:180-208`). |
| F-L4 | Low | BY-DESIGN | `tools/registry/water-operations.ts:286-287` documents that `setDrainageBlocked` only locates/validates the field and the pure tile helper is the single writer; the registry applies `setOutletBlocked` itself (`:288-298`). Residual: a direct engine caller gets `ok: true` with unchanged state (`water-operations.ts:695-699`). |
| NEW-01 | Medium | OPEN | The registry `trough` action still returns only `{ id }` (`tools/registry/water-operations.ts:165-179`), and `checkStockWater` pushes the frozen notice only when ice-breaking was charged (`water-operations.ts:549-575`), so a frozen trough with short cash is silent. |
<!-- closure-pass:end -->
