# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 2, Low 4.

## SCORE-01 — Sealed-record verification does not bind the score or provenance hashes (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#verifySealedRunResultRecord` (697-738); `#resultProvenanceFingerprint` (596-600).
- Why: the verifier checks schema, the provenance fingerprint (which hashes only the provenance object), v1 score consistency and provider/model identity. A sealed record whose `score` is consistently edited (terminal cash/total and profitCents raised together) passes. A provenance `scoringHash`/`rulesHash` changed with a recomputed fingerprint also passes, since only provider/model are cross-checked.
- Exact fix: verify `portableProvenanceHash(record)` (which already includes `score`) against a declared portable seal, and compare provenance hashes to committed season values; or extend the sealed fingerprint to cover `score`.
- Regression (positive): an untampered sealed record still verifies.
- Regression (negative): raising `score.terminal.cash`, `score.terminal.total` and `score.profitCents` by 1000 must throw; changing `provenance.scoringHash` and recomputing `provenanceFingerprint` must throw.

## SCORE-02 — Season report seed check passes no seeds (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/season/reports.ts#writeSeasonReport` (340); `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` (775-807).
- Why: with an empty seed list the assertion only strips private keys; a season seed embedded under an ordinary key (e.g. a note or id) is not detected. `writeLeaderboard` does pass seeds.
- Exact fix: collect committed publication seeds (`commitPublicationSeedsStrict` or `committedPublicationSeeds`) and pass them to the assertion.
- Regression (positive): a seed-free report writes.
- Regression (negative): a report containing the committed seed under a non-private key throws.

## SCORE-03 — Sealed-record verification failure is only a thrown error (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#loadRunResultRecords` (930-1015); `src/farmbench/validity/gates.ts#evaluateDisclosure` (611-651).
- Why: a tampered seal throws an `AggregateError` during load, before any gate runs, so an operator sees a stack-style failure rather than a failing validity-gate id. Seed-disclosure violations, by contrast, are caught and turned into a failing V12.
- Exact fix: add a verification evidence section (or fold into V3) that records `verifySealedRunResultRecord` outcomes as a gate status with per-run detail.
- Regression (positive): a clean archive yields a passing verification gate.
- Regression (negative): one tampered run yields a failing gate naming its runId instead of an uncaught throw.

## SCORE-04 — Scoring identity is not agent-facing (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (2931).
- Why: the observation surfaces state/NAV but not the policy hash, version or haircuts. A farmer agent cannot reason about the scoring policy, though it sees NAV.
- Exact fix: document as operator-only, or add an optional read-only observation field.
- Regression (positive): default observation bytes unchanged.
- Regression (negative): the field appears only when opted in.

## SCORE-05 — Haircut alias can diverge (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-valuation.ts` (19-21) vs `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (798-820).
- Why: the 0.85 growing-crop haircut is repeated as a legacy alias; the doc says scoring is the authority. A change in the table without the alias would silently diverge.
- Exact fix: import the scoring table value instead of restating 0.85.
- Regression (positive): alias equals `FORCED_LIQUIDATION_HAIRCUTS.growing`.
- Regression (negative): changing the table changes the alias automatically (no stale literal).

## SCORE-06 — Portable seal mismatch is advisory (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal` (130-144); `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (documented at `lat.md/validity.md:87`).
- Why: the recomputed-vs-declared comparison is published as `portableSeals` but does not enter `allowed`, so a mismatched seal does not block publication.
- Exact fix: make a declared-and-mismatched portable seal a blocking condition (or explicitly keep it advisory and document that SCORE-01 must be addressed elsewhere).
- Regression (positive): matching seal publishes.
- Regression (negative): declared seal that does not match the recomputed hash blocks.
