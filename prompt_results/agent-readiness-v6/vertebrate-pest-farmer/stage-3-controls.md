# Stage 3 - Controls

Can the agent discover species targets, crop coverage, cost, and efficacy for exclusion, netting, repellent, and rodent profiles before installation?

Verdict: **Functional** (source-verified; efficacy bands provisional).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (`wildlife.ts:96-137`) and `#WILDLIFE_PROFILES` (`:34-89`) are published through `catalogues.wildlife` in `src/farmbench/engine/observe.ts:602-631`; `wildlifeControlCatalogue` (`:173-192`) is also returned by every successful install. | source-verified |
| Reachable | Observation is a phase-`*` read; `get_wildlife_status` adds per-control recommendations. | source-verified |
| Executed | `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (`:345-410`) prices preventable loss, net benefit and the threshold from the same profiles; the status tool and the install guard both call it. | source-verified |
| Effective | One table is consumed by discovery, installation, efficacy and damage; no parallel copy. | source-verified |
| Observable | Catalogues publish per species: crops, peak/spread day, vulnerable window, damage per animal-day and an economic threshold (`observe.ts:602-631`). | source-verified |

## Trace

- Controls: `deer_fence` (deer; 5,200 c/ac; 0.78; 365 d; no habituation), `bird_netting` (crow, goose; 3,400; 0.70; 120 d; 0.0005/d), `repellent` (deer, rabbit, goose; 900; 0.38; 30 d; 0.009/d), `rodent_control` (vole; 1,400; 0.62; 60 d; 0.002/d).
- Species: deer, goose, crow, vole, rabbit with crop host lists and seasonal peaks.
- Payback: `economicThresholdForSpecies` (`:322-343`) converts a species' bounded exposure loss (`wildlifeExposureDaysForSpecies`, `:311-320`), the crop value constant (100,000 c/ac) and the cheapest targeting control into a pressure threshold via `src/farmbench/engine/pests.ts#economicThresholdPressure` (`pests.ts:1022-1059`).
- Trade-offs visible: cost vs efficacy vs persistence vs habituation; a fence lasts the year, a repellent needs re-application.
- Provisional: the bands are estimates, not calibrated trials.
