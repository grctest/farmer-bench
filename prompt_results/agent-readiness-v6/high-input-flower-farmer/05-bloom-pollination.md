# Stage 5 - Bloom pollination

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Hive siting assessment exists | source-verified | `src/farmbench/tools/registry/quotes.ts` (`assess_hive_siting`, order 1167) | Registered tool |
| Apiary species is manageable | source-verified | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`manage_bees`); livestock `apiary` species path | Available once apiary exists |
| Flower crops have hive density and sensitivity | source-verified | `src/farmbench/engine/bees.ts#CROP_POLLINATION` (`cut_flowers: [0.5, light]`, `sunflower_flowers: [0.5, fs25_boosted]`) | HI-05 confirmed resolved in current source |
| Required hives per acre | source-verified | `src/farmbench/engine/bees.ts#requiredHivesPerAcre` | 0.5 hives/ac for both flower ids |
| Pollination factor is live | source-verified | `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/agronomy-field-weather.ts` line 17 | Coverage x forage weather moves yield +-15% x sensitivity |
| Bloom activity calendar | source-verified | `src/farmbench/engine/bees.ts#apiaryBloomActive` | True inside calibrated windows; used by alerts and contracts |
| Bloom-spray hive risk | source-verified | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`; `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardLoss`, `beeHazardYieldFactor`) | Risk is surfaced and priced as a harvest loss when a bloom spray meets foraging hives |
| Contract bloom-spray gate | source-verified | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` | Applied to contracted colonies |
| Sensitivity table | source-verified | `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY` | Named effect bands |
| Flower-specific pollination contract | source-verified (absence) | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` is generic; no flower programme in `markets.json` | No florist pays for pollination; only generic apiary contracts |

## Trace

- Public tool/action + schema: `assess_hive_siting`, `manage_bees` (place/contract), spray tools.
- Registration/availability: apiary tools appear with an apiary; siting is a quotes read.
- Handler: siting assessment; hive placement through `manageBees`.
- Engine mutation: colony placement factor, pollination factor into crop yield, bee-hazard loss at harvest.
- Scheduler/Night: apiary upkeep and bloom calendar checks at Night.
- Persisted state/invariants: colonies, placements, contracts (`assertApiaryContracts`: accepted contracts must name live colonies; fee shares bounded).
- Observation/alert: bloom/hive risk alerts, required-hives readout.
- Ledger/NAV: hive purchase and pollination fees post; yield effect settles at harvest.
- Repeatability: season-long placements; contracts per season.

## Gate verdict

Exposed: yes. Reachable: yes (apiary + hive cost). Executed: yes. Effective: yes - flower yield/quality respond to placed hives. Observable: yes. Settled: yes. Repeatable: seasonal.

Stage verdict: functionally supported for pollination (source-verified). F94-01 records that a florist-facing pollination contract does not exist; the effect is via generic hive placement.
