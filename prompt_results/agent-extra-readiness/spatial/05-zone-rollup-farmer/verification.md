# Verification

Audit of `prompts/extra-prompts/spatial/05-zone-rollup-farmer.md` against the
tree as of 2026-12-29. Fixed seed `1`, ruleset `realism_v1`.

## Method

- Read `README.md` and the non-test `lat.md` docs named by the prompt:
  `lat.md/spatial-internals.md#Cell nutrient and spray health`,
  `lat.md/engine-support.md#Zones and spatial readers`,
  `lat.md/spatial-realism.md#Field zones`, `lat.md/scoring.md`,
  `lat.md/simulation.md`, plus the related `#Zone commits and spatial health`
  and `#Grid truth` sections.
  (`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.)
- Traced every helper named by the prompt to its live caller and observable
  effect in `src/`.
- Ran four fixed-seed `--seed 1` probes through the live dispatcher / engine
  (`probes/`), each captured to a `.out` JSON file.
- Read the committed seed-1 full-year realism artifacts instead of running a
  365-day live year (see Limitations).

## Evidence classes

- `runtime-probed` — `probes/*.seed1.out` (dispatcher calls
  `get_management_zones`, `get_zone_detail`, `get_nav_breakdown`,
  `get_grid_status`, `advance_one_day`, plus direct engine calls to
  `qDayForCell`, `closeDayCell`, `accumulateQualityTick`, `qDayRollup`,
  `rollupZoneScalars`, `cachedZoneMean`, `computeNav`, `zoneCropValues`,
  `zoneGrowingLines`).
- `source-verified` — file/symbol reads and `rg` caller scans in `src/`.
- `doc-verified` — `lat.md` and root `README.md`.
- `committed-artifact` — `realism/bench/bench.json`,
  `realism/baseline/2026-12-01/baseline.perf.json`,
  `docs/reference/scripted-year-baseline.json`.

## Live-caller chain

| Helper | Live caller(s) (non-test) | Observable effect |
|---|---|---|
| `spatial-nutrients-spray-health.ts#qDayRollup` | `spatial/grid-tick.ts#closeNightChunks` (line 1489) ← `applyGridTickToState` (1577) ← `agronomy.ts:2467` | writes `state.gridQuality.fields[f].qDay` and `qDayByZone`; probe 3 saw 0.969558 for both zones after 5 days |
| `spatial-nutrients-spray-health.ts#qDayForCell` | **none in `src/`** (tests only: `spatial-nutrients-spray-health.test.ts`, `p1-spatial-realism.test.ts`) | dead duplicate of the live per-cell close |
| `spatial/kernels.ts#closeDayCell` | `closeNightChunks` (grid-tick.ts:1440) | the actual live per-cell `q_day` product; probe 2 verified GDD weighting and bounds |
| `spatial-nutrients-spray-health.ts#qDayRollup` (weighting) | same as above | field mean weights zone means by `zone.acres`; probe 2: 90ac@0.2 + 10ac@1.0 = 0.28 |
| `realism/zone-nav.ts#zoneCropValues` | `scoring.ts#cropAssetValues` (1580) ← `defaultPricers.cropValues` (330) ← `collectRawSums` (904) ← `computeNav` / `scoreFarmRun` (1408) | `get_nav_breakdown.components.growingCrops` moves with `qDayByZone`; probe 3 |
| `field-zones.ts#rollupZoneScalars` | `field-zones.ts#describeFieldZones` (555) ← `createFieldZones` (493, self-check) and `define_management_zones` (advanced-systems.ts:2860, response drops `scalars`) | computed but never surfaced; `get_management_zones` uses a different seam |
| `spatial/parallel/rollup-cache.ts#createRollupCache` | `grid-tick.ts#GridWorld` (356), `globalRollupCache` (252), `dispatcher.ts` session `gridWorld.rollupCache` | memo-only; probe 2: hit/miss/bump keep the exact `zoneMean` |
| `spatial/grid-tick.ts#gridQualityFactorFor` | `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306` | harvest quality/lot and explain view apply `qDayByZone` |
| `engine/observe.ts#buildObservation` | dispatcher observation tools | exposes zones + acres, but **no** `qDay` / `gridQuality`; probe 1 |

## Probes

| Probe | Result summary |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | `realism_v1`, grid on, 526 tools; zones Z-01 20ac / Z-02 20ac visible via observation + `get_management_zones`; `qDay` absent from observation, `get_zone_detail`, and `get_management_zones`; `get_grid_status.liveGrid` null pre-tick; opening NAV breakdown present, `growingCrops 0` |
| `probes/probe-02-rollup-weighted.seed1.ts` | `qDayForCell` bounded, throws `RangeError` on bad sensitivities; GDD-weighted thermal mean 0.406 vs plain 0.700; `qDayRollup` 0.28 (not 0.60); `rollupZoneScalars` 0.28; rollup cache memo-only |
| `probes/probe-03-live-zone-nav.seed1.ts` | uneven 36/4 ac; `advance_one_day` × 5 writes `qDayByZone`; burn cell counts 145,600 vs 16,200 (9× ≈ acreage); NAV delta big-zone-low −521c vs small-zone-low −47c; `get_nav_breakdown` zone lines sum 710 while scored `growingCrops` is 189 |
| `probes/probe-04-year-scale-evidence.seed1.ts` | `GRID_TICKS_PER_YEAR` = `TICKS_PER_CROP_YEAR` = 1,460; committed seed-1 bench 1,460 ticks, grid+zones, 161,800 cells, 365 night closes, hash `a8713b8e…`; matches baseline perf artifact; standard reference year seed 1 is not zoned |

## Source anchors resolved

| Anchor | Present | Export | Non-test callers in `src/` |
|---|---|---|---|
| `spatial-nutrients-spray-health.ts#qDayRollup` | yes | yes | 1 (`grid-tick.ts`) |
| `spatial-nutrients-spray-health.ts#qDayForCell` | yes | yes | **0** |
| `realism/zone-nav.ts#zoneCropValues` | yes | yes | 1 (`scoring.ts`) |
| `field-zones.ts#rollupZoneScalars` | yes | yes | 1 (`field-zones.ts#describeFieldZones`) |
| `spatial/parallel/rollup-cache.ts#createRollupCache` | yes | yes | 2 (`grid-tick.ts`, `rollup-cache.ts`) |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | runner/season callers |
| `engine/observe.ts#buildObservation` | yes | yes | dispatcher / tools |
| `engine/spatial/grid-tick.ts#applyGridTickToState` | yes | yes | 1 (`agronomy.ts:2467`) |

## Limitations

- **No full 365-day live dispatcher year was executed.** A simulated day costs
  roughly 10–30 s here (probe 3: 5 days ≈ 28 s), so 365 days is impractical.
  Year-scale evidence rests on source verification plus the committed seed-1
  realism bench (`realism/bench/bench.json`, 1,460 ticks, grid enabled,
  161,800 cells, 365 night closes, hash
  `a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`) and the
  matching baseline perf artifact.
- The committed `docs/reference/scripted-year-baseline.json` is a **standard**
  ruleset year, so it does not exercise zone rollups.
- The opening seed-1 field is an equal 20/20 ac split; uneven weighting was
  probed by replacing zones with a 36/4 ac layout (probe 3) and by direct
  function calls (probe 2).
- Only `F-001` was probed; no live model provider was invoked.


## Post-fix implementation verification (2026-12-31)

Re-ran the narrow checks after the fixes. Commands and outcomes:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/zone-rollup-readiness.test.ts tests/unit/engine/field-zones.test.ts` | PASS — 11 pass, 0 fail |
| `bun test tests/unit/runner/agent-i-observability.test.ts tests/unit/engine/field-zones.test.ts` | PASS — 13 pass, 0 fail |
| `bun test tests/unit/runner/zone-tools.test.ts -t "detail pages walk"` | PASS — 1 pass, 0 fail |
| `bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-01-orientation.seed1.ts` | PASS — no grid close yet pre-tick; `managementTool.exposesScalars: true` |
| `bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-02-rollup-weighted.seed1.ts` | PASS — weighting/cache weights unchanged |
| `bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-03-live-zone-nav.seed1.ts` | PASS — `breakdownMatchesScoredTotal: true`, zone lines sum to scored growingCrops in all variants |
| `bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-05-zoned-rollup-calibration.seed1.ts` | PASS — uneven 30/10 ac seed-1 zoned run, `growingCrops: 99`, `zoneLinesSum: 99`, `zoneLinesReconcile: true` |
| `bunx biome check src/farmbench/engine/realism/zone-nav.ts src/farmbench/engine/zone-observability.ts src/farmbench/engine/crop-zones.ts tests/unit/engine/zone-rollup-readiness.test.ts` | PASS — 0 errors |
| `bunx biome check src/farmbench/tools/registry/advanced-systems.ts` | PASS — 0 errors (3 pre-existing warnings) |

Fresh probe captures: `probes/probe-01-orientation.seed1.fixed.out`,
`probes/probe-02-rollup-weighted.seed1.fixed.out`,
`probes/probe-03-live-zone-nav.seed1.fixed.out`, and
`probes/probe-05-zoned-rollup-calibration.seed1.{ts,out}`. Original probe
outputs were left intact.

The full 365-day zoned reference year remains ungenerated intentionally: the
task guardrail forbids long 365-day sweeps/benchmarks, and probe 3 already
measured ~28 s for 5 dispatcher days. F-05 therefore closes with the
short-horizon seed-1 zoned calibration artifact and an explicit note that any
golden/reference-year regeneration is out of scope for this environment.
