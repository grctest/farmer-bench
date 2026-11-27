# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed 365-day year should show state unaffected by catalog edits; the no-live-reference rule must be live, observable and enforced.

**Source-verified settlement summary.**
- `hashCatalogBundle` gives the catalog a stable identity (`catalog/loader.ts:337`), set on the bundle at `:332`.
- `assertNoCatalogReferences` is live at `facade.ts:186,236,246,274,322` and `dispatcher.ts:373` — create, restore (before and after clone), tick entry/exit, session creation.
- `detachCatalogReferences` clones shared leaves at the tick commit boundary (`facade.ts:316-321`; helper `catalog-reference.ts:76-132`).
- `restoreRun` binds the run to a catalog hash and fails on mismatch (`facade.ts:229-233`); `verifyRunManifest` re-checks `catalogHash` (`run-manifest.ts:61,102-104`).
- State shapes store ids, not catalog objects (seam modules in `lat.md/state-seams.md`; no catalog-object field found in the cited paths).

**What works (source-verified).** The suspected "held reference silently mutates stored runs" seam is not present on the traced paths. Enforcement is a thrown `TypeError`, not a notice.

**What is broken/missing for an agent.**
1. No tool surfaces `catalogHash`/`stateHash` or a reference count, so the persona cannot observe decoupling (Stages 1, 2).
2. The guard is identity-based against the loaded bundle; a second bundle instance's objects are not detected (Stages 3, 5).
3. No per-call guard in `invokeToolCore`; a mid-session reference is only caught at the next phase boundary (Stage 4).
4. **Probe blocker:** `bun` unavailable; no `--seed 1` dispatcher probe or test run was performed.

**Settlement verdict.** Rule is live and enforced in source; observability and cross-bundle-instance coverage are the remaining gaps. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
