# Stage 6 - Ledger bounds

Persona keeps a durable genetics record on a large herd. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `get_genetics cursor=... limit=...` | `registry-livestock-depth.ts:966-987` | page 1..200, `ledgerCursor` when more |
| Ledger cap | `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP` = 400 (`81`) | - |
| Append/prune | `#appendGeneticsRecord` (`974-993`) | drops dead/sold/culled first, else shifts oldest |
| Sequence | `#nextGeneticsRecordSequence` (`996-1010`) | suffix stays unique after pruning |
| Individual table | `#ensureIndividuals` (`238-...`) | bounded sample with sentinel |
| EPD expression | `#expressEpd` (`1019-...`) | seeded mid-parent + noise |
| Per-herd status | `#geneticsStatusForHerd` (`1043-1061`) | filter + depth cap |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | id uniqueness |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | `cursor`/`limit` survive read-schema narrowing | pass | `READ_ARG_ALLOWLIST` (`registry.ts:285-304`) | source-verified |
| Executed | paging is clamped 1..200 and reports the next cursor | pass | `registry-livestock-depth.ts:966-987` | source-verified |
| Authority | stable animal/parent IDs; ids unique | pass at the invariant hub, but `appendGeneticsRecord` itself does not check duplicates | `appendGeneticsRecord` (`974-993`), `nextGeneticsRecordSequence` (`996-1010`) | source-verified |
| Effective | offspring records created at birth with sire/dam ids and expressed EPD | pass | `calveAnimals` (`1250-1402`), `writeHerdCalvingGenetics` (`1404-1451`) | source-verified |
| Effective | archival order keeps live records | **partial/fail** - when every record is active, the oldest active record is shifted out at the cap; pedigree depth and calving EPD lookups silently lose ancestors (F-BG-08) | `appendGeneticsRecord` (`982-991`), `pedigreeAncestors` (`livestock-genetics.ts:435-465`) | source-verified |
| Effective | continued recording on large herds | pass - append continues after pruning, cap bounded at 400 | - | source-verified |
| Observable | ledger page + total + cursor disclosed | pass | `985-987` | source-verified |
| Durable | records survive a tick (pure state), pruning is deterministic | pass | - | source-verified |

## Trace

1. **Write.** Every append goes through `appendGeneticsRecord`: push the normalized record, then while over 400 remove the first dead/sold/culled record, or the oldest record when none is removable.
2. **Read.** `get_genetics` filters by herd, then slices by `cursor`/`limit` and publishes `ledgerCursor` when more remain. The cap bounds the page and the total.
3. **Pedigree.** `pedigreeAncestors` resolves parents by looking each id up in the current ledger; a pruned ancestor simply vanishes from the walk, so `pedigreeInbreedingPct` returns a lower coefficient without any warning.
4. **Calving.** `resolveCalvingGenetics` looks up sire and dam records by id; a pruned sire yields `sireEpd 0` and no recorded inbreeding.
5. **Individuals.** `ensureIndividuals` materializes up to the full table cap (or a sentinel sample for very large herds) with deterministic jitter; the sentinel flags that herd head exceeds the table.
6. **Invariants.** The hub rejects duplicate genetics ids and malformed records; it does not require the ledger to retain any ancestor.

## Notes

- The pruning rule prefers dead records, which is good archival order; the failure mode is a large all-active herd (e.g. many purchased replacements) where active pedigree is evicted.
- `MAX_BIN_ENTRIES`/`MOVEMENT_RECORD_CAP` guard adjacent record families separately.
