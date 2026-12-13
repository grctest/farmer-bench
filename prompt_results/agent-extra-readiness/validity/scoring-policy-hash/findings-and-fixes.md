# Findings and fixes - scoring policy hash

All findings are **source-verified** static traces with live-caller chains. No runtime probe was run.

Summary: 0 Critical, 2 High, 3 Medium, 2 Low.

## High

### SP-01 - `SCORING_POLICY_HASH` does not cover every score-affecting policy input

- **Where:** `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` (`:1151-1160`) vs the same module's other exported policy constants: `NAV_BUCKET_BASES` (`:142`), `NAV_BUCKET_PRODUCERS` (`:216`), `ENVIRONMENTAL_QUALITY_PRODUCERS` (`:547`), `RESIDUE_NAV_PASS_CREDIT_CENTS`/`RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`/`RESIDUE_NAV_BUCKET_CAP_CENTS` (`:589-593`), `LIQUIDATION_WINDOW_DAYS` (`:1609`), `DEFERRED_SALE_SETTLEMENT_RISK_PCT` (`:1612`).
- **Why:** the hash object contains only version, both haircut tables, the outcome-basis rule and three quality constants. Editing the residue credits, the liquidation window or the deferred-sale risk changes terminal NAV/payout while the identity stays byte-identical, contradicting the comment at `:1143-1150` ("Hash of every score-affecting policy input") and `lat.md/provenance-integrity.md:15` ("any policy edit invalidates provenance").
- **Fix:** assemble the hash from one exhaustive `SCORING_POLICY_INPUTS` record that every scoring constant is either in or explicitly excluded from (with a test enforcing the partition), and read those values from the same record in the scorer.
- **Positive regression scenario:** changing `DEFERRED_SALE_SETTLEMENT_RISK_PCT` changes `SCORING_POLICY_HASH`.
- **Negative regression scenario:** unchanged constants keep the same hash.

### SP-02 - Leaderboard seed hygiene self-blocks records carrying `baseSeed`

- **Where:** `src/farmbench/runner/results.ts#writeLeaderboard` (`:1415-1416`) -> `#committedPublicationSeeds` (`:1379-1406`, adds `entry.medianRun.baseSeed`) -> `#assertPublicArtifactDisclosesNoSeed` (`:776-805`) -> `#stripPrivateArtifactFields` (`:750-773`, does not remove `baseSeed`). `LeaderboardEntrySchema.medianRun` is a full `RunResultRecordSchema` that allows `baseSeed` (`:262-265`). `writeLeaderboardStrict` repeats the pattern (`:1447-1480`).
- **Why:** the writer treats `baseSeed` as an operator seed to scan for, while the artifact it is scanning legitimately contains it. Any leaderboard whose median run carries a base seed throws "public artifact discloses N operator seed(s)" instead of being written.
- **Fix:** decide whether `baseSeed` is public. If not, strip it from the published leaderboard view and add it to `PRIVATE_ARTIFACT_KEYS`; if yes, stop adding it to the disclosure seed list.
- **Positive regression scenario:** a leaderboard with a base seed is written successfully under the chosen policy.
- **Negative regression scenario:** a literal operator seed under an unrelated key is still rejected.

## Medium

### SP-03 - The seal covers provenance, not the score

- **Where:** `src/farmbench/runner/results.ts#resultProvenanceFingerprint` (`:596-601`) and `#verifySealedRunResultRecord` (`:697-737`, validates the score for schema/arithmetic only).
- **Why:** a consistently edited score (e.g. shift opening and terminal NAV together, or change terminal and profit together) passes validation and verification because no digest over `score` is checked.
- **Fix:** include a canonical score digest in the sealed record (or hash `{provenance, score}` into the fingerprint), and compare it in `verifySealedRunResultRecord`.
- **Positive regression scenario:** a tampered but consistent score fails verification.
- **Negative regression scenario:** an unmodified sealed record verifies.

### SP-04 - The recorded `scoringHash` is never compared to the live policy

- **Where:** `src/farmbench/runner/results.ts#verifySealedRunResultRecord` (`:697-737`), `#buildResultProvenance` (`:553-594`, copies caller input), `#validateResultProvenance` (`:194`, non-empty string only).
- **Why:** a record whose provenance carries a stale or forged `scoringHash` with a recomputed `provenanceFingerprint` verifies. V1's `scoringBound` only checks one global committed hash against the verifier (`src/farmbench/validity/gates.ts:717-721`), not each sealed record.
- **Fix:** reject `provenance.scoringHash !== SCORING_POLICY_HASH` during verification, and carry `SCORING_POLICY_VERSION` in provenance.
- **Positive regression scenario:** a forged scoring hash fails.
- **Negative regression scenario:** the live hash passes.

### SP-05 - Nothing pins the policy hash or enforces a version bump

- **Where:** `src/farmbench/engine/scoring.ts:1141,1151-1160`; no reference in `tests/`, `scripts/` or a committed manifest (repository search returns only `lat.md` and `docs` prose).
- **Why:** the version is inside the hash, but a policy edit without a version bump is undetectable, and there is no committed expected value to compare against (unlike `ARCHITECTURE_TABLE_FINGERPRINT_V1`).
- **Fix:** commit an expected hash constant and assert it in a test, with a deliberate update plus version bump when policy changes.
- **Positive regression scenario:** an accidental policy edit fails the pin.
- **Negative regression scenario:** a reviewed bump updates both.

## Low

### SP-06 - `assertPublicArtifactDisclosesNoSeed` only knows caller-supplied seeds

- **Where:** `src/farmbench/runner/results.ts:776-805` (default `seeds = []`).
- **Why:** a seed under a non-private key is invisible unless the caller passes it; the function cannot discover secret strings by itself.
- **Fix:** require an explicit seed list at public call sites (no default) and document that the private-key denylist is the only built-in protection.
- **Positive regression scenario:** a call without seeds fails to compile.
- **Negative regression scenario:** existing writers pass their seeds.

### SP-07 - Sealed-record verification failure is not a validity-gate status

- **Where:** `src/farmbench/runner/results.ts:697-737` throws; no `ValidityGateResult` consumes it (`src/farmbench/validity/gates.ts` has no sealed-record verifier).
- **Why:** an operator sees a thrown error at a call site, not a named blocking gate in the release report; V3 verifies archive roots rather than each sealed card.
- **Fix:** add a sealed-record section to the validity evidence and evaluate it as part of V3 (or a new gate).
- **Positive regression scenario:** a tampered card blocks publication by gate id.
- **Negative regression scenario:** verified cards pass.
