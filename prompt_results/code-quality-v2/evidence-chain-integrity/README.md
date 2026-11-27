# Evidence-chain integrity — audit index

Analysis-only audit of the recomputable provenance chain from season-seed commitment through attempt hashes and archive seals to sealed result records. No code was changed.

## Evidence basis

- **Source-verified**: `engine/season-seed.ts`, `season/attempt.ts`, `season/manifests.ts`, `season/orchestration.ts`, `persistence/archive.ts`, `runner/results.ts`, `validity/gates.ts`, `validity/production-verifiers.ts`, `validity/evidence.ts`, plus cited `lat.md` sections.
- **Runtime-probed**: fixed-seed `bun -e` probes of `attemptContentHash` field sensitivity and `evaluateValidityGates` fail-closed behavior; `bun run reference:check`, `bun run check` (partial), `node_modules/.bin/lat check`.

## Documents

| File | Step |
|---|---|
| [step-1-chain-inventory.md](step-1-chain-inventory.md) | Chain inventory |
| [step-2-excluded-fields.md](step-2-excluded-fields.md) | Excluded fields |
| [step-3-verifier-recomputation.md](step-3-verifier-recomputation.md) | Verifier recomputation |
| [step-4-attempt-ordering.md](step-4-attempt-ordering.md) | Attempt ordering |
| [step-5-validation.md](step-5-validation.md) | Validation |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Verifiers fail closed correctly; the attempt hash binds operator-local and diagnostic fields.** Seed commitments, archive roots, and sealed provenance are genuinely recomputed, and a missing verifier fails the V3 gate (runtime-probed). But `SCORED_ATTEMPT_FIELDS` includes `archivePath` (an absolute `dataDir`-derived path), `archiveDigest`, `harnessError(s)`, `warnings`, and `operatorTelemetry`, so `attemptContentHash`/`archiveSeal` are not portable across machines and can change with diagnostic text. `lat.md/code-quality-improvements.md#Determinism and canonical shape`'s "wall clock is excluded" claim is only partly true.
