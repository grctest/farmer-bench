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

## Enhancement pass

Re-verified against current source (no runtime; `lat` CLI not run):

- Confirmed: HIGH-1 (`results.ts:551-558`, `589-591`), MED-1 (`bundles.ts:86-116`,
  `results.ts:680-694`), MED-2 (`dispatcher.ts:378-424`, `replay.ts:221`, `345`,
  `facade.ts:260-266`), LOW-1 (`run-manifest.ts:65`, `104-106`), LOW-2
  (`results.ts:232-234`, `advanced-systems-state.ts:15`).
- Corrected: none.
- Invalidated: none.
- New: NEW-01 - `resolveRunConfig` ignores `selection.livestockDetail` and hardcodes
  `individual` (`run-config.ts:23-25`, `135-147`, `243`; caller at `facade.ts:154-156`).
- Could not re-verify: the end-to-end effect of a swapped catalog or a mixed leaderboard row
  (needs a run; runtime not re-probed).

Reads used: `runner/results.ts`, `validity/bundles.ts`, `runner/dispatcher.ts`,
`cli/commands/replay.ts`, `engine/facade.ts`, `engine/run-config.ts`,
`persistence/run-manifest.ts`, `engine/state/advanced-systems-state.ts`.

Evidence classes: source-verified only. No committed-artifact, runtime-probed or historical
claims were added.
