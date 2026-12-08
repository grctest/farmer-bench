# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 3, Low 4.

## SCORE-01 — Sealed-record verification does not bind the score or provenance hashes (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#verifySealedRunResultRecord` (697-738); `#resultProvenanceFingerprint` (596-600).
- Why: the verifier checks schema, the provenance fingerprint (which hashes only the provenance object), v1 score consistency and provider/model identity. A sealed record whose `score` is consistently edited (terminal cash/total and profitCents raised together) passes. A provenance `scoringHash`/`rulesHash` changed with a recomputed fingerprint also passes, since only provider/model are cross-checked.
- Exact fix: verify `portableProvenanceHash(record)` (which already includes `score`) against a declared portable seal, and compare provenance hashes to committed season values; or extend the sealed fingerprint to cover `score`.
- Regression (positive): an untampered sealed record still verifies.
- Regression (negative): raising `score.terminal.cash`, `score.terminal.total` and `score.profitCents` by 1000 must throw; changing `provenance.scoringHash` and recomputing `provenanceFingerprint` must throw.
- Re-verified: `src/farmbench/runner/results.ts:596-600` (fingerprint over provenance only), `:697-738` (schema + fingerprint + v1 view + provider/model) (source-verified).
- Improved fix: the proposed seal comparison is circular if the declared seal is stored in the same artifact: `evaluatePublicationGate` recomputes the seal from the same evidence file it reads the declared value from (`publish-gate.ts:97-104`), so a tamperer can update both. Also `portableProvenanceFields` substitutes the live `SCORING_POLICY_HASH` for the record's own `provenance.scoringHash` (`results.ts:648-671`), so the portable seal cannot attest which policy the record declared. Bind the record to a value held outside it (committed season manifest/root hash or a signature), and include the record's provenance `scoringHash`/`rulesHash`/`seasonCommitment` in the portable fields (or compare them with committed season values). Regression: tampering score and recomputing the declared seal still fails against the external commitment; editing `provenance.scoringHash` fails.

## SCORE-02 — Season report seed check passes no seeds (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/season/reports.ts#writeSeasonReport` (340); `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` (775-807).
- Why: with an empty seed list the assertion only strips private keys; a season seed embedded under an ordinary key (e.g. a note or id) is not detected. `writeLeaderboard` does pass seeds.
- Exact fix: collect committed publication seeds (`commitPublicationSeedsStrict` or `committedPublicationSeeds`) and pass them to the assertion.
- Regression (positive): a seed-free report writes.
- Regression (negative): a report containing the committed seed under a non-private key throws.
- Re-verified: `src/farmbench/runner/results.ts:775-807` (default `seeds = []`), `src/farmbench/season/reports.ts:340` (called with one argument) (source-verified).
- Improved fix: `committedPublicationSeeds`/`commitPublicationSeedsStrict` need a `dataDir` and a `Leaderboard` (`results.ts:1370-1466`), neither of which `writeSeasonReport` has, and `report.leaderboard` can be `null` (`reports.ts:186-188`). Thread the operator/season seed set from the season CLI (or the season manifest) into `writeSeasonReport` as an explicit argument, and pass the leaderboard seeds too when a board exists. Apply NEW-01's short-seed guard at the same time, otherwise a one-character seed turns this check into a guaranteed false positive.

## SCORE-03 — Sealed-record verification failure is only a thrown error (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#loadRunResultRecords` (930-1015); `src/farmbench/validity/gates.ts#evaluateDisclosure` (611-651).
- Why: a tampered seal throws an `AggregateError` during load, before any gate runs, so an operator sees a stack-style failure rather than a failing validity-gate id. Seed-disclosure violations, by contrast, are caught and turned into a failing V12.
- Exact fix: add a verification evidence section (or fold into V3) that records `verifySealedRunResultRecord` outcomes as a gate status with per-run detail.
- Regression (positive): a clean archive yields a passing verification gate.
- Regression (negative): one tampered run yields a failing gate naming its runId instead of an uncaught throw.
- Re-verified: `src/farmbench/runner/results.ts:1611-1627` loads via `validateRunResultRecord` → `:455-462` → `verifySealedRunResultRecord`, and `:991-1004` aggregates failures into `AggregateError`; `src/farmbench/validity/gates.ts:611-651` catches disclosure errors into a V12 result (source-verified).

## SCORE-04 — Scoring identity is not agent-facing (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (2931).
- Why: the observation surfaces state/NAV but not the policy hash, version or haircuts. A farmer agent cannot reason about the scoring policy, though it sees NAV.
- Exact fix: document as operator-only, or add an optional read-only observation field.
- Regression (positive): default observation bytes unchanged.
- Regression (negative): the field appears only when opted in.
- Re-verified: `src/farmbench/engine/observe.ts:2931` is still the observation entry point, and a grep for `SCORING_POLICY|scoringHash|FORCED_LIQUIDATION` across `observe*.ts` returns no matches (source-verified).

