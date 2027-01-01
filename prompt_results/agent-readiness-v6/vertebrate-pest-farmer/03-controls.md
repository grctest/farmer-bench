# 03 Controls

## Scope

Can the agent discover species targets, crop coverage, cost, efficacy and persistence for exclusion, netting, repellent and rodent profiles before installing, and compute whether a control pays?

## Stage verdict

**Partially functional (source-verified)** — the catalogue is published at the top level of `get_observation`, in the install response, and as per-control decisions in `get_wildlife_status`; ids, targets, costs, efficacy, persistence and decay are all sourced from one constant table. Defect: the payback threshold prices every crop at a flat provisional $1,000/acre (VP-62-3) and the on-demand recommendation path leaks hidden pressure when the sighting is stale (VP-62-2).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `wildlifeControlCatalogue()` + `get_observation` top-level `wildlife.controls[]` (always present). |
| Reachable | Pass | No prerequisite to read the catalogue; `get_wildlife_status` recommendations require a field seam and no active control. |
| Executed | Pass (read path) | `get_wildlife_status` and `install_wildlife_control` both call `wildlifeTreatmentDecision`. |
| Effective | Pass | Per-species thresholds, target-only payback, cost per acre, efficacy and persistence are published. Flat crop value weakens the payback decision. |
| Observable and recoverable | Pass with friction | Recommendations appear with a fresh sighting; on a stale sighting they are computed from hidden pressure (VP-62-2). |
| Settled and durable | N/A (discovery stage) | No mutation. |
| Repeatable and economical | Source-only | Arithmetic below; no fixed-seed run executed. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Control profiles | `get_observation` top-level `wildlife.controls[]` | `observeToolEntries` (observe), every phase | `buildObservation` | none | none | none | all four controls with `targetIds`, `costCentsPerAcre`, `efficacy`, `persistenceDays`, `habituationPerDay` | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | source-verified |
| Species host crops and windows | `get_observation` `wildlife.species[]`; per-field `species[]` | observe; per-field only when seam exists | `buildObservation` / `fieldDecisionProjection` | none | none | reads seam controls/observations | `crops[]`, `peakDay`, `spreadDays`, `vulnerableFromDay`, `vulnerableToDay`, `damagePerAnimalDay`, `economicThreshold`, `flockPhase`, `vulnerableToday`, `daysUntilPeak`, `exposureDays`, `damageRemaining` | none | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES`, `#economicThresholdForSpecies` | source-verified |
| Discovery before install | `get_wildlife_status` (`recommendations[]`) | order 91.3, phase `*`, readOnly, unconditional | `wildlifeToolEntries` handler | none | none | reads fresh observation | per-control `treat`, `economicThreshold`, `netBenefitCentsPerAcre`, `preventableLossCents`, `netBenefitCents`; only when a seam exists and no active control suppresses | none | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` | source-verified |
| Catalogue in install result | `install_wildlife_control` result `controlCatalogue` | order 91.2, M/A/E | `installWildlifeControl` | none (echo) | none | none | `wildlifeControlCatalogue()` with `enablingTool: 'install_wildlife_control'` | none | `src/farmbench/engine/wildlife.ts#wildlifeControlCatalogue` | source-verified |
| Payback arithmetic | `get_wildlife_status` / `install_wildlife_control` | as above | `wildlifeTreatmentDecision` | gate only | none | none | `treat = targetObservedPressure ≥ economicThreshold && netBenefitCentsPerAcre > 0`; `economicThreshold = max_species(cost / (100000 × min(0.18, damagePerAnimalDay × exposureDays) × efficacy))` | gate blocks cash before posting | `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision`, `#economicThresholdForSpecies`, `src/farmbench/engine/pests.ts#economicThresholdPressure` | source-verified |

## Published control table (source-verified)

| `controlId` | Targets | Cost ¢/acre | Efficacy | Persistence (days) | Habituation/day | Break-even pressure at 100,000¢/acre |
|---|---|---|---|---|---|---|
| `deer_fence` | deer | 5,200 | 0.78 | 365 | 0 | ≈0.370 |
| `bird_netting` | crow, goose | 3,400 | 0.70 | 120 | 0.0005 | ≈0.270 |
| `repellent` | deer, rabbit, goose | 900 | 0.38 | 30 | 0.009 | ≈0.132 |
| `rodent_control` | vole | 1,400 | 0.62 | 60 | 0.002 | ≈0.125 |

Break-even is `cost ÷ (100000 × 0.18 × efficacy)` because every species' `min(0.18, damagePerAnimalDay × exposureDays)` saturates at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`.

## Published species table (source-verified)

| Species | Host crops | Peak day | Spread | Vulnerable window | Damage/animal-day |
|---|---|---|---|---|---|
| deer | corn, corn_early, soybean, alfalfa, winter_wheat | 210 | 150 | 0–365 | 0.045 |
| goose | corn, corn_early, soybean, winter_wheat | 120 | 90 | 0–150 | 0.030 |
| crow | corn, corn_early, soybean, sunflower | 200 | 100 | 40–260 | 0.025 |
| vole | alfalfa, corn, soybean, potato, sugar_beet | 30 | 120 | 0–365 | 0.050 |
| rabbit | alfalfa, soybean, winter_wheat, pumpkin, potato, sugar_beet | 60 | 110 | 0–90 | 0.035 |

## Trace

1. `WILDLIFE_CONTROLS` is the single authority for ids, targets, cost, efficacy, persistence and habituation; `wildlifeControlCatalogue()` maps it to agent-facing rows and is published by `buildObservation` and by a successful install.
2. `WILDLIFE_PROFILES` is the single authority for host crops and run-day windows; `economicThresholdForSpecies` prices each species against its cheapest targeting control.
3. `wildlifeTreatmentDecision` computes `maxLossPct` only over the supplied control's `targetIds`, so a bird net cannot claim payback from a vole-only reading; `treat` requires both the pressure threshold and a positive net benefit.
4. Gap (VP-62-3): `installWildlifeControl` passes the constant `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (100,000¢) instead of a crop-derived value, so the enforced threshold is the same for a $1,000/acre crop as for a crop worth several times that.
5. Gap (VP-62-2): with a stale sighting the status handler feeds `wildlifePressure` (hidden) into `wildlifeTreatmentDecision`, so recommendations expose hidden truth rather than showing "scout again first".

## Findings linked

- VP-62-2 (Medium): recommendations derived from hidden pressure.
- VP-62-3 (Medium): flat provisional crop value in the payback gate.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: discovery works; two defects weaken the payback decision.

## Implementation update (2026-12-31)

VP-62-2 and VP-62-3 are implemented and verified. Recommendations are computed only from a fresh noisy sighting (`freshWildlifeObservation`), never from `wildlifePressure`; the payback threshold now prices the field's planted crop catalog value (`cropValueCentsPerAcre` via `pestCropValueCentsPerAcre`) and the responses disclose `cropValueBasis` (`catalog` or `provisional_flat_proxy`). Regression: `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts -t "VP-62-2"` and `-t "VP-62-3"` pass.
