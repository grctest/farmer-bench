# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional for owned machines; the lease disposal basis is a documented gap.**

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| `resaleValueAtCondition` from condition/hours | `engine/machinery.ts:266-278`, `realisticResaleValueCents` `:305-315`, `withRecomputedResale` `:286-298` | source-verified | PASS |
| Auction 3% + 15,000¢ transport | `AUCTION_COMMISSION_RATE` `:1107`, `AUCTION_TRANSPORT_CENTS` `:1109`, `auctionSettlement` `:1300-1319` | source-verified | PASS |
| 4%/yr depreciation, 0.4 floor, ±10% noise | `AUCTION_AGE_DEPRECIATION_PER_YEAR` `:1121`, `AUCTION_MIN_AGE_FACTOR` `:1123`, `AUCTION_MARKET_NOISE_PCT` `:1112`, `auctionRealisedGrossCents` `:1195-1248` | source-verified | PASS |
| 7,500¢ relist on failed sale | `AUCTION_RELIST_COST_CENTS` `:1115`; auction tool path `tools/registry/machinery-auction.ts` | source-verified | PASS |
| `scoreFarmRun` counts implement + receivable | `engine/scoring.ts:461-462,510,549,571`; receivables included in NAV buckets | source-verified | PASS |
| No double sale across tick/year | Ledger single post `applyEffects` in `sell_machine` `tools/registry/machinery.ts:517-608`; machine removed `sellMachine` `engine/equipment-acquisition.ts:47-68` | source-verified | PASS |
| Lease return removes machine | No return path; lease machine has `resaleValueCents: 0`, `fullConditionValueCents: 0` `tools/registry/machinery.ts:793-794` | source-verified | FAIL (F4) |

## Full trace

- **Public tool / action + exact schema:** `sell_machine` (`tools/registry/machinery.ts:511-608`, schema `machineId`), `auction_machine` (`tools/registry/machinery-auction.ts#auctionToolEntries`), `get_machinery_status` (resale/quote fields `:291-299`).
- **Registration / availability predicate:** `machineryToolEntries` and `auctionToolEntries` merged `tools/registry.ts:169`; phase/state filter `:498-517`.
- **Handler:** `sell_machine` `tools/registry/machinery.ts:517-608`; `auction` `tools/registry/machinery-auction.ts:180-224`.
- **Engine mutation:** machine removed via `sellMachine` `engine/equipment-acquisition.ts:47-68`; cash credited once through ledger; `withRecomputedResale` keeps basis consistent.
- **Scheduler / Night caller:** none required for disposal; `scoreFarmRun` and observation are reporting passes in `engine/tick.ts` CANONICAL_SYSTEM_ORDER.
- **Persisted state + invariants:** machine list uniqueness `engine/state/invariants.ts:795`; value bounds `:896-904`; ledger balanced `engine/ledger.ts#assertLedgerBalanced`.
- **Observation / alert:** `get_machinery_status` reports `saleQuoteCents`, `bookValueCents`, `conditionAtResaleCents`, `estimatedAgeYears` `tools/registry/machinery.ts:294-299`.
- **Ledger / NAV settlement:** `auctionSettlement` net `:1300-1319`; NAV machinery bucket `engine/scoring.ts:461-462,510`.
- **Exact source symbols:** `engine/machinery.ts#resaleValueAtCondition:266`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1300`, `#machineAgeYears:1130`; `engine/equipment-acquisition.ts#sellMachine:47`; `engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified; published reference NAVs are committed-artifact and not entity-attributed; no runtime probe.
