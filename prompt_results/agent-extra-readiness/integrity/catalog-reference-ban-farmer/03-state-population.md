# Stage 3 — State population

Question: do tools that copy catalog data into state store only ids, never object references?

## What works

- Most handlers copy scalar fields into state (ids, cents, percentages), which is why default runs pass the guard.
- `src/farmbench/engine/state/catalog-reference.ts#collectObjectReferences` walks arrays, Maps, Sets and plain values deduplicating by identity, and `#sharedCatalogReferences` intersects that set with the catalog graph (`assertNoCatalogReferences` throws with the count) (source-verified, lines 1–160).
- Productive systems that build records from catalog leaves (notably events) are detached at the commit boundary by `#detachCatalogReferences`, which structured-clones the shared object and registers the clone in a `WeakSet` so it is not flagged again.

## What is broken or missing

- `isCatalogObject` also matches by scalar fingerprint and content hash, not only identity (lines 99–108). A freshly built state record that is value-equal to a catalog row is therefore flagged even though it holds no reference; the dispatcher commit asserts without detaching, so the tool call is rejected (F1).

## Evidence

- Source-verified: `catalog-reference.ts` lines 1–200.
