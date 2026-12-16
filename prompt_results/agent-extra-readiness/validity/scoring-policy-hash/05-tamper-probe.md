# Stage 5 - Tamper probe

## Probe A - tamper provenance

Alter `provenance.scoringHash` (or `modelKey`, `rulesHash`, ...):
`verifySealedRunResultRecord` (results.ts:697-738) recomputes
`resultProvenanceFingerprint` and throws "provenance fingerprint does not
match". **Detected.** It also checks the provenance provider/modelKey match the
record's (729-736).

## Probe B - tamper the score

Alter `score.terminal.total` and `score.profitCents` consistently (so
`profitCents === terminal - opening` still holds), leaving provenance
untouched:

- `verifySealedRunResultRecord` validates the schema and recomputes the
  fingerprint over provenance only - it never hashes `score`.
- `validateRunResultRecord` (called at 714-728) checks NAV reconciliation and
  integer profit, so the edit must stay internally consistent, but it does not
  compare the score with the archive or the provenance.
- Result: **not detected** by this function.

The archive path is the compensating control: `evaluateArchives` (V3) requires
`reportMatchesSavedScore` plus an independently verified archive root, and
`compareRunResultRecords` can diff a submission against an official archive
(`lat.md/provenance-integrity.md#Cross-linking`). But neither runs inside
`verifySealedRunResultRecord`.

## Verdict

The seal detects provenance tampering, not score tampering. The brief's framing
("the real audit is whether sealed provenance ... detect[s] a tampered record")
is only half true.
