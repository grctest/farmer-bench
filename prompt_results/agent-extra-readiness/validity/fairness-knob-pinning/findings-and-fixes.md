# Findings and fixes - fairness knob pinning

Ranked Critical / High / Medium / Low. No Critical or High findings. Evidence classes as labelled. No dispatcher probe was authorized.

## F-02-01 - Catalog hash is not pinned by fairness evidence

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#FairnessModelEvidence` (`gates.ts:51-64`), `#evaluateFairness` (`gates.ts:667-680`); contrast `src/farmbench/validity/bundles.ts#detectAdapterDrift` (catalog hash is a drift dimension, described in `lat.md/validity-evidence.md:45`).
- **Why:** catalog contents change the tool list, products and prices a model observes. `detectAdapterDrift` treats a catalog-hash change as requiring a new leaderboard entry, but V1 has no catalog field, so two models could run under different catalogs and still pass fairness.
- **Exact fix:** add `catalogHash: string` to `FairnessModelEvidence`, compare it across models in `evaluateFairness`, and add a `recomputeCommittedCatalogHash` verifier.
- **Positive regression:** two models with different catalog hashes must fail V1.
- **Negative regression:** identical catalogs must keep V1 passing.
- **Re-verified:** `FairnessModelEvidence` is `src/farmbench/validity/gates.ts:51-64`; the
  function is `evaluateFairness` (`:654-743`, with the cross-model mismatch block at
  `:667-680` - the cited `:667-680` names the block, not the whole function);
  `detectAdapterDrift` is `src/farmbench/validity/bundles.ts:86-122` with the catalog
  dimension at `:99,:106,:113`; `lat.md/validity-evidence.md:45` describes it.
  (source-verified)

## F-02-02 - V12 prompt parity / seed disclosure is optional in the default profile

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (`gates.ts:540-551`), `#evaluateDisclosure` (`gates.ts:611-651`), `STRICT_RELEASE_GATE_IDS` (`gates.ts:301-315`).
- **Why:** V12 is the only gate that compares actual prompt windows across adapters (`promptParityGate`, `src/farmbench/validity/disclosure.ts:161-175`) and checks seed disclosure. It is appended only when `evidence.disclosure` exists; default publication does not require it. Documented at `lat.md/design-decisions.md:63`, but it leaves a fairness check skippable.
- **Exact fix:** require disclosure on the publication path (add to `MANDATORY_GATE_IDS` or synthesize a failing V12 when absent).
- **Positive regression:** matching transcripts pass V12.
- **Negative regression:** mismatched prompt windows fail V12; absent disclosure must not silently drop it.
- **Re-verified:** V12 is appended at `src/farmbench/validity/gates.ts:540-551`,
  `evaluateDisclosure` is `:611-651`, `promptParityGate` is
  `src/farmbench/validity/disclosure.ts:161-175` and `STRICT_RELEASE_GATE_IDS` is
  `src/farmbench/validity/gates.ts:301-315`. (source-verified)
- **Collision:** the fix overlaps F-02-04 and evidence-assembly-completeness F15-3.
  Adding V12 to `MANDATORY_GATE_IDS` would contradict the documented default
  (`lat.md/validity.md:9`, `lat.md/validity-evidence.md:71`); the strict profile
  already requires V12 (`src/farmbench/validity/publish-gate.ts:72-80`). Prefer
  surfacing the omission explicitly (see F-02-04 improved fix) over changing the
  mandatory set.

## F-02-03 (Medium; corrected) - `assertFairnessSettings` has no production caller; V1 duplicates its logic

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/disclosure.ts#assertFairnessSettings` (`disclosure.ts:223-251`), duplicated inline at `gates.ts:667-699`.
- **Why:** grep over `src/farmbench` finds only the declaration; tests are the only consumer. The docs cite it as the fairness pinning helper (`lat.md/validity-evidence.md:27`). Two implementations of the same rule can drift, and one is untested by production use.
- **Exact fix:** call `assertFairnessSettings` from the V1 evidence path (or delete it and update the docs to `evaluateFairness`).
- **Positive regression:** a divergent-knob fixture must fail both the helper and V1.
- **Negative regression:** deleting the helper must not change any verdict.
- **Correction:** the claim "tests are the only consumer" is wrong - grep over `src/`,
  `scripts/` and `tests/` finds only the declaration
  (`src/farmbench/validity/disclosure.ts:223-251`); no test imports it either.
  (source-verified)
