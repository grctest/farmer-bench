# Stage 11 — Resale, auction and NAV

**Stage verdict:** Partially functional (`LCS-006`, `LCS-007`, `LCS-009`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition | `engine/machinery.ts#resaleValueAtCondition:266-278` (uses `fullConditionValueCents` × condition/100); `#withRecomputedResale:286-298`; `#realisticResaleValueCents:305-315` adds hours/age + 0.75 haircut through `#appraisalResaleCents` (`transaction-friction.ts:127-142`) | `source-verified` | Effective | Partial — condition and hours reach the sale quote via `machineSaleQuoteCents:1151-1153`; a factory option added *after* purchase does not raise the basis (`LCS-006`) |
| Auction: 3% + 15000¢ transport, 4%/yr, 0.4 floor, ±10% noise, 7500¢ relist | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`; `#auctionRealisedGrossCents:1195-1248`; `#auctionSettlement:1300-1319` | `source-verified` | Effective / Settled | Pass — all engine-derived, stream-addressed seed/day/machine |
| Private sale, auction and relist consume the same condition truth | `tools/registry/machinery.ts#sell_machine:517-631` (`machineSaleQuoteCents`); `tools/registry/machinery-auction.ts#list_machine_auction:35-109`, `#settle_machine_auction:121-316`, `#relist_machine_auction:327-426` (all read `fullConditionValueCents`, `machine.condition`, `engineHours`) | `source-verified` | Effective | Pass — no caller price; reserve is the only caller number and only gates hammer |
| `postLedgerEntry` posts cash/inventory once; NAV includes asset or proceeds, never both | `sell_machine:559-610` (cash debit, equipment credit, gain/loss, then `sellMachine` with `cashAlreadyPosted:true`); auction `:232-294`; `sellMachine` `equipment-acquisition.ts:47-68` removes the asset; `scoring.ts#scoreFarmRun:461-462` sums surviving machines | `source-verified` | Settled / Durable | Pass — asset removed in the same state write that posts cash |
| Leased spreader cannot be auctioned | `machinery-auction.ts:44-50` checks `machine.leased === true`; lease machine record omits the flag (`machinery.ts:785-811`), only response data sets it (`:821`) | `source-verified` | Effective | **Fail — `LCS-009`** (no cash mint because the leased basis is 0) |
| NAV reads the canonical sale basis | `scoring.ts:461-462` sums stored `machine.resaleValueCents`; cold-exposure writes an unhaircut value (`machinery-system.ts:1108-1113`), while `machineSaleQuoteCents` applies the haircut | `source-verified` | Settled | **Fail — `LCS-007`** (holding NAV can exceed realisable cash by ≈1/0.75 plus hours) |

## Full end-to-end trace

- **Public tool / action + exact schema:** `sell_machine` (`M/A/E`, generated schema `machineId`); `list_machine_auction` (`machineId`, optional `reservePriceCents`/`reserve_price_cents`); `settle_machine_auction` (`listingId`/`listing_id`/`id`); `relist_machine_auction` (same + optional new reserve); `get_machinery_status` (read `saleQuoteCents`, `bookValueCents`, `resaleValueCents`).
- **Registration / availability predicate:** all spread via `machineryToolEntries` at `tools/registry/machinery.ts:634-635` (`...auctionToolEntries`); one entry each; provider-visible; M/A/E; no state predicate.
- **Handler:** `sell_machine:517-631`; auction tools `machinery-auction.ts:35-426`; `auctionHammerWithReserve` (`machinery.ts:1271-1288`).
- **Engine mutation:** `sellMachine` (`equipment-acquisition.ts:47-68`); listing status transitions `open → not_sold → relisted → sold` (`machinery-auction.ts:199-221,280-295,406-413`); asset filtered from fleet on sale (`:289-293`).
- **Scheduler / Night caller:** disposal is synchronous tool work; no Night caller; `lienSaleGuard` (`engine/lender.ts`) gates both outlets; `boundMachineIds` refuses a machine on a live order (`machinery.ts:541-547`, `machinery-auction.ts:51-53`).
- **Persisted state + invariants:** `state.machinery.machines`, `state.machineAuctions`, ledger postings, `finance.cashCents`, `equipment` account balance; invariants `state/invariants.ts:795,896-902`, `state/invariants-advanced-systems.ts` (auction bounds), `state/invariants-extra.ts#assertConditions`.
- **Observation / alert:** status data `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `gainCents`, `lossCents`, `noisePct`, `reserveMet`; enabling tool `release_lien` on `SALE_REQUIRES_LIEN_RELEASE`; `NEEDS_RELIST` on failed reserve.
- **Ledger / NAV settlement:** balanced `cash`/`equipment`/`other_income`/`equipment_disposal_loss` entries; relist `contractor_expense`/`cash` 7500¢; NAV machinery bucket `scoring.ts:461-462`; forced-liquidation haircut `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` (`scoring.ts:658`).
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `auctionRealisedGrossCents` has live callers in the settlement tool and `tools/registry/quotes.ts:431`; `resaleValueAtCondition` live in status and sale result data; rejected quote/listing returns unchanged state; no caller-controlled commission, transport, depreciation or noise.

## Finding references

- `LCS-006` — post-purchase kit value absent from resale basis (Medium).
- `LCS-007` — NAV reads unhaircut cold-exposure resale (Medium).
- `LCS-009` — lease flag not persisted, auction lease guard dead (Medium).
