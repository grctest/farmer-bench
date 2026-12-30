# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show state unaffected by catalog edits, or can a held reference silently mutate stored runs?

**Evidence class:** `runtime-probed` (`seed 1`) + `committed-reference` + `source-verified`.

## What the record carries

| Artifact | Catalog binding | Where |
|---|---|---|
| Run record / meta | `catalogHash: string` | `src/farmbench/persistence/run-manifest.ts:31`, `run-store.ts:395` |
| Attempt provenance | `runCatalogHash` | `src/farmbench/season/attempt.ts:730` (`buildAttemptProvenance`) |
| Session run (`FarmRun`) | `catalogHash` + `catalog` | `src/farmbench/engine/facade.ts` (`createRun`, `restoreRun`) |
| Snapshot rows | state only; digest recomputed on read | `src/farmbench/persistence/snapshot-storage.ts` |
| Committed year artifact | **none** | `docs/reference/scripted-year-baseline.json` (F-1) |

## Does a catalog edit change a settled run?

Probed, seed 1 (see `05-mutation-probe.md`):

- the stored state hash and state JSON are unchanged by a catalog edit;
- the edited bundle hashes differently (`052868c4…` → `dd428f57…`);
- `restoreRun` and `createSession` both refuse to reopen the stored state against
  the edited bundle (`TypeError: … catalog hash … does not match …`).

So a held reference cannot silently mutate a stored run — there is no held
reference (0 shared objects), and the hash pin blocks reinterpretation of ids.

## Year-scale settlement statement

The committed seed-1 year artifact (`docs/reference/scripted-year-baseline.json`)
reports a completed 365-day run (`finalHash 362bcd64…`, NAV
35,110,638 → 12,064,668 cents) produced by the same scripted driver that runs
through the dispatcher. Combined with the source-verified `catalogHash` on every
run record and the runtime-probed refusal above, a catalog edit cannot alter a
settled run's score: the score is computed from state whose bytes never referenced
the catalog, and the reopen seam refuses a different bundle.

## What works

- Evidence chain: run meta → attempt provenance → manifest → score all carry the
  catalog hash; state carries ids only; the reopen seam fails closed.

## What is missing / notes

1. **F-1 (medium):** the published seed-1 year artifact carries no `catalogHash`
   — provenance is only implicit through `scripts/check-reference-year.ts`
   recomputing the attempts. See `findings-and-fixes.md`.
2. **F-2 (low):** `restoreRun` (`src/farmbench/engine/facade.ts:263`) is exported
   in `src/farmbench/public/engine.ts:831` but has no production caller in
   `src/` (tests only). The real reopen path is `createSession`
   (`src/farmbench/runner/dispatcher.ts:406` → `assertCatalogHashMatches`).
   Docs describing "the restore path" should name `createSession` as the live
   guard, or a caller should use `restoreRun`.
3. **F-3 (low):** `writeSnapshotImpl` is not itself guarded (see `06`).
4. **F-4 (low):** `src/farmbench/engine/state/invariants.ts:6` imports
   `catalog/data/grain-handling.json` directly (used at `invariants.ts:957` for
   the wet-holding-clock check) instead of the run's `catalog.grainHandling`;
   validation thereby reads the shipped file rather than the pinned bundle. No
   state reference is stored, so this is not a reference leak — but it is a
   catalog-identity seam that is not hash-bound.

## Status

- Runtime probe: performed (seed 1)
- Committed year artifact: cited
- Outcome: **no silent mutation; settlement is bound to the catalog hash on the
  run record, not on the published year artifact**
