# 05 — Tamper probe: does verification reject a modified sealed record?

## Contract

`src/farmbench/runner/results.ts#verifySealedRunResultRecord` recomputes the sealed payload fingerprint, validates the schema, then re-validates the v1 view (including provider/model ownership). [[lat.md/provenance-integrity.md#Manifest and result sealing]] says a tampered record must fail closed.

## Runtime evidence (`probe-03-seal-and-tamper.seed1.ts`, seed 1)

Starting from a schema-valid sealed record (after stripping the unschema'd buckets described in 04-seal.md), `verifySealedRunResultRecord(valid)` passes. Each deliberate mutation throws:

| Tampered field | Observed result |
|---|---|
| `score.profitCents += 1` | `threw: Invalid sealed run result: provenance fingerprint does not match` |
| `score.terminal.total += 1` | `threw: Invalid sealed run result: provenance fingerprint does not match` |
| `provenance.scoringHash = v5 hash` | `threw: Invalid sealed run result: provenance fingerprint does not match` |
| `provenance.provider = 'impostor'` | `threw: Invalid sealed run result: provenance fingerprint does not match` |
| `runId = 'another-run'` | `threw: Invalid sealed run result: provenance fingerprint does not match` |
| `sealVersion = 1` | `threw: Invalid sealed run result: /sealVersion must be equal to constant` |
| `provenanceFingerprint = 'deadbeef'` | `threw: Invalid sealed run result: provenance fingerprint does not match` |

`validateRunResultRecord` on the tampered record also throws (same message), so the load path (`readRunResultFile`, `loadRunResultRecords`) blocks a tampered card before it can enter a leaderboard.

## What works

- Tamper detection on the sealed record is real and covers score, provenance (including scoring identity), run identity, seal version and fingerprint.
- The seal binds more than provenance (v2 payload fingerprint), so a provenance-only `resultProvenanceFingerprint` replay is not accepted.

## What is missing

- The production path cannot produce the valid record in the first place because `createRunResultRecord` rejects `scoreFarmRun`'s two extra NAV buckets (see 04-seal.md). This makes the working tamper check unreachable end-to-end.
- A record tampered inside a run archive is caught by the V3 archive root (`verifyRunArchiveManifest`), but no gate currently recomputes `provenance.scoringHash` of an individual loaded card against the live `SCORING_POLICY_HASH`; that comparison lives only in V1 fairness evidence, `verifyPortableSeal`, and leaderboard identity separation.

## Fixes

- Fix the schema (04-seal.md) so real records can be sealed.
- Optionally assert `verifySealedRunResultRecord(...).provenance.scoringHash === SCORING_POLICY_HASH` in the publication reader path, so a card sealed by an old policy cannot enter a v4 board even if internally consistent.

