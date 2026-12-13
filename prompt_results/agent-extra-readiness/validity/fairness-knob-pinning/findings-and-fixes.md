# Findings and fixes - fairness knob pinning

All findings are **source-verified** (static trace with live-caller chains). No runtime probe was run.

Summary: 0 Critical, 3 High, 4 Medium, 2 Low.

## High

### FK-01 - V1 fairness evidence is entirely hand-authored; nothing computes the pinned hashes from a run

- **Where:** `src/farmbench/validity/gates.ts#FairnessModelEvidence` (`:51-64`) <- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (`:109-126`, pass-through only) <- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:62-66`). Repository-wide search for writers of `startStateHash`, `promptHash`, `toolsHash` or `settingsHash` finds only `gates.ts` and the mirror in `disclosure.ts`.
- **Why:** no season, runner or script emits V1 evidence. The only independently recomputed value is the seed commitment (`production-verifiers.ts:68-74,99`). Every other "pinned" value is an operator assertion, which is exactly what `lat.md/design-decisions.md#Evidence over claims` says publication must not accept.
- **Fix:** add `collectFairnessEvidence(manifest)` that derives each row from `AttemptManifest` (`stance`, `inspectionProbability`, `modelSettings`, `promptTemplateHash`; `src/farmbench/season/manifests.ts:43-83`) and run provenance (`observabilityLevel`, `perturbationProfile`; `src/farmbench/runner/run-provenance.ts:31-40`).
- **Positive regression scenario:** a season whose manifest changes one model's inspection probability produces a V1 mismatch without any hand edit.
- **Negative regression scenario:** an unchanged season still passes V1.

### FK-02 - The fairness model list is not bound to the season; one model passes V1

- **Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (`:666-680` mismatches, `:699` `models.length > 0`, `:728-736` pass).
- **Why:** V1 compares supplied rows against each other but never against the models that actually ran. Omitting a divergent model makes the gate pass, and duplicate or empty `modelKey` values are accepted.
- **Fix:** require the evidence model list to equal the season's model set (unique, non-empty keys) before comparing knobs.
- **Positive regression scenario:** evidence listing one of two season models fails V1.
- **Negative regression scenario:** both models listed and matching passes.

### FK-03 - The "seed set" commitment is a single-seed commitment

- **Where:** `src/farmbench/validity/gates.ts#FairnessModelEvidence.seedSetHash` (`:53`) <- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:68-74,99`) -> `src/farmbench/engine/season-seed.ts#commitSeasonSeed` (`:24-29`, SHA-256 of `salt NUL seed`).
- **Why:** a season draws many seeds per model, but the verifier recomputes a commitment over one operator seed string. Multi-seed fairness is therefore not provable from the commitment.
- **Fix:** commit to a canonical sorted seed set (`commitSeasonSeed(canonicalHash(sortedSeeds), salt)`) or add a dedicated seed-set commitment.
- **Positive regression scenario:** adding an uncommitted seed to a model's set fails V1.
- **Negative regression scenario:** the published seed set still verifies.

## Medium

### FK-04 - `assertFairnessSettings` is dead code and weaker than V1

- **Where:** `src/farmbench/validity/disclosure.ts#assertFairnessSettings` (`:223-251`); no caller in `src/`, `scripts/` or `tests/`.
- **Why:** it compares models to each other only (`:234-250`) and accepts all-null knobs; V1 additionally requires knobs to be set (`gates.ts:688-699`). An exported fairness helper that no gate calls is a dead seam.
- **Fix:** call it from fairness evidence assembly after applying the non-null check, or delete it and keep one implementation in `gates.ts`.
- **Positive regression scenario:** a helper call with null stance throws.
- **Negative regression scenario:** matching non-null settings pass.

### FK-05 - Dropping a conditional evidence section removes the check instead of failing

- **Where:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (`:534-551`); scripts path `scripts/validity-gates.ts#runCollection` (no V10 injection).
- **Why:** V11/V12 are emitted only when `nightly`/`disclosure` exist, and V10 only when `v10` exists. The CLI injects V10 (`publish-gate.ts:149-161`) but the scripts path does not. The default profile has no other requirement, so dropping disclosure or nightly still publishes (documented at `lat.md/design-decisions.md:63`).
- **Fix:** make V11/V12 mandatory on the publication path (or invoke the strict profile), and inject V10 in the scripts path.
- **Positive regression scenario:** evidence without disclosure fails publication.
- **Negative regression scenario:** complete evidence passes.

### FK-06 - Stance separability is optional and passes when absent

- **Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (`:722-727`).
- **Why:** `stanceSeparable` is true when `stanceSeparability` is undefined, so the stance knob can be pinned without any proof the stances produce distinguishable conduct. `StanceSeparabilityReport` exists in `src/farmbench/runner/conduct.ts:437-445` but is not required.
- **Fix:** fail V1 when the report is absent, or fold separability into the evidence collector.
- **Positive regression scenario:** a degenerate stance sweep fails V1.
- **Negative regression scenario:** a separable sweep passes.

### FK-07 - Horizon, execution path and catalog are observing knobs with no fairness field

- **Where:** `src/farmbench/validity/gates.ts#FairnessModelEvidence` (`:51-64`) vs `src/farmbench/cli/commands/run.ts:185-202` (`--years`, `--execution-path`) and catalog hashing.
- **Why:** two runs with different horizons or execution paths can share an identical fairness record, even though they change what the model observes and can do.
- **Fix:** add explicit fields and compare them like the other knobs.
- **Positive regression scenario:** differing `--years` fails V1.
- **Negative regression scenario:** equal horizons pass.

## Low

### FK-08 - Pinned knob values are not validated against their published domains

- **Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (`:688-699`).
- **Why:** `inspectionProbability` is only non-null (not bounded to [0,1]) and stance/difficulty/observability/perturbation are arbitrary strings; the scenario parser already knows the valid ranges (`src/farmbench/runner/scenario-library.ts:689-695`).
- **Fix:** import the published unions and bounds and validate each knob value.
- **Positive regression scenario:** `inspectionProbability: 2` fails V1.
- **Negative regression scenario:** `0.1` passes.

### FK-09 - V12 profile-parity verifier is never supplied in production

- **Where:** `src/farmbench/validity/gates.ts#ValidityVerifiers` (`:107,124`) <- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:98-113`).
- **Why:** a supplied `disclosure.profile` always fails V12 ("verifier missing", `gates.ts:634-645`); without it, profile parity is never checked.
- **Fix:** wire a baseline-vs-renamed canonical hash verifier, or reject profile evidence in production.
- **Positive regression scenario:** a reworded profile with a different hash fails V12.
- **Negative regression scenario:** identical hashes pass.
