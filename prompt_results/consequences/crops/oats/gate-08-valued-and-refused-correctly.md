# Gate 8 — Valued and refused correctly (`oats`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `sell_grain`, feed/spot/contract, donation; straw |
| Registration / availability | Market tools; straw as `straw-bedding` inventory |
| Handler | `sellSpotLot` via `spotQuoteForLot` |
| Engine mutation | Inventory removal; cash/receivable |
| Scheduler/Night caller | Night limit fills |
| Persisted state / invariants | Lot grade/moisture consumed; 32 lb/bu basis |
| Observation / alert | Pre-sale risk readout |
| Recovery action | Dry/isolate/dispose |
| Buyer / disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:474`) → ticket (`elevator.ts:916`) |
| Ledger / NAV settlement | `postLedgerEntry` |
| Source symbol | `seed-populations.ts#SEED_BUSHEL_CROP`; `core/units.ts#BUSHEL_WEIGHT_POUNDS`; `grain-handling.json:71-92` |
| Evidence class | source-verified |

## Assessment

Oats' own 32 lb/bu basis is used in seed conversion and grain handling, and it is not replaced by a 56/60 lb/bu default at the call sites I read. Oats is contract-discounted with a 0.8× spot/feed fallback (`timing-curves.ts:1041-1111`). Every outlet was not individually traced.
