# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or
does it leak into state?

## Evidence that exists

- **Provenance:** `runner/results.ts#buildResultProvenance` records the level;
  `persistence/run-manifest.ts#writeRunManifest` writes `observabilityLevel` beside the
  canonical `stateHash`; `runner/run-provenance.ts#runProvenanceFromState` reads it from
  state. A run can therefore be grouped by fidelity after the fact.
- **Report key:** `observabilityReportKey` (`runner/observability.ts:278`) plus the hashed
  `reportKey` in the projected observation lets results be grouped without exposing the raw
  seed (`observability.ts:194`, `202-208`).
- **Transform-level tests:** `tests/unit/runner/agent-surface.test.ts:171-210` covers
  determinism, level metadata, and that `noisy` changes a field reading.

## Evidence that is missing

- **No cross-level state equivalence test.** Nothing asserts
  `stateHash(seed, actions, full) === stateHash(seed, actions, level)` (normalizing
  `runConfig`). The strongest guarantee of this lens is therefore unverified by the suite.
- **`missing` is second-class.** `runner/scenario-library.ts:789-792` maps a `missing`
  run-config level to `full` for the three-level scenario `observability`; run-config
  invariants allow only `full|noisy|delayed`
  (`engine/state/invariants-advanced-systems.ts:425-428`); `ResultProvenance` accepts only
  those three (`runner/results.ts:216-223`). Only a direct `createSession`/provider option
  can reach `missing` (`runner/dispatcher.ts:480-483`,
  `providers/session.ts#ProviderDayOptions`).
- **No fixed-seed season artifact for this lens.** No recorded `--seed 1` run at each level
  with identical action script exists in the repository; comparing views would require a
  runtime probe, which this audit is not permitted to run.

## Conclusion

The code path is view-only (stages 2–7), but the *evidence* that a 365-day season is
view-only is not produced by the current suite. Adding one scripted dispatcher test that
plays the same calls at each level and compares normalized state hashes plus cash/NAV would
close it.

**Runtime not re-probed.**
