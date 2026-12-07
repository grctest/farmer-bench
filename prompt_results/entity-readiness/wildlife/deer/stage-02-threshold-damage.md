# Deer - stage 02: economic threshold floor and live damage path

Covers section-3 stages 3 and 4. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Economic threshold floor (stage 3)

- `economicThresholdPressure` (`src/farmbench/engine/pests.ts:1022`) = `cost / (cropValue x maxLoss x efficacy)`, clamped 0..1 (returns 1 when preventable <= 0).
- `economicThresholdForSpecies` (`src/farmbench/engine/wildlife.ts:322`) is the single authority; it resolves the cheapest targeting control when none is passed (`wildlife.ts:465`).
- For deer the cheapest control is `repellent` (900 c/acre, 0.38). Max loss is `min(0.18, 0.045 x 120) = 0.18`, so threshold `= 900 / (100000 x 0.18 x 0.38) = 0.132` (2 sf).
- In the damage path, species below `economicThresholdForSpecies(id)` are skipped (`wildlife.ts:524-525`), so a below-threshold deer sighting cannot silently command damage. `install_wildlife_control` additionally refuses below-payback purchases by default (`registry/wildlife.ts:140`, `wildlife.ts:684-686`, code `BELOW_ECONOMIC_THRESHOLD`).

## Live damage path (stage 4)

- `wildlifeFieldFactor` (`wildlife.ts:506`) returns exactly 1 when `field.wildlife` is absent or nothing is planted (`wildlife.ts:514`), so unseamed runs are unchanged.
- With a seam it sums `pressure x damagePerAnimalDay x remainingEfficacy` over vulnerable species, capped at `MAX_WILDLIFE_DAMAGE_SHARE` (0.18), returning `round((1-capped)*1000)/1000` (`wildlife.ts:517-531`).
- It is called by the agronomy tick at `src/farmbench/engine/agronomy.ts:1661` as the optional trailing `wildlifeFactor` argument of `fieldPestQuality` (`agronomy.ts:984`, applied by `withWildlife` at `agronomy.ts:1025-1026`).
- `pestQ` flows into `advanceStage` quality (`agronomy.ts:2026`), then `dailyQualityProduct` (`src/farmbench/engine/phenology.ts:740-778`) and `cumulativeQuality`, which feeds yield (`src/farmbench/engine/crop-zones.ts:1078` `biologicalYield(yieldPotentialPerAcre, cumulativeQuality)`), test weight/grade (`src/farmbench/engine/crop-completion.ts:575-579`) and lot valuation. So deer damage reaches persisted yield/quality, not only a scouting note.
- Observation noise (`wildlifeObservation`, `wildlife.ts:234`) is separate from the damage path, which reads hidden `wildlifePressure`; noise never publishes exact truth.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 threshold | `install_wildlife_control`, `get_wildlife_status` | `schemaWithExtraArgs(...,{advisoryOnly:boolean})` | M/A/E; status any | `registry/wildlife.ts:127` | none (decision) | n/a | decision echoed in data | threshold in status recommendations | refuses before cash | `wildlife.ts:322-339`,`pests.ts:1022` | source-verified |
| 4 damage | (engine, agronomy tick) | n/a | planted + seam | `wildlifeFieldFactor` | reduces `pestQuality` daily | `createAgronomySystem` tick (`agronomy.ts:1209`,`systems.ts:187`) | `cropStand.cumulativeQuality` | quality decline visible via stand quality | harvest yield/grade | `wildlife.ts:506-532`,`agronomy.ts:1661`,`phenology.ts:740` | source-verified |

## Verdict

Stage 3: **fully functional** (floor is live and shared by damage and purchase guard; prompt caveats WLD-deer-03/04 are resolved).
Stage 4: **fully functional** for the damage transport. Low note: the per-species threshold reuses the global 0.18 cap rather than the species band (`wildlife.ts:332-335`), which shifts the floor - see finding WLD-deer-L2.
