# Findings and fixes — drought-heat-at-bloom farmer

Severity order: Critical → High → Medium-High → Medium → Low. Re-derived from current source.

## F34-01 — High — Anthesis heat thresholds effectively unreachable

**Evidence:** `src/farmbench/engine/timing-curves.ts:436-458` thresholds 35 °C (corn/soy) / 32 °C (small grains); `agronomy.ts:1109-1121` needs threshold+3 and ≥2 hot days; `weather.ts:334` summer normals tMax ≤30; seed-1 probe max 32.8 °C, 0 days ≥35; `events.ts:154-157` heat dome needs 5 consecutive ≥35 days; heat spike 5% in `weather.ts:1042-1044`.
**Why it blocks:** "Extreme heat at anthesis blasts pollination" never fires in a normal scored year for seed 1.
**Fix:** Calibrate thresholds/spike probability so at least one heat-kill event is reachable on common seeds, or arm the kill from a rolled `heat_dome` event instead of a 5-day streak.

## F34-02 — High — No fixed-seed profitable drought/heat hedge

**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 (a drought year) `profitCents:-470673`, `profitable:false`; no drought/heat apiary `mechanicScenarios`; `runner/lifecycle-drivers-environmental.ts:11,66-80` only varies `honey_grade`.
**Why it blocks:** Prompt §3.7 has no season-level proof that hedging pays.
**Fix:** Publish paired regime scenarios and counterfactual NAV/profit in the reference baseline.

## F34-03 — Medium-High — Drought desiccation floor prevents near-zero nectar

**Evidence:** `apiary-quality.ts:102-105` `Math.max(0.3, 1 - 0.7*severity)`; `bees.ts:767-777` severity 0.8 event / 0.6 regime → factor 0.44 / 0.58.
**Why it blocks:** Dry regimes cut honey by ~half, not to near zero as the lens requires.
**Fix:** Lower the floor and/or raise regime severity; assert the intended minimum in a test.

## F34-04 — Medium — Advisory/settlement forage inputs diverge during drought

**Evidence:** `registry-livestock-bees-actions.ts:1348-1352` omits `droughtSeverity`; `bees.ts:939-947,1325-1333` includes it; `agronomy.ts:673` zeroes precip under drought.
**Why it blocks:** The agent cannot forecast honey/contract losses from the advertised index.
**Fix:** Extract a single `forageIndexForState` helper used by advisory, tick and settlement; align crop pollination precip handling.

## F34-05 — Medium — Flowering-heat alert names unregistered tool

**Evidence:** `src/farmbench/engine/observe-alerts.ts:846-857` `enablingTool: 'get_field_status'`; registered read is `get_fields` (`tools/registry/observe.ts:287`).
**Why it blocks:** The risk signal's suggested follow-up fails.
**Fix:** Register an alias or correct the string.

## F34-06 — Low — Dead legacy heat curve and stale duplicate file

**Evidence:** `timing-curves.ts:234-246` `floweringHeatFactor` has no production callers (live is `floweringHeatYieldFactor:461`); `src/farmbench/engine/agronomy.ts.new` is a known stale copy (`scripts/check-architecture.ts:119`).
**Why it blocks:** Misleads source-level audits about which heat curve runs.
**Fix:** Remove both dead artifacts.

## Resolved since the prior audit

- Year 0 no longer forced neutral: `weather.ts#climateRegimeForYear:711-740`, `advanceClimateState:890-934` (seed-1 probe → drought).
- Regimes mutate weather/humidity: `weather.ts#applyClimateRegime:983-1044`, `#applyClimateRegimeState:1401-1455`.
- Calibrated heat curve live: `timing-curves.ts#floweringHeatYieldFactor` called at `agronomy.ts:1033-1038`; anthesis heat kill at `agronomy.ts:1109-1121`.
- Drought reaches apiary honey and settlement: `bees.ts:767-777,939-947,1325-1346`.
- Weather/climate/heat perception: `observe.ts:904-942`; `observe-alerts.ts:846-857`.

## Recommended fix order

1. F34-01 (make anthesis heat reachable) and F34-02 (publish profitable hedge scenario).
2. F34-03 (deeper desiccation) and F34-04 (single-source advisory/settlement).
3. F34-05 (tool alias), then F34-06 (dead-code cleanup).
