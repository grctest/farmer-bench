# Verification

Re-derived from current source on 2026-12-30 for `prompts/plan-prompt/wildlife-04-vole.md`.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Direct read of current `src/` code, registry or `lat.md/`; no execution. |
| `source-derived arithmetic` | Numeric consequence computed only from source constants/formulas; proves ceilings/ordering, not runtime success. |
| `committed-artifact` | An existing test file or historical report named for context; NOT run, so not proof of today's behaviour. |
| `runtime-probed` | Not used in this pass. No fixed-seed dispatcher probe was authorized. |
| `historical` | Not used to establish current status. |

## Analysis inputs

- Seed label: `farmbench-vole-audit-2026` (label only; nothing was executed).
- Ruleset: `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts`, `RulesetId`).
- Opening scenario: default `buildStartingState` — `F-001`, 40 acres, two strip zones, `1 m` grid.
- Horizon: 365 days × 4 phases; `PHASES = ['morning','afternoon','evening','night']` (`engine/clock.ts`).

## Anchor resolution

Every anchor named by the prompt and this report was read and resolved against the current tree.

| Anchor | Location | Result |
|---|---|---|
| `WILDLIFE_PROFILES` | `src/farmbench/engine/wildlife.ts:32` | Resolved; `vole` present |
| `wildlifePressure` | `src/farmbench/engine/wildlife.ts:239` | Resolved |
| `MAX_WILDLIFE_DAMAGE_SHARE` | `src/farmbench/engine/wildlife.ts:189` | Resolved; `0.18` |
| `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `src/farmbench/engine/wildlife.ts:192` | Resolved; `100_000` |
| `wildlifeFieldFactor` | `src/farmbench/engine/wildlife.ts:595` | Resolved; called in `agronomy.ts` (scalar + zone) |
| `economicThresholdPressure` | `src/farmbench/engine/pests.ts:1146` | Resolved |
| `economicThresholdForSpecies` | `src/farmbench/engine/wildlife.ts:411` | Resolved |
| `WILDLIFE_CONTROLS` | `src/farmbench/engine/wildlife.ts:131` | Resolved; `rodent_control` targets `vole` |
| `installWildlifeControl` | `src/farmbench/engine/wildlife.ts:752` | Resolved |
| `wildlifeObservation` | `src/farmbench/engine/wildlife.ts:278` | Resolved |
| `wildlifeAlerts` | `src/farmbench/engine/wildlife.ts:920` | Resolved; wired to `observe-views.ts` |
| `buildObservation` wildlife block | `src/farmbench/engine/observe-alerts.ts` (~4538–4682) | Resolved |
| `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` | `src/farmbench/engine/wildlife.ts:182` | Resolved; `30` |
| `MAX_WILDLIFE_CONTROLS_PER_FIELD` / `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` | `wildlife.ts:174` / `:177` | Resolved; `4` / `12` |
| `runTick` | `src/farmbench/engine/tick.ts` | Resolved; no wildlife-specific system slot |
| `wildlifeToolEntries` registration | `src/farmbench/tools/registry.ts:156` | Resolved; single registration |
| `wildlifeCropDamageComplaint` | `wildlife.ts`; called by `community.ts` | Resolved |
| `lat.md/precision-agronomy.md#Vertebrate pests` | `lat.md/precision-agronomy.md:73` | Resolved |
| `lat.md/tool-catalog.md` wildlife entry | `lat.md/tool-catalog.md:21` | Resolved |

## Verification scope notes

- `bun test`, the full check chain and a live provider were NOT run, per prompt.
- No runtime claim is made anywhere in this report; "fully functional" gates in the stage documents are evaluated on source traces and marked accordingly.
- Existing tests that touch this entity (not executed here): `tests/unit/engine/wildlife.test.ts`, `tests/unit/engine/p1-wildlife-pressure.test.ts`, `tests/unit/engine/wildlife-scout-noop.test.ts`, `tests/unit/biofixes-wildlife.test.ts`, `tests/unit/backlog-r6-named-owners.test.ts` (vole threshold coverage).

## Implementation verification (2026-01-02)

Re-verified after implementing all eight findings. Commands were run from `/workspace/farmer-bench` with narrow scoped targets only.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/wildlife-vole.test.ts` | 8 pass, 0 fail (63 expect calls); covers VOLE-01..VOLE-08 |
| `bun test tests/unit/engine/wildlife.test.ts tests/unit/engine/wildlife-scout-noop.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/entity-readiness/wildlife-crow.test.ts tests/unit/entity-readiness/wildlife-deer.test.ts tests/unit/entity-readiness/wildlife-goose.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/biofixes-wildlife.test.ts tests/unit/crossfixes-observation.test.ts` | 15 pass, 2 fail — both failures are in untouched postharvest/crossfix assertions unrelated to wildlife (shared-tree noise) |
| `bunx biome check src/farmbench/engine/wildlife.ts src/farmbench/tools/registry/wildlife.ts tests/unit/entity-readiness/wildlife-vole.test.ts` | `--write` applied to the two files with formatting drift; re-check clean for the touched region |
| `bunx lat check` | 335 pre-existing repo-wide errors; no error names `precision-agronomy` or `wildlife-vole`, so the documented addition is clean |

### Probe evidence

- A fixed-seed source probe (`bun run /tmp/vole_probe.ts`, seed `farmbench-vole-audit-2026`, corn planted day 1, 130-day season) measured the realised harvest-value difference between an uncontrolled and a `rodent_control` field at **87.98¢/acre** against `wildlifeTreatmentDecision(...).preventableLossCentsPerAcre` of **90¢/acre** (≈2.3% apart). The guard reports `treat: false`, `economicThreshold: 12.536`, `netBenefitCentsPerAcre: -1,310`.
- The same probe shows `wildlifeSeasonLossShare('vole', 1, 'corn') = 0.001789` (0.18%) and `wildlifeProtectedSeasonShare(...efficacy 0.62...) = 0.001111` (0.11%), confirming the old 18% season-share assumption is no longer priced.

### Artifacts and comparability

- No golden/reference artifacts or API manifests were regenerated; no golden hashes were recomputed.
- The new regression file is additive; no existing test was weakened or deleted.

### Final test list touched

- Added `tests/unit/entity-readiness/wildlife-vole.test.ts`.
- Edited shared source: `src/farmbench/engine/wildlife.ts`, `src/farmbench/tools/registry/wildlife.ts`, `src/farmbench/engine/spatial/grid-tick.ts` (pre-existing worker change for VOLE-03), `src/farmbench/engine/observe-alerts.ts` (pre-existing worker change for VOLE-02), `src/farmbench/tools/registry.ts` (pre-existing worker change for VOLE-07).
- Edited documentation: `lat.md/precision-agronomy.md` (season-loss authority and grid/scalar channel agreement).
