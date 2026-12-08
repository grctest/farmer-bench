# Findings and fixes

Ranked by severity.

**Finding counts: Critical 0, High 1, Medium 2, Low 2.**

---

## HIGH-1: `buildResultProvenance` discards caller config and hardcodes livestock detail / cell size

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/results.ts#buildResultProvenance:563-593`
  (hardcodes at `589-591`); input fields `551-558`.
- Why: the input interface declares optional `rulesetId`, `livestockDetail`,
  `spatialCellM`, but the output always uses `'realism_v1'`, `'cohort'`, `1`. The engine
  actually runs `livestock.detail: 'individual'` by default and accepts cell sizes 1/5/10
  (`src/farmbench/engine/run-config.ts:243`, `122-127`). Published provenance therefore
  misdescribes the run, and no downstream check can detect it because the wrong value is
  written at the source.
- Exact fix: replace the literals with the validated inputs, including them only when
  defined:
  ```ts
  ...(input.rulesetId === undefined ? {} : { rulesetId: input.rulesetId }),
  ...(input.livestockDetail === undefined ? {} : { livestockDetail: input.livestockDetail }),
  ...(input.spatialCellM === undefined ? {} : { spatialCellM: input.spatialCellM }),
  ```
  and make the callers pass `state.runConfig` values.
- Positive regression scenario: build provenance for a run with `cellM: 5` and
  `livestock.detail: 'individual'`; the emitted record has `spatialCellM: 5`,
  `livestockDetail: 'individual'`.
- Negative regression scenario: a default run still emits `spatialCellM: 1`,
  `livestockDetail: 'individual'` (the actual default), and `validateResultProvenance`
  accepts it; a `cellM: 7` value is rejected by the schema's literal union.
- **Fix assessment:** Valid target and approach. One interaction: the `rulesetId` part of the fix depends on
  LOW-2 - if the schema literal union is narrowed to `RulesetId` first, passing an unexpected value fails
  validation rather than being silently widened. The `livestockDetail` part also depends on NEW-01: the value
  the caller chose is currently discarded before it ever reaches state, so callers must read the persisted
  `state.runConfig.livestock.detail`.
- Re-verified: the builder still emits the three literals at `src/farmbench/runner/results.ts:589-591` while
  the input interface declares the optional fields at `:551-558` (source-verified).

---

## MED-1: Adapter drift and digest ignore several behaviour-affecting knobs

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/bundles.ts#detectAdapterDrift:86-116`;
  `src/farmbench/runner/results.ts#adapterConfigDigest:680-694`.
- Why: `stance`, `inspectionProbability`, `difficulty`, `observability`, `perturbation`,
  `rulesetId`, `livestockDetail` and `spatialCellM` are part of `ResultProvenance` but are
  absent from both the drift comparison and the digest. Two runs differing only in these
  knobs are treated as the same adapter entry. Difficulty in particular changes starting
  capital and event frequency.
- Exact fix: add the optional fields to the digest object and to `requiresNewEntry` in
  `detectAdapterDrift` (e.g. compare `left.difficulty !== right.difficulty`, etc.), keeping
  `undefined` normalized consistently.
- Positive regression scenario: two provenances identical except `difficulty:'hard'` vs
  `'stress'` yield `requiresNewEntry: true` and different `adapterConfigDigest`.
- Negative regression scenario: two identical provenances still yield
  `requiresNewEntry: false` and equal digests.
- Re-verified: `detectAdapterDrift` still compares only provider/model/settings/rules/catalog/scoring
  (`src/farmbench/validity/bundles.ts:86-116`), and `adapterConfigDigest` still hashes only rules, catalog,
  scoring, engine build, CLI identity, model settings, horizon, season and bundle
  (`src/farmbench/runner/results.ts:680-694`) (source-verified).

---

## MED-2: Session/replay accepts a catalog that does not match the run's pinned hash

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/dispatcher.ts#createSession:378-424`;
  `src/farmbench/cli/commands/replay.ts#runReplay:345-356`;
  `#runReplayResume:221-232`. Contrast `src/farmbench/engine/facade.ts#restoreRun:260-266`.
- Why: `createSession` takes `run.catalogHash` and `run.catalog` independently and never
  compares them. Replay loads the catalog from disk, so a mid-season catalog swap silently
  reprices the replay while the output still prints the old hash.
- Exact fix: at the top of `createSession` (or in a shared `assertCatalogPin(run)` helper),
  throw when `run.catalog.hash !== run.catalogHash`, mirroring `restoreRun`. Replay should
  surface a typed refusal rather than proceed.
- Positive regression scenario: replay with a matching catalog proceeds; replay with a
  modified catalog refuses with a clear `TypeError`/CLI error naming both hashes.
- Negative regression scenario: the normal run path (hash matches) is unchanged and its
  output hash equals the recorded hash.
