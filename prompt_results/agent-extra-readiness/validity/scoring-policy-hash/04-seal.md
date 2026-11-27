# Stage 4 — Seal

Trace `[[src/farmbench/runner/results.ts#resultProvenanceFingerprint]]` and confirm the sealed result carries scoring identity.

## Live caller chain (provenance → seal → fingerprint)

1. `src/farmbench/season/attempt.ts#buildAttemptProvenance:266-328` calls
   `buildResultProvenance({..., scoringHash: SCORING_POLICY_HASH, ...})` (line 291).
2. `src/farmbench/runner/results.ts#buildResultProvenance:527-561` validates and
   canonicalizes the input into `ResultProvenance`; `ResultProvenanceSchema:156-213`
   declares `scoringHash` as a required string.
3. `src/farmbench/runner/results.ts#createSealedRunResultRecord:719-762` builds a
   schemaVersion 2 record and sets `provenanceFingerprint =
   resultProvenanceFingerprint(validatedProvenance)` (line 753).
4. `src/farmbench/runner/results.ts#resultProvenanceFingerprint:564-568` returns
   `canonicalHash(validateResultProvenance(provenance))`, so the fingerprint covers
   every provenance field including `scoringHash`.
5. `src/farmbench/persistence/run-manager.ts:259-278` is the production sealer:
   `createRunResultRecord(...)` → `createSealedRunResultRecord(record, flags.provenance)`
   → `asRunResultRecordView(...)` → `writeRunResultRecord(...)`.

`createSealedRunResultRecord` production callers: `persistence/run-manager.ts:276`
and the public barrel `public/ops-runner.ts:155`.

## Observable `--seed 1` evidence

`bun src/farmbench/cli.ts season --season audit-season --provider mock --model mock-model --seed 1 --days 365` produced:

```
"effectiveSeedCommitment": "8d322df03402cac1bd60f79c6c5c75899d5859f136f6b8ea40cbe00d996ffdd0"
"runId": "audit-season:mock-model:1:1"
```

The persisted sealed record at `results/~mock/~mock-model/~audit-season%3Amock-model%3A1%3A1.json`:

```
schemaVersion         = 2
scoringHash           = 0931dc2ff00b29416a7070cbbfe73bc76e93b3726cd72e9886f23456d00f146d
provenanceFingerprint = eac992611b38ccc07357e151228250da1d7815675067ab4561e401108edbe281
provider              = mock
modelKey              = mock-model
horizonDays           = 365
outcome               = interrupted
```

`scoringHash` equals the authoritative `SCORING_POLICY_HASH` printed by the harness. The season attempt failed with `failureClass: round_budget` (mock adapter returns malformed responses), which is unrelated to sealing and does not affect the provenance evidence.

`verify-run` on that run returned `{"ok":true,"archiveVerified":true}`, but the CLI only checks state manifest/archive — see finding F5.

## Verdict

The seal is real, persists to disk, and carries scoring identity. What it does **not** do is anchor that identity to the source-of-truth constant at verification time ([05-tamper-probe.md](05-tamper-probe.md)).
