# Stage 6 — Ledger bounds

## Intended behavior

`lat.md/nutrient-herd-detail.md#Cohort and animal limits` says cohort/individual detail has explicit caps and paging; `lat.md/livestock-systems.md#Disease and health` names `GENETICS_LEDGER_CAP = 400` so large herds cannot grow a ledger the next tick would reject. `lat.md/finance.md#Ledger` requires balanced double-entry postings. The persona should be able to keep recording genetics on a growing herd without tripping an invariant or losing the ability to record.

## What works now

- `GENETICS_LEDGER_CAP = 400` (`src/farmbench/engine/livestock-cohorts.ts:75`) and the invariant bound `MAX_ADVANCED_SYSTEM_ENTRIES = 400` (`src/farmbench/engine/state/invariants-advanced-systems.ts:33`) agree, so a ledger at the cap is still valid.
- `appendGeneticsRecord` (`livestock-cohorts.ts:826-845`) appends then trims to 400, preferentially removing `dead`/`sold`/`culled` rows and otherwise shifting the oldest. `boundedArray` validates the bound on every tick (`invariants-advanced-systems.ts:1034-1043`).
- `getGeneticsStatus` pages the ledger with `cursor`/`limit` (max 200) and reports `ledgerTotal`/`ledgerCursor` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:603-624`), so a full ledger remains readable.
- Every money action in the tech tree posts balanced entries and derives `finance.cashCents` from the ledger: sync protocol and ET (`src/farmbench/engine/advanced-reproduction.ts:105-124`), AI service (`registry-livestock-husbandry.ts:369-406`), cull (`src/farmbench/tools/registry/animal-care.ts:143-149`).

## What is broken / missing now

1. **The one genuine cap bug is the negative birth date**, not the cap itself (BG-01). A purchased animal's genetics row with `bornYearIndex < 0` fails `assertGeneticsRecord` (`invariants-advanced-systems.ts:882,1127-1129`) on the next tick, so continued recording stops via a hard crash rather than a graceful bound. Housing caps keep single purchases well below 400 head, so the 400-row path is rarely exercised in a standard run.
2. **No offspring rows are created in standard runs** (BG-06): `calveAnimals` (`livestock-cohorts.ts:1077-1155`) is invoked only from `advanceHerdDetail`, which returns early under `detail === 'herd'` (`src/farmbench/engine/livestock-detail-tick.ts:115`). Default `standard` runs resolve `livestockDetail='herd'` (`src/farmbench/engine/run-config.ts:111-125`), so the heredity ledger never grows through breeding — it only changes on purchase/cull. The "large-herd genetics cap" is therefore largely theoretical for this persona.
3. **The trim is lossy without notification.** `appendGeneticsRecord` silently `shift()`s the oldest active record when no dead/sold/culled row exists (`livestock-cohorts.ts:834-843`); no notice or `ledgerDropped` count reaches `get_genetics` or observation, so an agent cannot know pedigree depth was truncated.
4. **Pedigree depth is a no-op.** `appendGeneticsRecord` does `void PEDIGREE_DEPTH_CAP` (`livestock-cohorts.ts:832`); ancestor chains are not actually truncated at append time, only when read via `pedigreeAncestors` (`:847-878`), which itself has no live callers (BG-04).
5. **Sync/transfer records are separately capped but not paged.** `FOUNDATION_BOUNDS.maxSyncProtocols = 8` (`src/farmbench/engine/state/foundation-seams.ts:12`) gates bookings, and transfers are bounded by the advanced-systems entry cap, but `get_advanced_reproduction_status` returns all of them without a cursor (`registry/advanced-reproduction.ts:96-103`).

## Exact fixes

- Fix BG-01 at the source: clamp/normalize derived birth dates in `buyLivestock` before `appendGeneticsRecord`, and add an invariant-friendly "purchased adult" representation that omits `bornYearIndex`/`bornDay` rather than fabricating a negative year.
- Wire `calveAnimals` into the Night path for standard herds (or document that the genetics ledger is realism-only and gate the persona on `--ruleset realism_v1 --livestock-detail individual`).
- Surface a bounded `ledgerDropped` counter and a `pedigreeTruncated` flag in `getGeneticsStatus` so the agent knows when history was discarded; actually truncate ancestor chains at append instead of `void PEDIGREE_DEPTH_CAP`.
- Add `cursor`/`limit` paging to `get_advanced_reproduction_status` consistent with `get_genetics`.

## Findings

BG-01, BG-04, BG-06.