- **Fix assessment:** Valid. Put the check in `createSession` so every caller (replay, resume, tests) is
  covered, and have replay report the loaded hash alongside the pin instead of echoing only
  `run.meta.catalogHash` (`src/farmbench/cli/commands/replay.ts:366`). No other report in this batch relies on
  the unchecked behaviour.
- Re-verified: `createSession` still receives `run.catalogHash` and `run.catalog` independently with no
  comparison (`src/farmbench/runner/dispatcher.ts:378-424`); replay still loads the disk catalog at
  `src/farmbench/cli/commands/replay.ts:221` and `:345`; `restoreRun` still throws on mismatch
  (`src/farmbench/engine/facade.ts:260-266`) (source-verified).

---

## LOW-1: Run manifest hardcodes ruleset and omits cell size / livestock detail

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/run-manifest.ts#writeRunManifest:60-73`;
  `#verifyRunManifest:104-118`.
- Why: `rulesetId: 'realism_v1'` is written unconditionally and verification accepts only
  `undefined` or `'realism_v1'`. The manifest records difficulty, observability and
  perturbation from `runProvenanceFromState` but not cell size or livestock detail. Today
  the sole ruleset is `realism_v1`, so this is latent.
- Exact fix: derive `rulesetId` from `state.runConfig?.rulesetId` (with validation) and add
  `spatialCellM`/`livestockDetail` to the manifest and its verifier.
- Positive regression scenario: a 5 m-grid run's manifest records `spatialCellM: 5` and verification round-trips.
- Negative regression scenario: a tampered manifest cell size fails verification.
- Re-verified: `rulesetId: 'realism_v1'` is still written unconditionally
  (`src/farmbench/persistence/run-manifest.ts:65`) and verification still accepts only `undefined` or
  `'realism_v1'` (`:104-106`) (source-verified).

---

## LOW-2: `ResultProvenanceSchema` allows `rulesetId: 'standard'` though the engine type has one ruleset

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/results.ts#ResultProvenanceSchema:232-234` vs
  `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId:15`.
- Why: `RulesetId` is `'realism_v1'` only, but the provenance schema also accepts
  `'standard'`, so a lineage that can never be produced is admitted. This is stale widening
  that masks the hardcode in HIGH-1.
- Exact fix: narrow the schema literal union to the engine's `RulesetId` set (or import it).
- Positive regression scenario: `'realism_v1'` validates.
- Negative regression scenario: `'standard'` is rejected.
- Re-verified: `RulesetId` is still `'realism_v1'` only (`src/farmbench/engine/state/advanced-systems-state.ts:15`)
  while the provenance schema still admits `'standard'` (`src/farmbench/runner/results.ts:232-234`)
  (source-verified).

---

## New findings (enhancement pass)

## NEW-01: `resolveRunConfig` silently discards the caller's `livestockDetail` selection

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/run-config.ts#resolveRunConfig:210-243` (hardcode at `:243`);
  `RunConfigSelection.livestockDetail` at `:23-25`; unused validator `resolveLivestockDetail` at `:135-147`;
  caller passes the option at `src/farmbench/engine/facade.ts:154-156`.
- Why: `CreateRunOptions extends RunConfigSelection`, and `createRun` forwards `options.livestockDetail` into
  `resolveRunConfig`, but the resolver writes `livestock: { detail: 'individual' }` unconditionally instead of
  calling `resolveLivestockDetail(selection.livestockDetail)`. A caller asking for `cohort` or `herd` receives
  `individual` with no error and no `ignoredArgs` echo. This is the same silent-argument class as the
  provenance hardcode in HIGH-1 and makes `resolveLivestockDetail` dead in this path.
- Exact fix: `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }` at
  `run-config.ts:243` (or reject any non-`individual` value explicitly if realism_v1 intends one mode).
- Positive regression scenario: `createRun({ livestockDetail: 'cohort' })` yields
  `state.runConfig.livestock.detail === 'cohort'` (or a clear rejection), never a silent `individual`.
- Negative regression scenario: the default run still yields `individual`, and
  `resolveRunConfig(catalog, { livestockDetail: 'bogus' as never })` still throws
  `RangeError('livestock.detail must be herd, cohort or individual.')`.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| HIGH-1 | Confirmed (High); fix valid, interacts with LOW-2 (ruleset union) and NEW-01 (discarded detail) |
| MED-1 | Confirmed (Medium) |
| MED-2 | Confirmed (Medium); fix valid - enforce in `createSession` |
| LOW-1 | Confirmed (Low) |
| LOW-2 | Confirmed (Low) |
| NEW-01 | New (Low): `resolveRunConfig` drops `livestockDetail` |

Counts: confirmed 5, corrected 0, invalidated 0, new 1. Verdict unchanged: Partially functional.
