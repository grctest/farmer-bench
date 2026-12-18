# Stage 8 — Evidence and settlement

**Verdict: FAIL.** Nothing in the repository produces evidence over a fixed-seed 365-day year that the four fidelity levels are view-only. The one validity probe that names observability neutrality is a caller-boolean self-attestation, the published reference artifact has no observability arms, and the `missing` label is not durably recorded in results.

## What the docs promise

- `lat.md/validity.md#Exploits, metamorphic, and counterfactual`: adversarial probes prove simple strategies cannot beat the scoring policy; `observability-state-neutrality` is one of the advanced-systems check ids.
- `lat.md/provenance-integrity.md#Manifest and result sealing`: a sealed card binds provenance, and `ResultProvenanceSchema` lists observability among the optional bound fields.
- `lat.md/design-decisions.md#Evidence over claims`: "Publication requires collected artifacts, not prose assertions."

## What the code does

### The neutrality probe is a stub

`src/farmbench/validity/exploits.ts#runAdvancedSystemsExploitChecks` calls `#observabilityNeutralityCheck` with an input that production callers never supply:

- `AdvancedSystemsExploitInput.observability` is `{hiddenStateVisible, stateChangedByObservation}` (lines 993–996).
- `#observabilityNeutralityCheck` merely sums the two booleans (lines 1087–1100).
- Defaults are `hiddenStateVisible: false, stateChangedByObservation: false` (lines 1135–1138).
- `#collectDominanceEvidence` is the only production caller and passes only `option` (lines 1215–1226); the season/validity path passes nothing.

The check therefore always reports "observability remains a pure observation transform" without ever building an observation, running a tool or comparing a state hash. It is evidence of the caller's assertion, not of the mechanic.

### No cross-fidelity artifact

- `docs/reference/scripted-year-baseline.json` contains no `observability` field at all (grep: zero occurrences); every published reference attempt is a default full-fidelity run.
- `scripts/check-reference-year.ts` recomputes the same full-fidelity scripted years and 120 lens counterfactuals; it has no fidelity arm.
- The tests that touch observability pin determinism and identity, not semantic parity: `tests/unit/runner/agent-surface.test.ts` checks that two calls at the same level agree and that `full` is the same object, `tests/unit/providers/provider-observability.test.ts` checks that the prompt carries the level and no seed, and `tests/unit/zz-todo-v3-contracts.test.ts` checks that read tools project deterministically for each level. None runs the same seed under two levels and compares terminal state hashes or NAV.
- `lat.md/validity.md#Publication gates` says V1 fairness pins the observability knob, but that is configuration evidence (the level was declared), not behavioural evidence (the level did not change settlement).

### The label is not durably recorded

- `src/farmbench/runner/results.ts#ResultProvenanceSchema` types `observability` as `full|noisy|delayed` only (lines 222–228). `src/farmbench/season/attempt.ts#buildAttemptProvenance` deliberately omits it when the day option is `missing` (lines 409–411), even though `#attemptRunConfigIdentity` keeps `observability: 'missing'` (line 106) and `modelSettings` embeds it (line 393).
- For scripted CLI runs, `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState` stores the label in a **non-enumerable** property (`STATE_PROVENANCE_KEY`, line 78). `src/farmbench/runner/market-rhythm.ts#enableMarketRhythm` returns a spread copy at session creation, and every immutable state update spreads again, so the property is gone after the first step. `src/farmbench/persistence/run-manifest.ts#writeRunManifest` then reads `#runProvenanceFromState`, which falls back to `runConfig.observability` (the three-level engine field, usually absent/`full`). A `farmbench run --driver scripted_farm_year --observability noisy|delayed|missing` run is therefore persisted with the wrong fidelity label.
- `src/farmbench/runner/labels.ts#toPersistedRunModeLabels`/`#fromPersistedRunModeLabels` are the intended label bridge but have no internal caller; the persistence path reads provenance directly.
- `observabilityReportKey` is published inside the observation for non-full levels (`observability.ts` lines 194, 283–289) but no result artifact records it; grouping is done from `observabilityLevel`.

**Live-caller chains:** `runRunCommand` → `runScriptedFarmYears({observability})` → `createScriptedFarmSession` → `createSession`; and `persistScoredRun` → `writeRunManifest` → `runProvenanceFromState` → `runProvenanceFromConfig`. Season: `executeAttemptInner` → `buildAttemptProvenance` → `buildResultProvenance` → `ResultProvenanceSchema`; `orchestrateSeason` → `attemptRunConfigIdentity` → `AttemptManifest.runConfigIdentity`.

## Findings

- **FB-04 (High):** no executed evidence that fidelity is view-only; the named probe is a stub fed by constants.
- **FB-05 (Medium):** `missing` cannot be represented in sealed result provenance; the schema stops at three levels.
- **FB-06 (Medium):** explicit observability labels are lost in persisted scripted-run manifests because the provenance seam is non-enumerable.
- **FB-15 (Low):** the published `reportKey` has no consumer, so results are not actually grouped by fidelity as the doc suggests.

## What works

- The four-level taxonomy is correctly declared for the observation transform and provider session, and the three-level subset is correctly enforced for engine run config and scenario configuration (`OBSERVABILITY_LEVELS` in `runner/observability.ts` vs `engine/state/advanced-systems-state.ts#ObservabilityLevel`).
- `runScenario` correctly retains `missing` as a persisted alias while mapping it to `full` for the three-level scenario result (`scenario-library.ts` lines 792–806).
- Season resume rejects a changed observability because `AttemptRunConfigIdentity` includes it.
