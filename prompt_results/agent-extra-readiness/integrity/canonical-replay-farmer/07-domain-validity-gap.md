# Stage 7 — Domain-validity gap

Does a state that is hash-valid but domain-invalid still pass verification?

## Intent

`lat.md/cli-and-operations.md#Verification depth` explicitly claims: "verify-run checks domain invariants in addition to hashes and manifests … a hash-valid but domain-invalid state fails verification rather than being reported as intact." `lat.md/invariants.md#Invariant hub` says `assertStateInvariants` is "the only entry point callers use". The audit prompt flags this as the suspected dead/advisory seam.

## What works

- The CLI wrapper honours the doc: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:27-36` calls `assertStateInvariants(run.state)` and exits 1 with `Run state invariants failed: …` on failure, before checking manifest/archive.
- The invariant hub itself is real: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` enforces `schemaVersion === 1`, ledger-cash equals `finance.cashCents`, id uniqueness, safe-integer sweeps, and per-domain checks delegated in fixed order (`lat.md/invariants.md#Invariant hub`).

## What is broken or missing

- **The named helper does not carry the guarantee.** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:76-105` imports `canonicalHash` but not `assertStateInvariants`. It is a public export (`src/farmbench/public/persistence.ts:37`, `api-manifest.json:967`), so any consumer of the documented helper gets hash-only verification. **Probe A (seed 1):** the opening state was corrupted to `finance.cashCents = -1`, sealed with `writeRunManifest`, and verified:
  - `assertStateInvariants(invalid)` → threw `ledger cash must equal the finance cash balance`
  - `verifyRunManifest(dir, 'probe-run', invalid, catalogHash)` → **`true`**
- This is a genuine hash-valid/domain-invalid acceptance path at the helper level. The doc statement is scoped to `verify-run` in prose but names `verifyRunManifest` as the verifier, so the guarantee is only true by accident of the CLI wrapper's extra call. Any other caller (e.g. validity archive evidence, a future operator path) can accept corrupted state whose bytes still match the seal — sealing an invalid state is possible because `writeRunManifest` also skips invariants.
- Related dead guard: `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` (documented in `lat.md/state-seams.md#Catalog references` as the reachability guard rejecting state that points into catalog data) has **no production caller** — only `tests/property/engine/state-canonical.test.ts:134-165`. A state embedding catalog objects would serialize extra canonical bytes without being rejected, which is another way "hash-valid" state can be domain-invalid.

## Fix

1. Add `assertStateInvariants` to `src/farmbench/persistence/run-manifest.ts`: call it in `writeRunManifest` before sealing and in `verifyRunManifest` before comparing hashes (catch → return `false`). Add a regression test reproducing probe A for both helpers.
2. Call `assertNoCatalogReferences(state, catalog)` from the invariant hub or the `endPhase`/`createRun` boundary so the documented catalog-isolation guard is live in production; otherwise remove the doc claim.
3. Reword `lat.md/cli-and-operations.md#Verification depth` to name both layers, or unify them behind one `verifyRunSeal(dir, runId, state, catalogHash)` exported helper used by the CLI and public surface.

See findings F3, F9 in [findings-and-fixes.md](findings-and-fixes.md).
