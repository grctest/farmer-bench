# Verification - weather compounding and seasonal legacy

## Evidence base read this session

- `lat.md/` top-level design docs used: `weather.md`,
  `environmental-systems.md`, `land-water.md`, `crop-operations.md`,
  `precision-agronomy.md`, `tools.md`, `tool-plumbing.md`, `architecture.md`,
  `state-model.md`, `simulation.md`, `invariants.md`, `scoring.md` (through the
  cited sections), plus `tool-catalog.md`/`tool-domains.md` by symbol lookup.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- `README.md` and `CHANGELOG.md`.
- Source read: `engine/weather.ts`, `engine/weather-compound-disasters.ts`,
  `engine/events.ts`, `engine/events-breadth.ts`, `engine/agronomy.ts`,
  `engine/agronomy-field-weather.ts`, `engine/agronomy-charges.ts`,
  `engine/tile-drainage.ts`, `engine/water-rights.ts`,
  `engine/water-operations.ts`, `engine/phenology.ts`, `engine/crop-kill-gates.ts`,
  `engine/yield.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`,
  `engine/crop-completion-harvest.ts`, `engine/perennial-blocks.ts`,
  `engine/pests.ts`, `engine/soil-grading.ts`, `engine/observe-alerts.ts`,
  `engine/emergency-response.ts`, `engine/livestock-sale-gate.ts`,
  `engine/livestock-tick.ts`, `engine/livestock-depth.ts`, `engine/livestock.ts`,
  `engine/clock.ts`, `engine/facade.ts`, `engine/scoring.ts`,
  `engine/ledger.ts`, `engine/spatial/weather-field.ts`,
  `engine/spatial/grid-tick.ts`, `engine/run-config.ts`,
  `engine/work-windows.ts`, `catalog/data/events/events.json`, and the
  registry/handler files cited in the gates.
- Prior `prompt_results/` reports in the target folder were read as
  **historical** leads only and are superseded by this set.

## Source-derived checks performed

1. Traced `TOOL_REGISTRY` -> registry handler -> engine function -> tick system
   for the weather/tool surface (`tools/registry/events.ts`,
   `infrastructure.ts`, `water-operations.ts`, `work-windows.ts`,
   `registry-work-order-harvest.ts`, `registry-work-orders.ts`,
   `registry-work-order-planting.ts`: cited in the gate documents).
2. Confirmed `settleFieldWeatherAndSoil` is called from
   `agronomy.ts#createAgronomySystem` (1354), and that the per-field loop is the
   live settlement path (the exported helper is not a parallel authority).
3. Confirmed `compoundLossFactor` (1428) is consumed at `agronomy.ts` 1620 and
   applied only to `thermalQuality` (2020-2031).
4. Confirmed `liveHazardTriggersEnabledFor` (run-config.ts 310) and its
   consumers (events.ts 771-773, 818-832).
5. Confirmed `assertFrostHarvestGateParity` (weather.ts 1528) is called only by
   `water-operations.ts#frostHarvestGateForField` (810), and that the wrapper has
   no production caller (grep over `src/`).
6. Confirmed `DEEP_COMPACTION_ANNUAL_PERSISTENCE` is used only by
   `deepCompactionCarryover` and that its only caller is
   `deepCompactionCarryoverAlerts`.
7. Confirmed `gridQualityFactorFor` (grid-tick.ts 274) is multiplied into
   `cumulativeQuality` at harvest (crop-completion-harvest.ts 658-673).
8. Confirmed `replant_field` writes `cumulativeQuality: REPLANT_YIELD_FACTOR`
   (0.85) and `qualityHistory: []` (emergency-response.ts 219-255).
9. Confirmed `waterFreezeFraction` and `heatIntakeFactor` reach the livestock
   tick, and that `livestock.ts` resolves weather without persisted hazards.
10. Confirmed `forecastWeather`/`forecastWeatherWithConfidence` are pure and
    that `forecastIntervalCoverage` skips future target days.
11. Confirmed `state.events` is appended without pruning and scanned by
    `activeHazardCount`/`compoundLossFactor`.
