# Stage 2 - Storage

`FORAGE_STORAGE`: are stored hay lots real state that a sale can debit?

## Gate verdict

**Fully functional** for state and sale; capacity figures are explicitly provisional.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Storage kinds | barn, field, bag, bunker with monthly loss and cost | `src/farmbench/engine/forage-constants.ts:7-12` | source-verified |
| Capacity | 60k/25k/35k/80k kg | `src/farmbench/engine/forage-constants.ts:22-29` | source-verified |
| Spoilage use | `FORAGE_STORAGE[lot.storageId]` in Night spoilage | `src/farmbench/engine/forage.ts:704` | source-verified |
| Capacity use | bale intake gate | `src/farmbench/engine/forage.ts:997`, `:1017` | source-verified |
| Sale debit | `sellSpotLot` reduces the inventory lot | `src/farmbench/tools/registry/markets.ts:800-810` | source-verified |
| Invariant | storage id must be a known kind | `src/farmbench/engine/state/invariants-extra.ts:1456` | source-verified |

## What works

- Stored hay is a normal inventory lot plus a forage provenance record; a sale debits it.
- Invalid storage ids are rejected by the invariant.

## What is broken

- Capacities are documented as uncalibrated `estimate`/`low` placeholders
  (`forage-constants.ts:14-21`).

## Fix

Calibrate capacities (M2-14 as the comment says) and surface occupancy in observation.
