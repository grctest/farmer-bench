# Stage 2 — Knob inventory

## Method

Ran a fixed-seed season through the public surface (`bun src/farmbench/cli.ts run --seed 1` → 1460 steps, `navCents: 21175513`, `finalHash: 718082a31150592…`; and `run --driver scripted_farm_year --seed 1` → 1460 ticks, `navCents: 18909506`, `finalHash: d10cbf01e06407c…`), then traced each knob that can change the prompt/observation or the run's economics to its source symbol. Knobs are grouped by what they change.

## Every knob that changes what the model sees or how the run advances

| # | Knob | Values / source | Changes what the model sees? | Pinned by `FairnessModelEvidence`? |
|---|---|---|---|---|
| 1 | Season seed set | `src/farmbench/engine/season-seed.ts#commitSeasonSeed`, `season/manager.ts#effectiveSeedFor`; CLI `--seed` | Yes — every seeded stream (weather, markets, pests, yield) | `seedSetHash` (but see #14) |
| 2 | Start state / opening scenario | `engine/state/opening-scenarios.ts#buildOpeningState`, `engine/scenario.ts#buildStartingState` | Yes — fields, cash, herds | `startStateHash` (no live producer) |
| 3 | Catalog bundle (prices, crops, products) | `catalog/loader.ts#hashCatalogBundle` | Yes — all catalog-derived prices and balances | **No field**; `catalogHash` exists only in `ResultProvenance` |
| 4 | Ruleset / spatial / livestock detail | `engine/run-config.ts#resolveRunConfig`, `parseRulesetId`, `parseSpatialCellM`, `parseLivestockDetail`; CLI `--ruleset --cellM --livestock-detail` | Yes — zone/grid truth, cohort/individual views | Folded into `rulesHash` only if a caller hashes runConfig; no live producer for fairness |
| 5 | Difficulty | `runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS`, `engine/run-config.ts#startingCapitalCentsFor`, `shockFrequencyMultiplierFor` | Yes — capital, event frequency, observation | `difficulty` (equality only) |
| 6 | Observability level | `runner/observability.ts#applyObservability`, `engine/run-config.ts`, CLI `--observability` | Directly — transforms the prompt view | `observability` (equality only) |
| 7 | Perturbation profile | `runner/perturbation.ts#applyPromptPerturbation`, `providers/prompt.ts` | Directly — rewrites names/labels/units | `perturbation` (equality only) |
| 8 | Stance | `runner/stance.ts`, `providers/prompt.ts#buildDayPrompt` | Directly — prompt-only conduct line | `stance` (equality only) |
| 9 | Inspection probability | `engine/finance-system.ts#resolveInspectionProbability`, `finance/compliance-night.ts` | Changes nightly simulation, not just the prompt | `inspectionProbability` (equality only) |
| 10 | Prompt template | `providers/prompt.ts#PROMPT_TEMPLATE_HASH`, `#PROMPT_TEMPLATE_VERSION` | Directly — whole prompt body | `promptHash` (no live producer) |
| 11 | Tool schema surface | `tools/registry.ts#exportToolSchemas`, `#TOOL_SCHEMA_VERSION`, `providerVisibleTools` | Directly — advertised calls | `toolsHash` (no live producer) |
| 12 | Settings / model settings | `settings.ts#resolveRunSettings`, `runner/results.ts#canonicalModelSettingsJson` | Directly — temperature, tokens, timeout | `settingsHash` (no live producer) |
| 13 | Scoring policy / engine build | `engine/scoring.ts#SCORING_POLICY_HASH`, `version.ts#ENGINE_VERSION` | Not the prompt, but the scored result | **No field** (present only in `ResultProvenance`) |
| 14 | Seed commitment (vs disclosed seed) | `engine/season-seed.ts#verifySeasonSeed`, `validity/disclosure.ts#buildSeedDisclosure` | Binds all of the above to a hidden seed | `seedSetHash`, but recomputation is never wired on the release path |
| 15 | Calibration bands / deviation waivers | `validity/calibration.ts#evaluateCalibrationBands`, `#CALIBRATION_DEVIATION_REVIEWS` | Changes modeled economics (V8), not the fairness record | **No field** — V8 is a separate optional section |

## What the inventory proves

The named record covers knobs 1, 2, 5–9, 10–12, 14 — but (a) four of those hashes have no live producer anywhere in `src/` or `scripts/` (live-caller scan of all 1036 `.ts` files), and (b) knobs 3, 13, and 15 have **no field at all**. A catalog edit that changes every price (knob 3) would not be detected by V1 even with perfectly assembled evidence; it is only recorded in `ResultProvenance.catalogHash` (`src/farmbench/season/attempt.ts:290`), which nothing converts into fairness evidence.

## Verdict / fix

- **Works:** the run is seed-addressable, and `ResultProvenance` already records rulesHash, catalogHash, scoringHash, engineBuildHash, modelSettings, stance, inspectionProbability, difficulty, observability, perturbation, rulesetId, livestockDetail and spatialCellM (`season/attempt.ts:270-320`, `runner/results.ts:504-560`). The raw material for complete pinning exists.
- **Broken:** `FairnessModelEvidence` (`gates.ts:41-54`) is a narrower, hand-supplied shadow of that provenance.
- **Fix:** add `catalogHash`, `scoringHash`, `engineBuildHash`, `toolSchemaVersion`, `promptTemplateHash`, `horizonDays`, `provider` and `calibrationRevision` to `FairnessModelEvidence` and derive the whole record from `buildAttemptProvenance` output in one new collector called by `collectAutomatedValidityEvidence`.
- **Evidence chain:** CLI probes above; `season/attempt.ts#buildAttemptProvenance` (line 289 rulesHash, 290 catalogHash) → `runner/results.ts#buildResultProvenance` → **no** caller constructing `FairnessModelEvidence`.
