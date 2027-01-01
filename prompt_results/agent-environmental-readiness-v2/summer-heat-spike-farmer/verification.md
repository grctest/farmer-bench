# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
plus fixed-seed runtime probes and the relevant unit suites.

## Environment

- Bun 1.5.0 (repo pins 1.3.14 in `package.json`), Linux x64.
- Seed used for all dispatcher and engine probes: `1` (plus a 40-seed scan in
  the trigger probe).
- No live model provider was invoked; no source, catalog, test, config, or
  `lat.md/` file was modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#HEAT_SPIKE_PROBABILITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#HEAT_SPIKE_MIN_UPLIFT_C` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#HEAT_SPIKE_MAX_UPLIFT_C` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 94 |
| `src/farmbench/engine/weather.ts#climateRegimeForYear` | yes | yes | yes | 5 |
| `src/farmbench/engine/weather.ts#heatSpikeUpliftC` | yes | yes | **no** (private) | 4 |
| `src/farmbench/engine/weather.ts#heatSpikeUpliftForDay` | yes | yes | yes | 1 |
| `src/farmbench/engine/weather.ts#applyClimateRegime` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#applyClimateRegimeState` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#weatherForRunDay` | yes | yes | yes | 80 |
| `src/farmbench/engine/weather.ts#weatherForStateRead` | yes | yes | yes | 30 |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` | yes | yes | yes | 5 |
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | yes | yes | yes | 6 |
| `src/farmbench/engine/safety-system.ts#HEAT_STRESS_TEMP_C` | yes | yes | yes | 7 |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | yes | no (internal) | 2 |
| `src/farmbench/engine/labor-system.ts#injuryRiskFor` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 40 |
| `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` | yes | yes | yes | 8 |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | 9 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#heatSpikeUpliftForDay` | yes | yes | yes | 1 |

## Source files cited

- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/timing-curves.ts` — present
- `src/farmbench/engine/crop-kill-gates.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/livestock-ration.ts` — present
- `src/farmbench/engine/livestock-tick.ts` — present
- `src/farmbench/engine/livestock.ts` — present
- `src/farmbench/engine/safety-system.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/labor-performance.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/engine/run-config.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/weather.md#Climate regimes` | yes |
| `lat.md/crops.md#Planting timing and weather losses` | yes |
| `lat.md/community-welfare.md#Animal care` | yes |

## Probe ledger

All probe scripts live in `probes/` and were run with `bun` on seed 1; the JSON
outputs are committed beside them as `.out` files.

| Probe | Output | What it exercised | Headline result |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | `.out` | `get_observation`, `get_weather_forecast`, `get_climate`, `get_field_status`, `get_safety_status`, day 158→160 observation | Band present in `weather` and `infrastructure.derived`; forecast tool lacks the band; day-160 forecast 29.0 vs truth 34.8 |
| `probes/probe-trigger.seed1.ts` | `.out` | 40-seed × 365-day `heatSpikeUpliftForDay` / `weatherForRunDay` / `dailyWeather` scan | 165 spike days; 0 outside months 6–8; uplift ∈ [5,9]; tMin = 0.4·tMax; regime-blind means 3.33–4.53 |
| `probes/probe-crop-reach.seed1.ts` | `.out` | real `createAgronomySystem` one-tick path, `evaluateCropKillGates`, `grainTestWeightBand`, `harvestGradeForCrop` | day 143 local 38.4 °C → stand failed heat, q 0.02, US No. 2; other spike days grade 0.925 |
| `probes/probe-animal-worker.seed1.ts` | `.out` | `heatIntakeFactor`, `heatFactorForHerd`, `heatInjuryFactor`, `get_safety_status`, `get_worker_performance`, alerts | intake 0.853 at 34.8 °C; barn 0.897–0.927; `heatFactor` 1.224; no worker heat alert; injury readout ignores heat |
| `probes/probe-profit.seed1.ts` | `.out` | paired same-seed 60→186 corn run with/without uplift, `computeNav` | q 0.6221→0.02; growingCrops NAV −199,455 c; total NAV −373,871 c |

