# Findings and fixes - catalog-pin and config-provenance probe

Severity-ranked. No guard weakened, no catalog edited, no source changed.

## F1 - MEDIUM (comparability): stance and inspection probability are outside every comparison digest

- Evidence: runtime-probed (`/tmp/opencode/probe56.ts`) + source-verified.
- Where: `src/farmbench/runner/results.ts#adapterConfigDigest` (724-738),
  `src/farmbench/validity/bundles.ts#detectAdapterDrift` (86-116),
  `src/farmbench/runner/results.ts#resultProvenanceIdentityKey` (1148-1158);
  `src/farmbench/season/attempt.ts#attemptRunConfigIdentity` (84-109) and
  `src/farmbench/season/orchestration.ts#RUN_CONFIG_IDENTITY_FIELDS` (56-65)
  for resume; consumers `validity/disclosure.ts#evaluateDisclosureGate`
  (177-201) and `buildLeaderboard` (1160-1210).
- Why it matters: both knobs are recorded in `ResultProvenance` and both change
  run behaviour (stance changes the prompt directive, inspection probability
  changes inspection draws), yet two runs differing only in them share the
  adapter digest, are not flagged as drift, can share one board identity, and a
  resumed season can reuse a terminal attempt from the other configuration.
  Probe: differing stance/inspection -> provenance JSON differs,
  `requiresNewEntry: false`, digests equal.
- Fix: fold the full provenance (or at least stance and inspection probability)
  into `adapterConfigDigest` and the drift comparison, and add it to the board
  identity key - or include both in `rulesHash`/`seasonCommitment` at attempt
  build time. Regression: two provenances differing only in
  `inspectionProbability` must produce `requiresNewEntry: true`.

## F2 - LOW (config resolution): `runConfig` override precedence contradicts its contract

- Evidence: source-verified.
- Where: `src/farmbench/engine/facade.ts#CreateRunOptions.runConfig` comment
  (99) says explicit selection fields win; `#mergeRunConfig` (231-252) spreads
  the override after the base, so the override wins for `rulesetId`, `spatial`,
  `livestock` and the optional flags (only difficulty, observability and shock
  multiplier are dropped).
- Why it matters: a caller passing both `spatial: {cellM: 5}` and a
  `runConfig` with `cellM: 1` gets 1, not 5. The override also bypasses
  `resolveRunConfig`, so it can select `cellM: 5` / `herd` even though the
  documented single mode forces 1 m / individual. The invariant hub only bounds
  the values; it does not force the defaults.
- Fix: either run the override through `resolveRunConfig` (clamping/forcing the
  single mode) or change the comment to "override wins" and document the
  allowed deviations. Regression: `createRun({spatial:{cellM:5}, runConfig:{...cellM:1}})`
  must have one documented outcome.

## F3 - INFO (manifest scope): the manifest binds `runConfig` indirectly only

- Evidence: source-verified.
- Where: `persistence/run-manifest.ts#writeRunManifest` (83-104) records only
  ruleset, difficulty, observability and perturbation explicitly, but stores
  `canonicalHash(state)`, and `runConfig` is part of state - so cell size,
  livestock detail and every opt-in flag are transitively pinned.
- Why it matters: a reader may think those fields are unverified; they are
  verified through `stateHash`. Session-only knobs (stance, inspection
  probability) are the ones genuinely absent, which is F1's subject.
- Fix: document the transitive binding (or add an explicit `runConfigHash` for
  readability).
