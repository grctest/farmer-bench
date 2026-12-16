# Scoring policy hash audit

Lens: scoring identity is bound into sealed result provenance, and public
artifacts must not disclose seeds.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Scoring run | [02-scoring-run.md](02-scoring-run.md) |
| 3 Policy identity | [03-policy-identity.md](03-policy-identity.md) |
| 4 Seal | [04-seal.md](04-seal.md) |
| 5 Tamper probe | [05-tamper-probe.md](05-tamper-probe.md) |
| 6 Version binding | [06-version-binding.md](06-version-binding.md) |
| 7 Seed-disclosure probe | [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The policy hash does bind both haircut tables, the holding table, the
outcome-basis rule and quality constants, and it travels into provenance.
Two real gaps remain: the fingerprint seals provenance but not the score, so a
self-consistent score edit survives verification; and the seed-disclosure
guard only checks a fixed key list unless the caller passes the seeds.

## Sources read

`lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/scoring.md#NAV and
outcomes`, `lat.md/validity.md#Independent verifiers`; code:
`src/farmbench/engine/scoring.ts` (haircuts, version, hash),
`src/farmbench/runner/results.ts` (provenance schema, fingerprint, verification,
private-field stripping, disclosure assertion).
