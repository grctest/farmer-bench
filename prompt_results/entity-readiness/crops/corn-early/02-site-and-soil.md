# 02 — Site and soil: best and worst ground

**Scope:** soil-class, pH, trafficability, compaction, stone/ceiling, microclimate (frost pocket/hail), rotation memory and legume credit for `corn_early`.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Effective | Soil-class multiplier read by yield potential | pass — `SOIL_CLASS_YIELD_MULT` (soil-grading.ts:65) | source-verified |
| Effective | pH sufficient factor | pass — `phQualityFactor` (soil.ts:754) | source-verified |
| Reachable | Trafficability gates fieldwork | pass — `isTrafficable` (soil.ts:684), `soilTrafficabilityReason` (soil.ts:466) | source-verified |
| Effective | Compaction drag | pass — `compactionYieldFactor` (soil-grading.ts:213), deep-compaction carryover | source-verified |
| Effective | Stone/ceiling penalty | pass — soil-grading represents stone/class limits; read through soil-grading path | source-verified |
| Observable | Per-field microclimate (frost pocket) exposed | pass — `fieldWeatherProfileForField`, `frostPocketOffsetForProfile`, frost-escape projection | source-verified |
| Effective | `MULCH_BONUS_CROPS` includes `corn_early` | pass (`timing-curves.ts:1141`), consumed at harvest (`crop-completion.ts:1000,1202`) | source-verified |
| Effective | Rotation interval 1 honoured | pass (`ROTATION_INTERVAL_YEARS.corn_early = 1`) | source-verified |
| Effective | Prior corn/corn_early penalised | pass — `consecutiveCornSeasons`/`continuousCornFactorForHistory` count both ids | source-verified |
| Effective | Legume/cover N credit for preceding soybean/alfalfa/cover | pass via field-history residue/soil credit paths | source-verified |
| Observable | Replant advice on a thin hybrid stand | **fail** — no `REPLANT_TRIGGERS.corn_early` (F-01) | source-verified |
| Effective | Unharvested hybrid carry-over penalty next season | **fail** — no `UNHARVESTED_HISTORY_MARKERS.corn_early` (F-02) | source-verified |

## End-to-end trace

1. **Soil truth:** `createSoil` seeds texture-based water/nutrient/pH/compaction state; `updateSoilWithFlux` advances it per tick.
2. **Yield inputs:** `yieldPotential` multiplies the 195 bu/ac ceiling by soil-class, planting-fitness, seed-quality and population factors; `compactionYieldFactor` and `phQualityFactor` enter the quality channel.
3. **Trafficability:** field work requires `isTrafficable`; `soilTrafficabilityReason` explains a blocked field to the agent.
4. **Rotation memory:** `consecutiveCornSeasons` walks `fieldHistory` and treats `corn` and `corn_early` as one continuous-corn sequence; `continuousCornYieldFactor` applies 5/10/15% at seasons 2/3/4+.
5. **Residue:** `MULCH_BONUS_CROPS` gives the +2.5% mulch credit on `corn_early`; the residue/fate credit is applied at harvest completion.
6. **Microclimate:** per-field weather profiles (including a frost-pocket offset) feed both the frost gate and the `frostEscape` observation so the agent can weigh −8-day maturity against a warm field where full-season `corn` out-yields the hybrid.

## Stage verdict

**Partially functional.** Soil, trafficability, compaction, rotation and microclimate channels are live and reachable; the `corn_early`-specific thin-stand replant and unharvested carry-over paths are missing (F-01 High, F-02 Medium). No runtime probe was performed.
