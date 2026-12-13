# Findings and fixes

Ranked by severity. Counts: **Critical 0, High 0, Medium 2, Low 3.**

All findings are `source-verified`; no runtime probe was run.

---

## MED-1: The catalog pin is recorded but not enforced on any real reopen seam (replay, replay-resume, live session restore, season resume)

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/cli/commands/replay.ts#runReplayResume:189-287` (load 221, session 222-232, ticks 241-248);
  `src/farmbench/cli/commands/replay.ts#runReplay:321-385` (345-356);
  `src/_elysia/app/src/sessions/manager.ts#SessionManager.restore:1504-1552` (1542-1552);
  `src/farmbench/season/orchestration.ts#orchestrateSeason:238`;
  `src/farmbench/runner/dispatcher.ts#createSession:389-490`;
  `src/farmbench/engine/facade.ts#restoreRun:260-288` (the guard that has no caller);
  `src/farmbench/persistence/run-store.ts#readRun:362-395`
- Why: `run_meta.catalog_hash` is the pin, but every reopen path loads the catalog from disk and passes it into a session while echoing the recorded hash. `createSession` never compares them. A catalog swapped between restarts silently changes physics for a resumed or live session; the run's provenance still names the old catalog. `restoreRun` contains the correct refusal, but nothing calls it.
- Exact fix: in each reopen path, before `createSession`/`restoreRun`, assert `catalog.hash === run.meta.catalogHash` (a typed `CATALOG_PIN_MISMATCH` error), or call `restoreRun` (which already does it). Add the same check to `createSession` itself as a last line of defence, and to `orchestrateSeason` against prior attempt provenance on `--resume`.
- Positive regression scenario: swap the catalog and reopen; the run is refused with `CATALOG_PIN_MISMATCH` instead of resuming.
- Negative regression scenario: an unchanged catalog resumes normally and produces the same state hash as the uninterrupted run.

---

## MED-2: Run identity and the persisted opening state are not bound to the behaviour-affecting configuration

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/cli/commands/run.ts#scoredRunId:76-83`;
  `src/farmbench/cli/commands/run.ts#persistScoredRun:92-152` (opening 113, manifest 143-148);
  `src/farmbench/runner/scripted.ts:248-258` (internal `createRun` without strict flags);
  `src/farmbench/engine/run-config.ts#applyRunConfigToState:413-476` (runConfig stamped, line 474);
  `src/farmbench/persistence/run-store.ts#createRun:328-347`
- Why: `scoredRunId` hashes only driver+seed, so two runs with different strict flags, observability or perturbation share one run directory and one `run_meta` primary key - the second fails with a UNIQUE error rather than getting a separate row. Worse, `persistScoredRun` builds the opening state it stores in `run_opening` with `strictFlags`, while the executed scripted run builds its own opening without them; with any `--strict-*` flag the immutable opening is not the ancestor of the terminal state, and the manifest's catalog hash comes from that second `createRun` too.
- Exact fix: derive the run id from the canonical run-config hash (`canonicalHash(resolvedRunConfig)`) in addition to driver+seed; build the opening state once, from the exact same run/config/catalog as the executed run, and reuse it for `createManagedRun` and the score; pass the executed run's `catalogHash` to `writeRunManifest`.
- Positive regression scenario: the same seed with two different configs produces two distinct run ids and two score cards; each opening state is an ancestor of its terminal state.
- Negative regression scenario: an identical config and seed still maps to the same run id (idempotent re-persist is visibly a duplicate, not a silent overwrite).

---

## LOW-1: V1 fairness does not compare the catalog hash; adapter drift is checked only by conditional V12

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/gates.ts#evaluateFairness:654-744` and `#FairnessModelEvidence:51-66`; `src/farmbench/validity/bundles.ts#detectAdapterDrift:86-116` and `#assertSameAdapterEntry:118-128`; `src/farmbench/validity/disclosure.ts:191`; `src/farmbench/validity/bundles.ts#compareRunArchives:29-72` (no production caller)
- Why: V1 pins five knobs plus rules/tools/settings/start-state/prompt hashes but not `catalogHash`. A catalog change that leaves those hashes equal (a price or constant not reflected in the opening state or prompt) would pass V1. `detectAdapterDrift` - the function that does compare catalog, rules and scoring hashes - is only invoked from V12 disclosure, which is optional, and `compareRunArchives` is unused in production.
- Exact fix: add `catalogHash` to `FairnessModelEvidence` and require all models to share it in `evaluateFairness` (or call `assertSameAdapterEntry` from the publication path for every pair).
- Positive regression scenario: two runs with different catalog hashes fail V1 with an explicit catalog-mismatch reason.
- Negative regression scenario: one catalog still passes V1 unchanged.

---

## LOW-2: The run manifest hardcodes `rulesetId: 'realism_v1'` and verification never compares it to the run's state

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/run-manifest.ts#writeRunManifest:53-74` (literal at 65); `#verifyRunManifest:77-135` (104-107)
- Why: the manifest claims a ruleset independent of the state it describes; verification accepts any manifest whose `rulesetId` is absent or equal to `'realism_v1'` without checking `runProvenanceFromState(state).rulesetId`. It is correct only while exactly one ruleset exists, and would silently mislabel a run after a second ruleset is added.
- Exact fix: write `rulesetId: provenance.rulesetId` (from `runProvenanceFromState`) and compare it to the state's resolved ruleset in `verifyRunManifest`.
- Positive regression scenario: a run under a second ruleset produces a manifest naming that ruleset, and a manifest edited to claim `realism_v1` fails verification.
- Negative regression scenario: existing `realism_v1` manifests stay valid.

---

## LOW-3: `verify-run` checks the manifest against the current on-disk catalog, not the run's pin

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/cli/commands/verify-run.ts:12-44`; `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:77-135`
- Why: it loads `catalog.hash` from disk and passes it as the expected catalog hash. If the catalog changed after the run, an intact archive is reported as "Run archive or state manifest verification failed", conflating a repin with tampering. It also never checks `run_meta.catalog_hash` against the manifest.
- Exact fix: verify the manifest against `run.meta.catalogHash` (the pin), and separately report a current-catalog mismatch as a distinct diagnostic rather than a verification failure.
- Positive regression scenario: an intact run verifies on a machine with a different catalog, with a warning that the catalog changed.
- Negative regression scenario: a tampered manifest still fails.

## Not counted / notes

- `createRun` is not idempotent for an existing run id; that interacts with `--resume` and is reported as MED-3 in the sibling WAL probe.
- The season manifest bundle (`src/farmbench/season/manifests.ts:15-35`) records no catalog hash at the season level; catalog identity lives in each run's `run_meta`, manifest and result provenance.
