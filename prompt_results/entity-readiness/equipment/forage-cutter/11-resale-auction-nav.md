# Stage 11: Resale, auction and NAV

**Stage verdict: Fully functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine` (order 45), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (45.5–45.7), `auctionToolEntries`. |
| Reachable | PASS | Sale/auction consume the same persisted machine and condition; leased kit is barred from auction; lien gates apply. |
| Executed | PASS | `auctionRealisedGrossCents` + `auctionSettlement` + one balanced posting; failed reserve posts the 7,500¢ fee once. |
| Effective | PASS | Resale from condition and hours; 3% commission + 15,000¢ transport; 4%/yr depreciation with 0.4 floor; ±10% noise. |
| Observable and recoverable | PASS | Auction quote view, `not_sold` + `relist` path, `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. |
| Settled and durable | PASS | `postLedgerEntry` posts cash/inventory once; scoring counts either the machine's `resaleValueCents` or proceeds, never both. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; the intentional loss on a used flip is source-arithmetic, not a profitability result. |

## Complete trace

- **Public tool/action & schema:** `machinery-auction.ts#auctionToolEntries` (line 27), `sell_machine` in `machineryToolEntries`, `sell_structure` analogue at 46.6. Caller price/transport overrides are echoed in `ignoredArgs` (`structures.ts#IGNORED_STRUCTURE_PRICE_ARGS` pattern).
- **Registration / availability:** all in `TOOL_REGISTRY` once; machinery domain dry-run; phase `M/A/E`.
- **Handler / engine math:** `resaleValueAtCondition` (`machinery.ts` line 506) = `fullConditionValueCents × condition/100`; `realisticResaleValueCents` (line 580) applies hours/age depreciation and the 0.75 retained haircut; `machineSaleQuoteCents` (line 1905) is the primary-sale gross. `auctionRealisedGrossCents` (line 1954) = `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−ageYears×0.04) × (1+noise)`, noise ±10% on the `machinery.auction` stream; `auctionMeetsReserve` (line 2013) compares gross to reserve; `auctionSettlement` (line 2106) applies 3% commission and 15,000¢ transport. `AUCTION_RELIST_COST_CENTS = 7,500` (line 1829) is charged once at failed settlement (`auctionToolEntries` lines 236–284); relisting never recharges it (lines 489–504).
- **Scheduler / Night caller:** `repossessExpiredLeases` (`machinery-system.ts` line 1618) removes past-term leased kit, which is barred from auction; `closeMachineAuctionListings` (machinery-auction.ts line 522) closes stale listings on sale.
- **Persisted state / invariants:** machine removal, `machineAuctions[]` status (`not_sold`/`relisted`), ledger journal; dispatcher post-invoke invariants.
- **Observation / alert:** `machineBookValueCents` vs settled hammer distinction is documented; auction quote view publishes condition/hours/fee basis; enabling hints on lien refusals.
- **Ledger / NAV:** `sell_machine` posts one cash/inventory/equipment entry; `scoreFarmRun` sums `machine.resaleValueCents` over the current fleet (`scoring.ts` line 780), so after a sale the asset is gone and only cash/proceeds remain — no double count.

## Entity-specific checks

- `resaleValueAtCondition` consumes persisted condition and hours; `auctionRealisedGrossCents` applies 3% + 15,000¢ transport via `auctionSettlement`, 4%/year depreciation with a 0.4 floor, ±10% noise, and 7,500¢ relist.
- Private sale, auction and relist all consume the same condition truth; `postLedgerEntry` posts once.
- **FG-USED-NAV resolved:** the buy handler stamps `resaleValueCents` at the same `realisticResaleValueCents` basis used by sale and NAV from day 0, so NAV does not fall after acquisition. The residual ~261,000¢ NAV on a 630,000¢ used cutter is the intentional haircut/hours/age basis documented in `machinery-labor.md`, not unexplained minting. Economic viability remains unestablished (no runtime probe).

## Findings

None at this stage. Back to the [pack index](README.md).