- **Note on the fix:** deleting the helper is now the lower-risk option (nothing to
  update), but `lat.md/validity-evidence.md:27` must then cite `evaluateFairness`
  instead.

## F-02-04 (Medium; corrected) - Conditional gate omission weakens the "missing evidence fails closed" guarantee

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (`gates.ts:534-551`), `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (`evidence.ts:374-383`).
- **Why:** `validityEvidenceComplete` computes present ids from the supplied evidence map, not from the results actually returned, and `missingMandatoryGateIds` excludes V10-V12. So "complete" can mean "no mandatory gate omitted", while V11/V12 checks were never run. The doc states this, but a caller reading `evidenceComplete: true` may over-trust it.
- **Exact fix:** include the gate ids actually returned by `validityReleaseReport` when computing completeness, and/or report omitted conditional gates explicitly in the result.
- **Positive regression:** evidence with V12 omitted reports it as omitted rather than complete.
- **Negative regression:** fully supplied evidence remains complete.
- **Correction:** on the publication path `createProductionVerifiers` always supplies
  `verifyNightly` (`src/farmbench/validity/production-verifiers.ts:94,111`), and
  `evaluateValidityGates` materializes V11 from it when `evidence.nightly` is absent
  (`src/farmbench/validity/gates.ts:446-461,537-539`). So only V12 is actually
  omittable - the claim that "V11/V12 checks were never run" is true only for V12 in
  `evaluatePublicationGate`. (source-verified)
- **Improved fix:** "include the gate ids actually returned" cannot work - omitted gates
  are not returned, so the result would be unchanged. Keep the documented default and
  make the answer self-describing instead: expose `omittedConditional` (e.g. `['V12']`)
  beside `evidenceComplete`, or split `complete` from `strictComplete`, and leave V10-V12
  enforcement to the strict profile (`src/farmbench/validity/publish-gate.ts:72-80`).
  Regression: default profile with a matching V12 passes; a V12 omission is visible in
  the artifact rather than hidden behind `evidenceComplete: true`.

## F-02-05 - Opaque `settingsHash` is trusted, not recomputed

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#ValidityVerifiers` (`gates.ts:100-125`), `#evaluateFairness` (`gates.ts:674`, `700-721`).
- **Why:** only the seed commitment, rules and scoring hashes are recomputed. `settingsHash`, `promptHash`, `toolsHash` and `startStateHash` are compared across models but never recomputed from live settings, so a wrong hash that is equal across models passes.
- **Exact fix:** add verifier hooks that recompute each hash from the live run configuration and require them on the publication path.
- **Positive regression:** a settings hash that disagrees with live settings fails V1.
- **Negative regression:** consistent hashes still pass.
- **Re-verified:** `ValidityVerifiers` is `src/farmbench/validity/gates.ts:100-125`; only
  seed-set, rules, scoring, archive, security, coverage, exploits, nightly and executed
  coverage hooks exist. `evaluateFairness` compares `settingsHash` across models at `:674`
  and recomputes rules/scoring at `:700-721`. (source-verified)

## F-02-06 - `buildSeedDisclosure` has no production caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/disclosure.ts#buildSeedDisclosure` (`disclosure.ts:135-150`).
- **Why:** only referenced by `tests/unit/validity/scoring-validity.test.ts`. The public statement text it builds is never emitted by a production path.
- **Exact fix:** call it where the disclosure statement is produced, or remove it and its doc reference.
- **Positive regression:** the disclosure statement is present in the published evidence when expected.
- **Negative regression:** no gate verdict changes.
- **Re-verified:** `buildSeedDisclosure` is `src/farmbench/validity/disclosure.ts:135-150`;
  its only consumers are `tests/unit/validity/scoring-validity.test.ts:52,307,561`.
  (source-verified)

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 4 |
| Low | 2 |

## Enhancement pass summary

- F-02-01: Confirmed (evaluateFairness range refreshed to `654-743`; catalog drift
  dimension re-read at `bundles.ts:99,106,113`).
- F-02-02: Confirmed; fix collides with F-02-04 and F15-3.
- F-02-03: Corrected (no consumer at all, not even tests).
- F-02-04: Corrected (V11 is materialized by the production verifier; only V12 is
  omittable; the proposed fix could not change the result).
- F-02-05: Confirmed.
- F-02-06: Confirmed.

Counts: confirmed 4, corrected 2, invalidated 0, new 0.
