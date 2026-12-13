# Path 3: configuration in provenance

Objective 3 - every behaviour-affecting flag is reflected in the run manifest
or forces a separate comparison row.

## Intended behaviour

`lat.md/runner-internals.md`: run configuration and ruleset selection are resolved once per run. `lat.md/architecture.md#Rulesets and comparability`: `resolveRunConfig` always stamps `rulesetId: 'realism_v1'`, `cellM: 1`, zones/grid on and `individual` livestock detail; difficulty changes capital, event frequency and observation fidelity. `lat.md/design-decisions.md`: a ruleset change needs a separate board.

## What the source records

- `RunManifest` (`src/farmbench/persistence/run-manifest.ts:17-27`) carries
  `rulesetId`, `difficulty`, `observabilityLevel`, `perturbationProfile`,
  `catalogHash`, `stateHash`, `createdAt`, `runId`.
- `writeRunManifest` (53-74) writes `rulesetId: 'realism_v1'` as a **literal**
  (65), not from `runProvenanceFromState(state)`; the other three come from
  provenance.
- `run_meta` (`migrations.ts:16-22` + v5 columns) carries only `seed` and
  `catalog_hash`; `RunMeta` (`run-store.ts:64-71`) exposes no config.
- `ResultProvenanceSchema` (`src/farmbench/runner/results.ts:190-232`) binds
  rules/scoring/catalog/settings hashes plus optional difficulty,
  observability, perturbation, stance and inspection probability.
- The season attempt manifest (`season/manifests.ts:39-76`) binds
  `stateHash`, `archiveDigest`, `contentHash`, `promptTemplateHash`,
  `modelSettings`, stance and inspection probability - no catalog hash and no
  cell size.

## Gaps

1. **Run identity omits configuration.** `scoredRunId(driver, seed)`
   (`src/farmbench/cli/commands/run.ts:76-83`) hashes only driver and seed.
   Two scored CLI invocations with different strict flags, observability or
   perturbation resolve to the same run directory and the same `run_meta`
   primary key; the second fails with a UNIQUE error instead of getting its own
   row (`createRun`, `run-store.ts:330-346`).
2. **The persisted opening is built from a different config than the run.**
   `persistScoredRun` calls `createRun({ seed, ...strictFlags })` (`run.ts:113`)
   to obtain the opening it stores in `run_opening`, while the executed run is
   `runScriptedFarmYears(seed, years, executionPath, undefined, {...})`
   (`run.ts:284-297`) whose internal `createRun` does **not** pass the strict
   flags (`src/farmbench/runner/scripted.ts:248-258`). The strict flags are part
   of `RunConfigState` and are stamped into `state.runConfig`
   (`src/farmbench/engine/run-config.ts#applyRunConfigToState:413-476`, line
   474), so the opening state hash is not the ancestor of the terminal state
   when a `--strict-*` flag is used.
3. `writeRunManifest` is called with `opening.catalogHash` (`run.ts:143-148`),
   i.e. the hash from that second `createRun`, not from the executed run's
   catalog.

## Verdict

**MED-2** (identity + opening/config binding). The manifest's literal ruleset
is **LOW-2**. The manifest does carry the four run-mode labels it knows about,
and V1 pins the five knobs plus rules/settings hashes (see
[04-publication-gate.md](04-publication-gate.md)).

Runtime not re-probed.
