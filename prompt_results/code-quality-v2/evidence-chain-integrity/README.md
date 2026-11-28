# Evidence-chain integrity — re-run audit (current source)

Re-run verdict: **PARTIAL / OPEN — 2 current findings, 1 previously reported documentation finding fixed.** The chain's independent verifiers and result-provenance recomputation still work; however the attempt hash still binds operator-local paths and diagnostic text, and the bundle seal still trusts a supplied `contentHash`.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in file such as `api-manifest.json`, `tests/golden/*.json`, or a schema baseline.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F3 (Low): docs gave an incomplete exclusion list and were silent on bound evidence fields | **RESOLVED** — `lat.md/code-quality-improvements.md:21` now enumerates the evidence-only exclusions *and* explicitly lists the still-bound `archivePath`, `archiveDigest`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry`, `seed`, noting the canonical-version bump required to exclude them | [SRC] |

## Current findings
1. **High** — `season/manifests.ts#SCORED_ATTEMPT_FIELDS:28-70` binds operator-local paths and diagnostic text into `contentHash`/`archiveSeal`. [SRC]
2. **Medium** — `season/manifests.ts#sealManifestContentHashes:117` uses `manifest.contentHash ?? attemptContentHash(manifest)` and therefore trusts a supplied hash. [SRC]

## Confirmed accurate (no fix)
Seed commitment/verification, archive-root recomputation, V1/V3 fail-closed behavior, result-provenance fingerprint recomputation and provider/model binding, and `runId`-sorted sealing. [SRC] + prior [RT]

## Document index
`step-1-chain-inventory.md`, `step-2-excluded-fields.md`, `step-3-verifier-recomputation.md`, `step-4-attempt-ordering.md`, `step-5-validation.md`, `findings-and-fixes.md`.
