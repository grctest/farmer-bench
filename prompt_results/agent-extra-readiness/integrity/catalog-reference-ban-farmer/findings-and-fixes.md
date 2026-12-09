# Findings and fixes - catalog reference ban

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1 (enhancement pass: Critical 0, High 0, Medium 2, Low 1 after the FB09-H1 re-grade).

## FB09-H1 (High -> Medium) - Catalog-reference guard is missing from the persistence commit boundary

- Severity: Medium (was High)
- Re-grade reason: the missing guard is real and the design doc's "enforced at the commit boundary" claim is still not true of the commit function, but at rest the persisted state is canonical JSON - a catalog alias is serialized as a plain copy, and `restoreRun` re-checks the decoded state (`facade.ts:269,279`). The gap is a defense-in-depth and documentation defect, not a demonstrated live corruption path, so High overstates it.
- Evidence class: source-verified
- Re-verified: `assertNoCatalogReferences` call sites remain `facade.ts:219,269,279,307,349` and `dispatcher.ts:385`; neither `writeSnapshotImpl` (`snapshot-storage.ts:62-107`) nor `RunStore.writeSnapshot`/`commitPhase` (`run-store.ts:491-520`) calls it; `commitPhaseImpl` funnels into `writeSnapshotImpl` (`run-store.ts:1201-1203`) - source-verified in the enhancement pass.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62-107); `src/farmbench/persistence/run-store.ts#RunStore.writeSnapshot` / `commitPhase` (lines 491-519)
- Why: `assertNoCatalogReferences` runs only at the facade transitions (`engine/facade.ts:219,269,279,307,349`) and session boot (`runner/dispatcher.ts:385`). The durable write path serializes whatever `FarmState` it is given and stores it with no catalog in scope and no reference check. The design doc `lat.md/state-seams.md#Catalog references` states the rule is "enforced at the commit boundary", which is not true of the actual commit function. Any state that acquires a catalog alias outside the facade (a tool handler that mutates in place, a future direct store caller, a test harness) is persisted silently.
- Exact fix: give `writeSnapshotImpl` (and `commitPhaseImpl`) an optional `catalog` argument and call `assertNoCatalogReferences(state, catalog)` before `canonicalStringify`; thread `run.catalog` from the season/session commit path. Alternatively assert in `dispatcher` immediately before every `commitPhase`/`writeSnapshot` call and add a regression test that a state aliasing a catalog row is rejected at commit.
- Positive regression scenario: commit a state whose `events` entry is the same object instance as a catalog event definition; expect a `TypeError` before the row is inserted.
- Negative regression scenario: commit a normal phase state from the standard opening; expect the row to be written and readable, with no false rejection.
- Improved fix (enhancement pass): cover `writeOpeningImpl` (`run-store.ts:904-915`) as well - it is the same commit boundary - and either thread `run.catalog` from the session/season path or assert once in the `RunStore` factory before any write. **Cross-report collision**: `writeSnapshotImpl` is the same function FB10-H1 changes (stored hash domain), so land both edits together; a catalog guard that throws must run before the hash is computed so a rejected state never produces a row.

## FB09-M1 - Fingerprint detection defeats detach and leaks catalog rows across runs

