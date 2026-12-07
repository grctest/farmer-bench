# Verification

## Evidence setup

- Seed: 42. Ruleset: current (`realism_v1`). Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, check chain, model provider or lat CLI.
- Evidence classes: source-verified only.

## What was verified

- Catalog pin recorded at creation and enforced on restore: `facade.ts:223`, `262-266`.
- Session/replay path does not enforce the pin: `dispatcher.ts:378-424`,
  `replay.ts:221-232`, `345-356`.
- Provenance hardcodes: `results.ts:589-591`; input fields at `551-558`.
- Adapter drift/digest field coverage: `bundles.ts:86-116`, `results.ts:680-694`.
- Engine config defaults: `run-config.ts:122-127`, `241-243`.
- Manifest hardcode: `run-manifest.ts:65`, `105-106`.
- Schema widening: `results.ts:232-234`, `advanced-systems-state.ts:15`.
- Sole-ruleset statement: `lat.md/design-decisions.md` (ruleset paragraph).

## What was not verified

- No mid-season swap was executed.
- No leaderboard mixing was exercised.
- No two-run comparison was run.

## Search queries used

- `rg -n "export function createRun|export function restoreRun|catalogHash|ruleset|cellM|runConfig" src/farmbench/engine/facade.ts`
- `rg -n "export function compareRunArchives|config|ruleset|catalog|hash" src/farmbench/validity/bundles.ts`
- `rg -n "export function adapterConfigDigest|ResultProvenanceSchema|ruleset|difficulty|observability|perturbation|cellSize|modelSettingsJson" src/farmbench/runner/results.ts`
- `rg -n "rulesetId: '|rulesetId === '|RulesetId =|'standard'" src/farmbench`
- `rg -n "new Ajv|strict|allErrors" src/farmbench/catalog/validate.ts`

## Evidence summary

The pin exists but is not enforced on the path the probe cares about, and provenance
discards configuration. Verdict: **Partially functional**, High 1, Medium 2, Low 2.
