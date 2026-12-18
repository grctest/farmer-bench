# Stage 5 - Tamper probe

Alter a sealed-result field and verify: does
`verifySealedRunResultRecord` detect the tampering?

## Probe execution

The prompt asks for a harness that seals a fixed-seed result and feeds a
deliberately tampered record to `src/farmbench/runner/results.ts#verifySealedRunResultRecord`.
No such harness is shipped, and this run is under a no-tests/no-simulations
operator constraint, so the probe is executed as a **static mutation matrix**
over the verification code (`results.ts` 741-779) and the fingerprint input
(`#sealedResultFingerprint`, 620-643). That is the file/symbol-level evidence
the prompt accepts.

## Mutation matrix

`bound` = the field is inside `sealedResultFingerprint`; `checked` = verified by
another assertion in `verifySealedRunResultRecord`; `detected` = the record is
rejected.

| Tampered field | Bound | Checked | Detected |
|---|---|---|---|
| `score.terminal.*` (NAV bucket, total) | yes | arithmetic 508-520 | yes: fingerprint mismatch |
| `score.opening.*` | yes | arithmetic | yes |
| `score.profitCents` / `profitable` | yes | arithmetic | yes |
| `score.outcome` | yes | outcome/failure rules | yes |
| `usage.*` | yes | token sum 521-529 | yes |
| `failureClass` | yes | excluded rule (projection omits it) | yes via fingerprint; consistency not rechecked |
| `excludedFromRanking` | yes | excluded rule (projection omits it) | yes via fingerprint; consistency not rechecked |
| `provenance.*` (incl. `scoringHash`) | yes | provider/model 770-777 | yes: fingerprint mismatch |
| `runId` / `seasonId` | yes | - | yes |
| top-level `provider` / `modelKey` | no | yes, against provenance 770-777 | yes |
| `runNumber` | **no** | no | **no** |
| `baseSeed` | **no** | no | **no** |
| `conduct` | **no** | no | **no** |
| `stewardship` | **no** | no | **no** |
| unknown extra key | n/a | schema `additionalProperties: false` | yes |
| key reorder / whitespace | n/a | canonical JSON | no change (correct) |

## Two stronger attacks

1. **Recompute the fingerprint.** The seal is an unkeyed content hash, not a
   MAC or signature (`canonicalHash`, `src/farmbench/core/canonical.ts` 68-70).
   An attacker who edits `score` and recomputes `sealedResultFingerprint`
   produces a record that verifies. There is no key material anywhere in
   `results.ts`, so verification can only prove self-consistency. The same is
   true of `provenance.scoringHash`: change it to any string and recompute the
   fingerprint, and `verifySealedRunResultRecord` accepts it because it never
   compares the value to `SCORING_POLICY_HASH` (**SP-01**).
2. **v1 card score edit.** For a v1 `RunResultRecord` with provenance,
   `validateRunResultRecord` (481-490) checks only
   `provenanceFingerprint === resultProvenanceFingerprint(provenance)`. Edit the
   score consistently (opening and terminal shifted together, profit updated)
   and the card passes; `buildLeaderboard` accepts v1 cards (**SP-08**).

## What works

- Naive tampering with the score, usage, provenance, run or season identity is
  detected by the v2 seal.
- Canonical serialization makes key order irrelevant, so the seal is stable.

## What is broken or missing

- **SP-07 (Medium)**: `runNumber`, `baseSeed`, `conduct`, `stewardship` are
  outside the seal.
- **SP-08 (Medium)**: v1 cards carry no score binding and are still ranked.
- **SP-01 (High)**: a forged `scoringHash` with a recomputed fingerprint
  verifies.
- **SP-18 (Low)**: the verification error is one generic message with no field
  name, and no exported helper produces an original/tampered pair or a
  field-level diff, so an operator cannot tell which sealed field drifted.

## Fixes

1. Extend the fingerprint to the unbound fields and bump the seal domain
   (`farmbench-sealed-result-v3`, `sealVersion: 3`).
2. Anchor `provenance.scoringHash` to `SCORING_POLICY_HASH` inside
   `verifySealedRunResultRecord`; anchoring makes a forged identity a hard
   failure even after a fingerprint recompute.
3. Stop ranking v1 cards with provenance, or bind their score.
4. Export a `diffSealedRunResult(record)` helper and name the differing
   field(s) in the thrown error.