- Severity: Medium
- Evidence class: source-verified
- Re-verified: `catalog-reference.ts:36` (module-global `Set`), `:50-54` (identity then fingerprint), `:57-68` (only `add`, never `clear`/`delete`), `:101-157` (`detach` clones the match without marking it), and `facade.ts:349` (post-detach assert) - source-verified in the enhancement pass. Additional precision: `rowFingerprint` (`:38-48`) stringifies scalars, so `1` and `"1"`, or `null` and `"null"`, collide, and every nested object/array collapses to `@`; false positives are therefore broader than "same key names and scalar values".
- File/symbol: `src/farmbench/engine/state/catalog-reference.ts#isCatalogObject` (lines 50-54), `#CATALOG_ROW_FINGERPRINTS` (line 36), `#detachCatalogReferences` (lines 101-157)
- Why: `isCatalogObject` returns true when an object's `rowFingerprint` matches any catalog row, even if it is a fresh detached clone. `CATALOG_ROW_FINGERPRINTS` is a module-global `Set` that is only ever added to (`catalogObjectSet`, lines 62-65) and never cleared, so rows from a previously loaded catalog (a different seed, a test fixture, a reloaded catalog) contaminate later runs in the same process. `detachCatalogReferences` clones a matching object, but the clone has the same key/value fingerprint, so the subsequent `assertNoCatalogReferences(advanced, run.catalog)` at `facade.ts:349` can still throw - detaching cannot fix a fingerprint match. Conversely, a legitimate state record that happens to share key names and scalar values with a catalog row is wrongly rejected.
- Exact fix: store fingerprints per catalog in a `WeakMap<object, Set<string>>` keyed by the bundle instead of one global set; and have `detachCatalogReferences` mark clones (e.g. a non-enumerable symbol or a `WeakSet<object>` of detached objects) so `assertNoCatalogReferences` can distinguish a clone from a live alias. Keep identity (`shared.has(value)`) as the primary signal.
- Positive regression scenario: load catalog A, run, edit catalog A's register, reload as catalog B, then assert a state row copied from A is not flagged solely because A's fingerprint is remembered.
- Negative regression scenario: a state field that is the exact catalog row object is still rejected after the change.

## FB09-L1 - Design doc overstates where the guard runs ("at dispatch")

- Severity: Low
- Evidence class: source-verified
- Re-verified: the "at dispatch" sentence is at `lat.md/state-seams.md:43` (the original cited line 41; "enforced at the commit boundary" is at line 39), while the dispatcher invokes the guard once at `createSession` (`src/farmbench/runner/dispatcher.ts:385`) - source-verified in the enhancement pass.
- File/symbol: `lat.md/state-seams.md#Catalog references` (line 43) vs `src/farmbench/runner/dispatcher.ts` (single call at line 385)
- Why: The doc says the guard runs "on every facade state transition and at dispatch". The dispatcher invokes it once at `createSession`, not on each tool dispatch. This is a documentation/reality mismatch that can mislead a maintainer into trusting per-tool enforcement.
- Exact fix: either correct the doc to "at session boot and on facade transitions", or add the guard to the tool dispatch path if per-dispatch enforcement is intended.
- Positive regression scenario: dispatching a tool that injects a catalog alias is rejected mid-session.
- Negative regression scenario: every normal tool dispatch in a standard season still succeeds.

## New findings (enhancement pass)

None. The guard's call sites, the fingerprint mechanism and the persistence boundary were re-read; no additional defect met the source-verified evidence standard.

## Enhancement pass summary

| Finding | Original | Disposition | Notes |
| --- | --- | --- | --- |
| FB09-H1 missing commit-boundary guard | High | Corrected (severity) | Real doc-vs-code gap, but persisted state is JSON-detached and restore re-checks - re-graded to Medium. Fix improved: cover `writeOpeningImpl`, coordinate with FB10-H1. |
| FB09-M1 fingerprint detection | Medium | Confirmed | Same global set and detach limitation; fingerprint type collisions noted. |
| FB09-L1 design-doc line reference | Low | Corrected (line) | "At dispatch" is line 43, not 41. |

Counts: confirmed 1, corrected 2, invalidated 0, new 0. Overall verdict unchanged (**Partially functional**, driven by the fingerprint false positives/contamination and the unguarded commit boundary).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB09-H1 catalog-reference guard missing at the persistence commit boundary | Medium | OPEN | `persistence/snapshot-storage.ts:62-107` and `persistence/run-store.ts:491-520,1179-1211` still do not call `assertNoCatalogReferences`; live calls remain facade-only (`engine/facade.ts:219,269,279,307,349`) plus `runner/dispatcher.ts:395`. No register fix. |
| FB09-M1 fingerprint detection defeats detach and leaks catalog rows across runs | Medium | OPEN | `engine/state/catalog-reference.ts:36` keeps the module-global set, `:50-54` still fingerprint-matches, `:62-65` only adds, `:101-157` clones without marking. No register fix. |
| FB09-L1 design doc says the guard runs "at dispatch" | Low | OPEN | `lat.md/state-seams.md:43` still says "at dispatch" while the sole dispatcher call is `runner/dispatcher.ts:395` at `createSession`. |
<!-- closure-pass:end -->
