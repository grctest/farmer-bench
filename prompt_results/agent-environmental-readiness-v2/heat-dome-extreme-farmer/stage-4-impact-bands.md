# Stage 4 — Impact bands

**Verdict: Notices and magnitude summaries exist, but the dome's calibrated impact bands do not reach crop development, flowering or yield.** The catalog says the dome should cut corn pollination 5–10%/day; no production path reads that number.

## Design intent

`lat.md/events-markets#Event magnitude and breadth` says the layer transforms events into observable bounded effects and asserts hidden causality is not applied there; the persona expects magnitude bands to map to real stress.

## Traced caller chain

`CALIBRATED_EXTREMES.heat_dome.severityBands` (`calibrated-weather.ts:316-319`) → `extremeSeverityMidpoint` (`:383-395`) [no production caller]; live crop stress instead flows through `agronomy.ts:1300-1324` using `FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) and `HEAT_DOME_TRIGGER_TEMP_C`, not the dome severity.

## What works (source-verified)

- Severity bands are published with sources and tolerances (`calibrated-weather.ts:276-321`); `extremeSeverityMidpoint` returns the midpoint (e.g. 0.075 corn pollination loss/day).
- `eventSeverityMagnitude` (`events.ts:89-98`) combines event severity with a compound factor and is used for priced event loss (`events-breadth.ts#eventLossCents:120-140`).
- If a stand is flowering and hot, `floweringHeatYieldFactor` still applies a stage-specific loss (`agronomy.ts:1319-1324`) — but from the generic heat rules, not the dome band.

## What is broken / missing for an AI agent (source-verified / runtime)

- `[runtime-probed]` With zero ≥35 °C days, even the generic flowering-heat path is neutral for corn/soybean (see flowering-heat audit F-01), so the dome contributes nothing to crop state in the example year.
- `extremeSeverityMidpoint` is not called outside tests/band checks (source scan), so the 0.05–0.1 band is informational only.
- `EVENT_MAGNITUDES.heat_dome` midpoint 1.0 (`events-breadth.ts:20,56-67`) feeds stock-out/loss arithmetic, not crop stress.

## How to fix

Wire `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` into the flowering-heat multiplier for stages inside an active dome window (bounded and stacked, not double-counted with `FLOWERING_HEAT_RULES`), and use `eventSeverityMagnitude` to scale the multi-day temperature uplift. Add a band test that a dome-active flowering stand loses yield in the published 5–10%/day range.