## Unit suites run

```
bun test tests/unit/engine/enh-slice-18.test.ts \
         tests/unit/engine/environmental-hazard-settlement.test.ts \
         tests/unit/engine/flowering-heat-kill.test.ts
# -> 41 pass, 0 fail (bun test timeout extended to 60s; the grid path is slow)

bun test tests/unit/p2-environmental-observability.test.ts
# -> 9 pass, 1 fail: pre-existing, unrelated (vernalization hours/shortfall),
#    not on the heat-spike path. The spike-band test passes.
```

Other files run in the combined pass (`w5-crop-environment-wiring`,
`deferred-wiring`) had unrelated failures/timeouts; they are outside the scope
of this lens and were not modified.

## Limitations

- A full 1,460-tick dispatcher replay with the 1 m grid was not run (≈1.2 s per
  agronomy tick on this box, ≈1.5 h/year). The paired profit probe uses a
  grid-stripped agronomy+climate year and stops at day 186.
- The same-seed "no spike" counterfactual cancels `tMax` exactly via the
  persisted regime delta; `tMin` differs by ~0.1 × uplift on spike days.
- The `heat-dome` uplift path is adjacent and only spot-checked; the seeded
  spike is the subject of this audit.

## Summary

- Anchors checked: 24
- Missing anchors: 0
- Unexported anchors: 2 (`heatSpikeUpliftC`, `rollInjury`; both internal by design)
- Zero-caller exported helpers: 1 (`heatSpikeUpliftForDay`)
- lat.md references unresolved: 0
- Probes executed: 5 / 5

## Implementation re-verification (2026-12-30)

Targeted commands run after implementing all findings (no full suites):

```
bun test tests/unit/engine/summer-heat-spike-readiness.test.ts
# -> 6 pass, 0 fail (33 expect calls)

bun test tests/unit/engine/enh-slice-18.test.ts \
         tests/unit/p2-environmental-observability.test.ts
# -> 17 pass, 1 fail: pre-existing unrelated vernalization qualityHistory error
#    in p2-environmental-observability; spike-band and parity tests pass

bun test --timeout 60000 tests/unit/engine/flowering-heat-kill.test.ts
# -> 27 pass, 0 fail

bun test --timeout 30000 tests/unit/engine/environmental-hazard-settlement.test.ts
# -> 11 pass, 0 fail

bun test tests/unit/engine/worker-performance.test.ts \
         tests/unit/enabling-tool-integrity.test.ts
# -> 21 pass, 1 fail: pre-existing unrelated get_apiary_status unknown tool
#    (not on the heat-spike path)

bunx biome check --write <12 touched src files + new test>
# -> formatted; no errors (pre-existing warnings only)
```

Ad-hoc checks (bun, seed 1):

- `createRun({ seed: '1' })` -> `get_climate` returns regime `neutral` on day 1 (F-11).
- Day-159 `get_weather_forecast({days:1})` -> day-160 point `tMax 32.4 C`
  vs truth `32.8 C`, so the forecast is no longer spike-blind (F-02).
- Day-160 `environmentalReadinessAlerts` herd alert quotes
  `today (day 160): peak tMax 32.8C (32C threshold; today 32.8C)` (F-15).
- `heatSpikeUpliftForDay('1', 160, 'neutral') = 5.4`, applied `tMax 32.8` (F-07/F-16).
- `heatInjuryFactor(60, 90) <= 1.6`; `heatInjuryFactor(36, 85) > heatInjuryFactor(36, 30)` (F-05).

Intentional calibration deltas (not regenerated as golden hashes):

- Heat-spike probability is now regime-aware (`heat` 0.10, `drought` 0.07,
  `neutral` 0.05, `wet` 0.04, `cool` 0.03), so non-neutral-regime seeds will
  have different spike days than the old flat 5% roll.
- `heatInjuryFactor` caps at 1.6 and adds a humidity scale (1.1/1.25/1.5), so
  very hot days above ~39.5 °C no longer exceed the cap.
