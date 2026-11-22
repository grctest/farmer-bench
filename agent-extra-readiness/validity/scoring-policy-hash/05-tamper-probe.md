# Stage 5 — Tamper probe

Harness: `.audit-harness.ts` calls `verifySealedRunResultRecord` (public export of `runner/results.ts`) against a sealed `--seed 1` record and against deliberately tampered variants.

## Results (verbatim)

```
POLICY_HASH=0931dc2ff00b29416a7070cbbfe73bc76e93b3726cd72e9886f23456d00f146d
SEALED_SCHEMA_VERSION=2
VERIFY_VALID=ACCEPTED
VERIFY_TAMPER_SCORING_HASH=REJECTED: Invalid sealed run result: provenance fingerprint does not match
VERIFY_TAMPER_SCORE_PROFIT=REJECTED: Invalid run result record: score profit is inconsistent
VERIFY_TAMPER_MODEL_KEY=REJECTED: Invalid sealed run result: provenance does not belong to this run
VERIFY_TAMPER_FINGERPRINT=REJECTED: Invalid sealed run result: provenance fingerprint does not match
VERIFY_RECOMPUTED_FINGERPRINT_SCORING_TAMPER=ACCEPTED
```

Second harness, via the validator used by persistence reads/writes:

```
VALIDATE_RECOMPUTED_HASH_TAMPER=ACCEPTED
VERIFY_RECOMPUTED_HASH_TAMPER=ACCEPTED
```

## Interpretation

Naive tampering is caught: changing `scoringHash`, `score.profitCents`, `modelKey` or `provenanceFingerprint` alone is rejected. The fingerprint check in `verifySealedRunResultRecord:580-587` is live.

But the fingerprint is computed **only** from the embedded provenance. An attacker (or a stale artifact) that swaps `provenance.scoringHash` and recomputes `provenanceFingerprint` with the exported `resultProvenanceFingerprint` produces a fully self-consistent record that verification accepts. `verifySealedRunResultRecord:571-612` never imports or compares `SCORING_POLICY_HASH` from `engine/scoring.ts`, and `resultProvenanceFingerprint:564-568` hashes only the supplied object. The only identity check is provider/modelKey consistency (`:603-610`), not policy identity.

This is exactly the "cosmetic hash" failure mode the audit is looking for: the hash travels with the result, but it is not verified against the rules. Severity: critical (F1).

## Live-caller chain for the acceptance

`writeRunResultRecord` (`results.ts:765`) and `loadRunResultRecords`→`readRunResultFile` (`results.ts:786,1375`) both call `validateRunResultRecord`; for a schemaVersion 2 value that function delegates to `verifySealedRunResultRecord` (`results.ts:420-425`). Hence the accepted tampered record passes through the same validator production persistence uses.