12. Confirmed the clock rolls years without clearing state
    (`clock.ts#advancePhase`, 125-130) and that `horizonDays` accepts up to 3650
    (`runner/results.ts`).

## Mandatory weather-case cross-reference

| Required case | Where covered | Verdict |
|---|---|---|
| Heat then flood | `causal-chain-matrix.md` row "Severe/repeated: heat then flood"; Gate 4 spread ledger | PARTIAL - compound multiplier only on the thermal channel; F-10-03 |
| Drought then frost | matrix row "Drought then frost"; `agronomy.ts` 1275-1292, 232-246 | PASS - soil depletion, frost GDD zeroing and kill gates are live |
| Wind then hail then replant | matrix row "Wind then hail then replant"; `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` 132-165 | PARTIAL - wind event does not lodge (F-10-11); replant resets quality (F-10-06) |
| Hail / frost / snow | matrix "Cross-entity: hail swath"; Gate 1/6 frost; `weather.ts#frostHarvestGate` | PARTIAL - hail and frost settle; frost parity assertion has no live caller (F-10-01); "snow" is realised only through blizzard/winter_storm cold and structure damage, with no separate snow crop settlement |
| Livestock heat / cold | matrix "Livestock heat/cold"; `livestock-tick.ts` 840-984 | PARTIAL - intake/freeze/health live; heat-dome uplift not passed (F-10-02) |
| Tile / pipe failure | matrix rows "Neglected tile blowout", "Neglected winterisation"; Gate 7 | PASS - one-time repair records and notices |
| Pest / disease carry-over | matrix "Pest/disease carry-over"; `crop-quality.ts#rotationPathogenPressure` | PASS for rotation history/seedbank; pressure itself is not persisted |
| Perennial loss | matrix "Perennial winter loss"; `perennial-blocks.ts` | PASS |
| Forecast misuse | matrix "Bypass: forecast-as-fact"; `weather.ts#forecastIntervalCoverage` | PASS - no mutation |
| Compaction advisory | matrix "Compaction advisory"; `soil-grading.ts`, `observe-alerts.ts` | PASS for the two distinct ids; F-10-04 for the un-settled carry |

## Committed-artifact consistency notes

- `lat.md/weather.md` states `HEAT_DOME_REQUIRED_HOT_DAYS` is "1 day"; the
  current source constant is 5 (`src/farmbench/engine/events.ts` 534). The
  source is authoritative here; the doc is stale. This is an artifact drift, not
  a code finding, and `lat.md/` was not modified.
- `lat.md/weather.md`'s claim that frost-harvest gating is delegated through
  `frostHarvestGateForField` is true of the symbol but not of a live caller
  (F-10-01).

## Authorized probe evidence

**None.** No probe was authorized in this audit. No tool call, dispatcher call,
test, lint, typecheck, `lat check`, full check or provider was run. There are no
probe transcripts or hashes to record.

## Replay / year-boundary assertions (source-derived)

- Determinism: every draw is stateless and addressed by seed/stream/day/phase/
  index (`core/rng.ts#uniform`), so a replay reproduces the same weather.
- Year boundary: `advancePhase` returns `yearIndex + 1, day 1` with no state
  clearing; `computeNav`, `settleFieldWeatherAndSoil`, the field-history readers
  and `assertStateInvariants` all read the same persisted `FarmState` in the new
  year.
- No reset of soil water/compaction, runoff stamps, tile/pipe repair records,
  rotation history, perennial yield history or herd condition was found.
- Deep compaction's persisted value does not decay, although the alert projects
  0.9/year (F-10-04); this is a disclosed carry, not a silent reset.
- A 730-day run is a supported configuration, but was not executed.

## Explicit non-re-probed statements

- Runtime was **not** re-probed: no 365-day or 730-day run, no compound campaign,
  no disaster arm, no repair, no harvest, no snapshot replay and no provider run
  was executed.
- All verdicts are **source-verified** or **committed-artifact**; none is
  **runtime-probed**.
- Economic magnitudes (loss size, profitability, NAV deltas) are not measured
  here; only the settlement structure and its bounds are verified.
