# Stage 6 — Serialization

**Design claim.** `lat.md/state-model.md#Canonical envelopes`: state serializes through typed canonical envelopes; a serialized/reloaded snapshot contains ids, not embedded catalog objects.

**Source-verified chain.** `engine/facade.ts#restoreRun` (`:227-255`) does:
1. `options.catalogHash !== catalog.hash` → throw (`:229-233`);
2. `assertNoCatalogReferences(options.state, catalog)` **before** cloning (`:236`) — "structuredClone would detach shared catalog objects and hide an embedded-reference bug" (comment `:234-235`);
3. `structuredClone(options.state)` (`:237`) and legacy soil migration (`:238-244`);
4. `assertStateInvariants(state)` and `assertNoCatalogReferences(state, catalog)` (`:245-246`).

Persistence serialization is canonical: `writeSnapshotImpl` uses `canonicalStringify(state)` once for JSON and SHA-256 (`snapshot-storage.ts:72-73`), and `parseSnapshotRow` re-parses and re-hashes (`:328-350`). Because `canonicalStringify` rejects circular refs, non-plain objects and accessor properties (`core/canonical.ts#encode:63-163`), a live catalog object graph could not be silently embedded in a persisted snapshot without either being cloned into plain data (then it is an id/value copy, not a live reference) or causing a hash/shape failure.

**What works.** Serialization/reload is id-only by construction and verified by guards both before and after cloning.

**What is broken/missing.** `canonicalStringify` cannot distinguish a copied object that happens to equal a catalog row from a legitimate state record; identity is the only enforcement, so a cross-bundle object would serialize happily. No runtime round-trip probe was run.

**Fix.** Persist the bundle hash alongside each snapshot row and re-check it on read (currently the hash is checked in `restoreRun`/manifest, not in `parseSnapshotRow`).

**Evidence class:** source-verified. No runtime probe run.
