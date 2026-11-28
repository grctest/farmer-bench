# Findings and fixes — heat-dome extreme farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| D-01 | **Critical** | Heat-dome trigger unreachable | OPEN | 3,4,6,7 |
| D-02 | **Critical** | No multi-day weather injection | OPEN | 3 |
| D-03 | **High** | Impact bands cosmetic | OPEN | 4,6 |
| D-04 | **High** | Compounding not causal for crops | OPEN | 5 |
| D-05 | **Medium-High** | Strict equality and no arming tool | OPEN | 2,3 |
| D-06 | **Medium** | Observation gaps | OPEN | 1 |
| D-07 | **High** | Proxy profit | OPEN | 7 |

## D-01 — Critical — Heat-dome trigger unreachable (OPEN)

- **Evidence [runtime-probed]:** Max tMax 32.8/33.2/33.6 °C for seeds 1/2/3; 0 days ≥35 °C; worst ≥35 streak 2. [source-verified] `events.ts:334-339` requires `hotDayStreak === 5` with trigger 35 °C (`:168-170`).
- **Why it blocks:** The catalogued dome never fires, so no impact, settlement, or planning consequence exists.
- **Fix:** Change `===` to `>=` and add a fixed-seed scenario/arming tool that injects dome temperatures; assert an event fires.

## D-02 — Critical — No multi-day weather injection (OPEN)

- **Evidence [source-verified]:** `applyClimateRegime`/`applyClimateRegimeState` (`weather.ts:1104-1185,1522-1576`) apply multipliers and a one-day summer heatSpike, never a multi-day dome band; `hotDayStreak` separately reads `weatherForRunDay` (`events.ts:171-193`).
- **Why it blocks:** Weather generation and event arming are uncoupled.
- **Fix:** Couple the event window to regime state via a bounded severity-scaled tMax uplift on one shared weather authority.

## D-03 — High — Impact bands cosmetic (OPEN)

- **Evidence [source-verified]:** `calibrated-weather.ts:313-321` publishes `cornPollinationLossPerDay [0.05,0.1]`; `extremeSeverityMidpoint:383-395` has no production caller; agronomy uses `FLOWERING_HEAT_RULES`.
- **Why it blocks:** The dome severity never reaches development or yield.
- **Fix:** Wire the midpoint into the flowering-heat multiplier inside an active dome window without double-counting.

## D-04 — High — Compounding not causal for crops (OPEN)

- **Evidence [source-verified]:** `compoundEventFactor:825` stamped at `events.ts:423-427`; consumers are severity/loss, notices and observation only; agronomy ignores the factor.
- **Why it blocks:** Overlapping hazards do not compound crop stress.
- **Fix:** Pass `compoundFactor` into the crop stress path; align `EVENT_MAGNITUDE_CEILING=1.5` with the compound cap 2.

## D-05 — Medium-High — Strict equality and no arming tool (OPEN)

- **Evidence [source-verified]:** `events.ts:338` uses `=== 5`; `enabledExtremePack` is persisted state with no public arming tool.
- **Why it blocks:** A 6-day dome is missed and an agent cannot deliberately arm the scenario.
- **Fix:** Use `>=` and expose an arming tool or run-config scenario on the audit seed.

## D-06 — Medium — Observation gaps (OPEN)

- **Evidence [source-verified]:** Weather view publishes armed/streak/trigger/required days but not interval/magnitude; `get_climate` registered (`advanced-systems.ts:1794`) but absent from fallback JSON; observation uses `dailyWeather`.
- **Why it blocks:** Return interval and magnitude cannot inform planning.
- **Fix:** Add interval/magnitude fields, regime-aware weather fallback, and `get_climate` to fallback JSON.

## D-07 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("heat-dome-extreme-farmer", …, 160, 40, …)` (`runner/lifecycle-drivers-environmental.ts:759-762`).
- **Why it blocks:** No fixed-seed reward for dome planning.
- **Fix:** Real dome driver/counterfactual with NAV band and seed floor.
## Previously reported — now resolved (verified in current source)

- Dome trigger/arming/staged observation and compound stamping are implemented (`events.ts:163-206,302-417`).
- Magnitude band and calibrated severity table exist (`events-breadth.ts:15`; `calibrated-weather.ts:283-321`); all extremes enabled by default.
- NEW this pass: `droughtActiveForState` and compound-disaster run-config campaigns exist, but no dedicated heat-dome campaign or public arming tool resolves D-01/D-05.

## Recommended fix order

1. D-01, D-02 — make the dome fire on a fixed seed with real weather injection.
2. D-03, D-04 — route severity and compounding into crop stress.
3. D-05, D-06 — trigger semantics, arming tool, observation parity.
4. D-07 — real counterfactual and seed floor.
