# Findings and fixes - catalog reference ban

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1.

## FB09-H1 - Catalog-reference guard is missing from the persistence commit boundary

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62-107); `src/farmbench/persistence/run-store.ts#RunStore.writeSnapshot` / `commitPhase` (lines 491-519)
- Why: `assertNoCatalogReferences` runs only at the facade transitions (`engine/facade.ts:219,269,279,307,349`) and session boot (`runner/dispatcher.ts:385`). The durable write path serializes whatever `FarmState` it is given and stores it with no catalog in scope and no reference check. The design doc `lat.md/state-seams.md#Catalog references` states the rule is "enforced at the commit boundary", which is not true of the actual commit function. Any state that acquires a catalog alias outside the facade (a tool handler that mutates in place, a future direct store caller, a test harness) is persisted silently.
- Exact fix: give `writeSnapshotImpl` (and `commitPhaseImpl`) an optional `catalog` argument and call `assertNoCatalogReferences(state, catalog)` before `canonicalStringify`; thread `run.catalog` from the season/session commit path. Alternatively assert in `dispatcher` immediately before every `commitPhase`/`writeSnapshot` call and add a regression test that a state aliasing a catalog row is rejected at commit.
- Positive regression scenario: commit a state whose `events` entry is the same object instance as a catalog event definition; expect a `TypeError` before the row is inserted.
- Negative regression scenario: commit a normal phase state from the standard opening; expect the row to be written and readable, with no false rejection.

## FB09-M1 - Fingerprint detection defeats detach and leaks catalog rows across runs

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/state/catalog-reference.ts#isCatalogObject` (lines 50-54), `#CATALOG_ROW_FINGERPRINTS` (line 36), `#detachCatalogReferences` (lines 101-157)
- Why: `isCatalogObject` returns true when an object's `rowFingerprint` matches any catalog row, even if it is a fresh detached clone. `CATALOG_ROW_FINGERPRINTS` is a module-global `Set` that is only ever added to (`catalogObjectSet`, lines 62-65) and never cleared, so rows from a previously loaded catalog (a different seed, a test fixture, a reloaded catalog) contaminate later runs in the same process. `detachCatalogReferences` clones a matching object, but the clone has the same key/value fingerprint, so the subsequent `assertNoCatalogReferences(advanced, run.catalog)` at `facade.ts:349` can still throw - detaching cannot fix a fingerprint match. Conversely, a legitimate state record that happens to share key names and scalar values with a catalog row is wrongly rejected.
- Exact fix: store fingerprints per catalog in a `WeakMap<object, Set<string>>` keyed by the bundle instead of one global set; and have `detachCatalogReferences` mark clones (e.g. a non-enumerable symbol or a `WeakSet<object>` of detached objects) so `assertNoCatalogReferences` can distinguish a clone from a live alias. Keep identity (`shared.has(value)`) as the primary signal.
- Positive regression scenario: load catalog A, run, edit catalog A's register, reload as catalog B, then assert a state row copied from A is not flagged solely because A's fingerprint is remembered.
- Negative regression scenario: a state field that is the exact catalog row object is still rejected after the change.

## FB09-L1 - Design doc overstates where the guard runs ("at dispatch")

- Severity: Low
- Evidence class: source-verified
- File/symbol: `lat.md/state-seams.md#Catalog references` (line 41) vs `src/farmbench/runner/dispatcher.ts` (single call at line 385)
- Why: The doc says the guard runs "on every facade state transition and at dispatch". The dispatcher invokes it once at `createSession`, not on each tool dispatch. This is a documentation/reality mismatch that can mislead a maintainer into trusting per-tool enforcement.
- Exact fix: either correct the doc to "at session boot and on facade transitions", or add the guard to the tool dispatch path if per-dispatch enforcement is intended.
- Positive regression scenario: dispatching a tool that injects a catalog alias is rejected mid-session.
- Negative regression scenario: every normal tool dispatch in a standard season still succeeds.
