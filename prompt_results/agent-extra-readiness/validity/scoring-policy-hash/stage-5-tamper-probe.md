# Stage 5 — Tamper probe

Alter a sealed-result field and verify; does `verifySealedRunResultRecord` detect the tampering?

## Probe (source arithmetic)

`verifySealedRunResultRecord` (`src/farmbench/runner/results.ts:697-738`) does:

1. schema validation of the sealed record;
2. `provenanceFingerprint === resultProvenanceFingerprint(provenance)`;
3. revalidation of the v1 view (score profit reconciliation, NAV breakdown sums, usage);
4. `provenance.provider/modelKey` match the record.

Consequences:

- Tamper `provider` (or `modelKey`) → detected (schema/provenance identity).
- Tamper a provenance field without recomputing the fingerprint → detected.
- Tamper `score` *consistently* (e.g. raise `terminal.cash`, `terminal.total` and `profitCents` by the same N) → **not detected**. The fingerprint hashes only provenance, and the v1 revalidation only checks internal consistency. `portableProvenanceHash` *would* detect it because `score` is in `PORTABLE_SCORED_FIELDS` (`results.ts:609-618`), but it is not part of this verifier.
- Tamper `rulesHash`/`scoringHash` and recompute the fingerprint → not detected against committed values; only provider/model are cross-checked.

## Gate

Partially effective. Recorded as SCORE-01.
Evidence class: source-verified.
