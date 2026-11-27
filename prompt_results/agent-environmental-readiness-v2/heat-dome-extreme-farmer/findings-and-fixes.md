# Findings and fixes — heat-dome extreme farmer

Source-first v2 re-audit. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| D-01 | **Critical** | Five-day ≥35 °C trigger never occurs on seeds 1–3 (max 32.8/33.2/33.6; best streak 0), so no dome event is ever created. | 3, 4, 6, 7 |
| D-02 | **Critical** | `applyClimateRegime` does not inject the catalogued multi-day dome; weather generation and event arming are uncoupled. | 3 |
| D-03 | **High** | Dome severity bands (`cornPollinationLossPerDay 0.05–0.1`) have no crop consumer; `extremeSeverityMidpoint` is uncalled in production. | 4, 6 |
| D-04 | **High** | `compoundFactor` is stamped but only prices notices/asset loss, not crop stress; ceilings are inconsistent. | 5 |
| D-05 | Medium-High | Trigger uses strict `=== 5`, so a 6-day dome is missed; armed status is seed-dependent with no arming tool. | 2, 3 |
| D-06 | Medium | Observation omits return interval/magnitude; `get_climate` missing from fallback JSON; observation weather is regime-blind. | 1 |
| D-07 | High | All seeds unprofitable; counterfactual is a 160-vs-40 bu/ac injection. | 7 |

## D-01 — Critical — trigger unreachable

- **Evidence [runtime-probed]:** max tMax 32.8/33.2/33.6 °C for seeds 1/2/3; 0 days ≥35 and best ≥35 streak 0. [source-verified] `events.ts:322-327` requires `hotDayStreak(...) === HEAT_DOME_REQUIRED_HOT_DAYS` with `HEAT_DOME_TRIGGER_TEMP_C = 35` (`:155-158`).
- **Fix:** change `===` to `>=`, and add a fixed-seed scenario/arming tool that injects dome temperatures; assert an event fires.

## D-02 — Critical — no weather injection

- **Evidence [source-verified]:** `weather.ts#applyClimateRegime:1104-1185` and `#applyClimateRegimeState:1522-1576` apply regime multipliers and a one-day summer `heatSpike` (5–9 °C on a bernoulli draw), but never a multi-day dome band; `events.ts#hotDayStreak:171-176` separately reads `weatherForRunDay`.
- **Fix:** couple the event window to `applyClimateRegimeState` via a bounded, severity-scaled tMax uplift persisted on climate state, sharing one weather authority.

## D-03 — High — impact bands cosmetic

- **Evidence [source-verified]:** `calibrated-weather.ts:313-321` publishes `cornPollinationLossPerDay: [0.05,0.1]`; `extremeSeverityMidpoint:383-395` has no production caller; agronomy uses `FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) at `agronomy.ts:1319-1324`, not the dome band.
- **Fix:** wire the midpoint into the flowering-heat multiplier inside an active dome window without double-counting.

## D-04 — High — compounding not causal for crops

- **Evidence [source-verified]:** `compoundEventFactor:813-819` stamped at `events.ts:411-415`; consumers are `eventSeverityMagnitude:89-98`, `eventLossCents`, notices and observation only. Agronomy reads `isEventActive`/`activeEventSeverity` without the factor.
- **Fix:** pass `compoundFactor` into the crop stress path; align `EVENT_MAGNITUDE_CEILING=1.5` with the compound cap 2 in one published band.

## D-05 — Medium-High — strict equality and no arming tool

- **Evidence [source-verified]:** `events.ts:326-327` uses `=== 5`; `enabledExtremePack` is persisted state (`weather.ts:123-128`) with no public tool. `[runtime-probed]` only seed 3 rolls armed.
- **Fix:** use `>=` and expose an arming tool/scenario.

## D-06 — Medium — observation gaps

- **Evidence [source-verified]:** weather view publishes `heatDome.armed/hotDayStreak/triggerTempC/requiredHotDays` (`observe-views.ts:1496-1501`) but not interval/magnitude; `get_climate` is registered (`advanced-systems.ts:1794`) but absent from `input-schema-fallbacks.json#tools`; observation uses `dailyWeather` (`:1451`) not `weatherForRunDay`.
- **Fix:** add interval/magnitude fields, fall back to regime-aware weather, and add `get_climate` to the fallback JSON.

## D-07 — High — proxy profit

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `cropLens('heat-dome-extreme-farmer', ..., 160, 40, ['shaded','heat-dome'])` (`lifecycle-drivers-environmental.ts:759-762`) → `cropTransform:272-304`.
- **Fix:** real dome driver/counterfactual with a NAV band and seed floor.

## Resolved since the prior audit

- Dome trigger/arming/staged observation and compound stamping are implemented (`events.ts:163-194,305-345,411-415`; `observe-views.ts:1496-1501`).
- Magnitude band and calibrated severity table exist (`events-breadth.ts:20`; `calibrated-weather.ts:313-321`).
- All extremes are enabled by default (`calibrated-weather.ts:371-380`).

## Recommended fix order

1. **D-01, D-02** — make the dome fire on a fixed seed with real weather injection.
2. **D-03, D-04** — route severity and compounding into crop stress.
3. **D-05, D-06** — trigger semantics, arming tool, observation parity.
4. **D-07** — real counterfactual and seed floor.
