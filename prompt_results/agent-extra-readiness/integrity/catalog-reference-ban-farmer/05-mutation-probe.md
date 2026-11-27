# Stage 5 — Mutation probe

**Design claim.** Altering a catalog register between sessions must not change a stored run's behavior because state holds copied ids.

**Source-verified probe paths.**
- *Catalog edit by reload:* `loadCatalogBundle` rebuilds a new `CatalogBundle` with a new `hash` when JSON changes; `restoreRun` rejects a bundle whose hash differs from the run record (`facade.ts:229-233`). The manifest check `verifyRunManifest` also compares `catalogHash` (`run-manifest.ts:61,102-104`). So a catalog edit cannot be silently substituted into an existing run without failing closed.
- *Held object mutation:* a catalog object shared by identity with state is rejected at create/restore/tick/session (`facade.ts:186,236,246,274,322`; `dispatcher.ts:373`) and detached at tick (`facade.ts:316`). A catalog edit that mutates an object in place would therefore either be rejected before commit or the state would hold a clone immune to the edit.
- *State fields:* state stores ids (e.g. `productId`, `cropId`, `equipmentId` across seam modules documented in `lat.md/state-seams.md`); no live catalogue object field was found in the cited paths.

**What works.** Both plausible edit mechanisms are covered: hash mismatch fails reload; object sharing fails the guard/detach.

**What is broken/missing.** The identity-only nature of `sharedCatalogReferences` means an object from a *different* bundle instance (same data content, different object identities) is not detected — if a tool handler captured one, mutating that bundle would not be caught by this guard. No runtime probe was run, so the persona's simulated catalog edit is a source-level inference, not an observed behavior.

**Fix.** Add the structural shape check from Stage 3 and a fixed-seed golden test that edits a catalog JSON between two sessions and asserts the second session's stateHash/cash/ledger are identical.

**Evidence class:** source-verified. No runtime probe run.
