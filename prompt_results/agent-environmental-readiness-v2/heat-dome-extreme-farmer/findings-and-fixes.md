# Findings and fixes — heat-dome extreme farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Seven stale findings re-verified: four OPEN, three PARTIAL/RESOLVED. New public tooling (`arm_disaster_campaign`, `get_extreme_outlook`, `get_disaster_campaign`) resolves the stale arming/observation gaps, but the dome still cannot fire from weather on the audited seeds and neither severity nor compounding reaches crop stress.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| D-01 | Critical | Heat-dome trigger unreachable | OPEN | [R][S] |
| D-02 | Critical | No multi-day weather injection | OPEN | [S] |
| D-03 | High | Impact bands not causal for crops | PARTIAL | [S] |
| D-04 | High | Compounding not causal for crops | OPEN | [S] |
| D-07 | High | Proxy profit | OPEN | [A][S] |
| D-05 | Medium-High→Medium | Strict `===5`; arming tool now exists | PARTIAL | [R][S] |
| D-06 | Medium→Low | Interval/magnitude now published | MOSTLY RESOLVED | [S] |

### D-01 — Trigger unreachable
[R] Seeds 1/2/3 max tMax 32.8/33.2/33.6 °C, 0 days ≥35 °C, worst streak 2. [S] `events.ts:505-526` requires `hotDayStreak === 5` at 35 °C.
**Fix:** `>=` plus deterministic scenario injection; assert firing.

### D-02 — No multi-day injection
`applyClimateRegime`/`applyClimateRegimeState` (`weather.ts:1118-1191,1522-1590`) apply multipliers and a one-day heatSpike; `hotDayStreak` reads `weatherForRunDay` separately. [S]
**Fix:** couple the event window to a bounded severity-scaled tMax uplift on one weather authority.

### D-03 — Impact bands partial
NEW [S]: `get_extreme_outlook` publishes `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay') = 0.075` (`tools/registry/events.ts:137-140`). OPEN [S]: agronomy uses `FLOWERING_HEAT_RULES`/local tMax, not dome-window severity.
**Fix:** wire midpoint into the flowering-heat multiplier inside an active dome window.

### D-04 — Compounding not causal
`compoundEventFactor` stamped (`events.ts:606-615`), published (`events.ts:195`), consumed by eventLoss/notices/observation only; agronomy ignores it. [S]
**Fix:** pass `compoundFactor` into crop stress; align magnitude ceiling 1.5 with compound cap 2.

### D-07 — Proxy profit
`cropLens('heat-dome-extreme-farmer', …, 160, 40, …)` (`lifecycle-drivers-environmental.ts:762-765`); artifact delta 1,920,000; seeds `profitable:false`. [A][S]
**Fix:** real dome driver and profitable seed.

### D-05 — Partial: strict equality; arming resolved
OPEN [S]: `events.ts:525` `=== HEAT_DOME_REQUIRED_HOT_DAYS`. RESOLVED [S]: `arm_disaster_campaign` with `eventId` stages any catalog event on a future day (`tools/registry/events.ts:228-262`).
**Fix:** use `>=` and assert a 6-day dome fires.

### D-06 — Mostly resolved
`get_extreme_outlook` now publishes trigger, `annualProbability` (interval) and severity magnitude (`events.ts:94-147`). [S] Residual [S]: `get_climate` absent from fallback JSON; observation uses `dailyWeather`.

## Previously reported — now resolved (verified)

Catalogued dome trigger/arming/staged observation and compound stamping (`events.ts:163-206,302-417`) [S]; magnitude band and calibrated severity table, all extremes enabled by default (`events-breadth.ts:15`, `calibrated-weather.ts:283-321`) [S].

## Confirmed working (not findings)

`hotDayStreak` astronomy-free but deterministic from seeded weather [S][R]; `extremeAnnualProbability`/`extremeEnabled` named helpers [S]; heat-kill path mutates stand with `deathCause:'heat'` [S]; `get_disaster_campaign` publishes compound factor [S].

## Recommended fix order

D-01 + D-02 → D-03 + D-04 → D-05 → D-07.
