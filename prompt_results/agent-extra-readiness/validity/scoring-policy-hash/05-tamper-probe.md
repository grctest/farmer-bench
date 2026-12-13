# Stage 5 - Tamper probe

Alter a sealed-result field and verify; does `verifySealedRunResultRecord` detect the tampering?

## Static probe

| Tampered field | Detected? | Why |
|---|---|---|
| `provenance.modelKey` (or any provenance field) without updating the fingerprint | **Yes** | `results.ts:697-707` recomputes `resultProvenanceFingerprint` and compares |
| `provenanceFingerprint` alone | **Yes** | Same comparison |
| `provider`/`modelKey` on the record vs provenance | **Yes** | `:728-736` |
| `score.terminal.total` plus `profitCents` plus `profitable` kept consistent | **No** | The fingerprint covers provenance only; the score is validated for schema/arithmetic (`validateRunResultRecord`, `:455-...`) but not compared to any sealed digest |
| `score.opening.total` and `score.terminal.total` shifted together | **No** | NAV breakdown reconciles and profit stays consistent |
| `provenance.scoringHash` **and** the fingerprint recomputed | **Yes at schema level, no at policy level** | The record verifies because the fingerprint matches the edited provenance; it is only rejected if some other layer compares to the live hash, and none does |
| `baseSeed` | **No** | Not covered by the provenance fingerprint |

## What works

Provenance tampering and identity mismatches are detected, and the sealed view is always verified before it is exposed (`asRunResultRecordView`, `:436-445`, called from `validateRunResultRecord`, `:455-462`).

## What is broken or missing for an agent

1. The probe the prompt describes ("alter a sealed-result field") is only detected for provenance fields. The score itself is not sealed by this function.
2. A forged `scoringHash` with a recomputed fingerprint passes, so the "scoring identity" can be detached from the live policy without detection at verification.
3. Verification failure is a thrown `TypeError`, not a structured gate status (stage 8).

## How to fix

- Extend the sealed record with a digest over `score` (or include the score in the fingerprint input) so a consistent-but-altered score is detected.
- Compare `provenance.scoringHash` with `SCORING_POLICY_HASH` during verification.
- Return structured `{ok, failures}` in addition to throwing.

## Evidence class

Source-verified static probe. Runtime not re-probed.