## SCORE-05 — Haircut alias can diverge (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-valuation.ts` (19-21) vs `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (798-820).
- Why: the 0.85 growing-crop haircut is repeated as a legacy alias; the doc says scoring is the authority. A change in the table without the alias would silently diverge.
- Exact fix: import the scoring table value instead of restating 0.85.
- Regression (positive): alias equals `FORCED_LIQUIDATION_HAIRCUTS.growing`.
- Regression (negative): changing the table changes the alias automatically (no stale literal).
- Re-verified: `src/farmbench/engine/crop-valuation.ts:19-23` still declares `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85`; `src/farmbench/engine/scoring.ts:798-820` still has `growing: 0.85` (source-verified).
- Improved fix: `scoring.ts` already imports `growingCropValueCents` from `crop-valuation.ts` (`scoring.ts:24-27`), so importing scoring back into crop-valuation creates a cycle. Move the haircut table (or just the growing factor) into a neutral dependency-free module - the `grade-discounts.ts` pattern - and have both files import it; alternatively delete the alias and update `tests/unit/consequence-economics-calibration.test.ts:73`, which pins the literal 0.85. Regression: alias equals the neutral constant; changing the constant changes both consumers.

## SCORE-06 — Portable seal mismatch is advisory (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal` (130-144); `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (documented at `lat.md/validity.md:87`).
- Why: the recomputed-vs-declared comparison is published as `portableSeals` but does not enter `allowed`, so a mismatched seal does not block publication.
- Exact fix: make a declared-and-mismatched portable seal a blocking condition (or explicitly keep it advisory and document that SCORE-01 must be addressed elsewhere).
- Regression (positive): matching seal publishes.
- Regression (negative): declared seal that does not match the recomputed hash blocks.
- Re-verified: `src/farmbench/validity/production-verifiers.ts:130-144` still returns `matches` but nothing consumes it for `allowed`; `src/farmbench/validity/publish-gate.ts:76-104` computes `allowed` before `portableSeals` (source-verified).

## New findings (enhancement pass)

## NEW-01 - Medium - Seed-disclosure check false-positives on short seeds

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` (`results.ts:775-807`); callers `#writeLeaderboard` (`:1408-1415`), `#writeLeaderboardStrict` (`:1468-1479`), `src/farmbench/validity/disclosure.ts#assertSeedDisclosure` (`:78-100`); raw seed source `src/farmbench/season/manager.ts:142-143`.
- **Why:** leak detection is a raw substring test (`stripped.includes(seed)` plus the quoted variants, `results.ts:790-798`) with no minimum length or token boundary. The season CLI accepts any seed up to 128 characters and has no minimum (`season/cli.ts:551-556`), and `--seed 1` is the documented example. With seed `"1"`, every artifact containing the digit 1 - every NAV cents value, hash, date or model name - is reported as a leak: `writeLeaderboard` throws and V12 fails even though no seed was disclosed. This is a fail-closed false positive that blocks legitimate publication, not a leak.
- **Exact fix:** match short seeds only as complete values/tokens (e.g. exact string equality of a value, or a quoted JSON token), keep substring matching above a minimum entropy/length threshold, and skip or explicitly annotate seeds below it. Do not silently drop them.
- **Positive regression:** a long committed seed embedded under a non-private key is still rejected.
- **Negative regression:** seed `"1"` with a clean leaderboard does not throw; a value equal to the full seed still throws.

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| SCORE-01 | Medium | Confirmed | `results.ts:596-600`, `:697-738` |
| SCORE-02 | Medium | Confirmed | `results.ts:775-807`; `reports.ts:340` |
| SCORE-03 | Low | Confirmed | `results.ts:991-1004`, `:1611-1627`; `gates.ts:611-651` |
| SCORE-04 | Low | Confirmed | `observe.ts:2931`; no policy reference in observe*.ts |
| SCORE-05 | Low | Confirmed | `crop-valuation.ts:19-23`; `scoring.ts:24-27`, `:798-820` |
| SCORE-06 | Low | Confirmed | `production-verifiers.ts:130-144`; `publish-gate.ts:76-104` |
| NEW-01 | - | New (Medium) | `results.ts:775-807`, `:1408-1479`; `disclosure.ts:78-100`; `manager.ts:142-143` |

Counts: 6 confirmed, 0 corrected, 0 invalidated, 0 superseded, 0 needs-runtime, 1 new.

Fix assessment: SCORE-03, SCORE-04 and SCORE-06 are valid as written. SCORE-01 is incomplete (circular seal; live-constant substitution). SCORE-02 is incomplete (missing dataDir/leaderboard; short-seed interaction). SCORE-05 is wrong as written (import cycle); see its `Improved fix:`.
