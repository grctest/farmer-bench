# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional.** The direct sale and auction paths are wired with engine-derived prices, lien gates and once-only postings, but the auction hammer is priced from a different basis than NAV and the direct sale, so the same machine has two materially different sale values. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (`utility_tractor_75`: condition 65, 3,200 h, full-condition basis 2,769,231c, NAV 337,500c); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` registered once. |
| Reachable | PASS | No availability predicate; the opening unit is owned and unbound. |
| Executed | PASS | Handlers post settlements through the engine helpers. |
| Effective | PARTIAL | Engine-derived prices and gates are real, but the auction basis exceeds the NAV/sale basis by a large factor (UT-H1) and used purchase NAV is far below price (UT-H3). |
| Observable and recoverable | PASS | Result payloads publish gross, noise, commission, transport, proceeds, gain/loss, reserve outcome; `NEEDS_RELIST`, lien refusals name a tool. |
| Settled and durable | PASS | Balanced entries; listing status transitions are persisted; failed-sale fee stamped once. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `sell_machine` (order 45); `list_machine_auction` (45.5); `settle_machine_auction` (45.6); `relist_machine_auction` (45.7). All phase `M/A/E`. |
| Registration and availability predicate | `auctionToolEntries` spread into `machineryToolEntries`; one registration each; no `available()` predicate. |
| Handler | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (sell) and `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`. |
| Engine mutation | `resaleValueAtCondition`, `realisticResaleValueCents`, `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement`, `machineBookValueCents`, `machineAgeYearsAt`, `closeMachineAuctionListings`. |
| Scheduler/Night caller | No Night caller for auction settlement; it is an agent-driven synchronous action. Sale of a pledged machine is guarded by `lienSaleGuard` from every outlet. |
| Persisted state and invariants | `state.machineAuctions[]` listing records (`id`, `machineId`, `reservePriceCents`, `status` open/relisted/not_sold/sold/withdrawn, `realisedPriceCents`, `relistCostCents`, `listedYearIndex/Day`); `machinery.machines[]`; `programsState.applications[]` lien markers. Auction count is capped by `FOUNDATION_BOUNDS.maxMachineAuctions` (32). |
| Observation | Tool result data only (the auction listing is not projected by a dedicated status tool); `get_machinery_status` reports the machine's resale/sale quote and book value. |
| Ledger/NAV settlement | Direct sale: `cash` debit proceeds, `equipment` credit book value, `other_income` credit gain or `equipment_disposal_loss` debit loss, then machine removed. Auction sale: same shape at the hammer net; failed reserve: `contractor_expense`/`cash` 7,500c once. NAV machinery bucket reads `resaleValueCents`. |
| Exact source symbols | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE` (0.03), `#AUCTION_TRANSPORT_CENTS` (15,000), `#AUCTION_MARKET_NOISE_PCT` (0.1), `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4), `#AUCTION_RELIST_COST_CENTS` (7,500), `#AUCTION_HOURS_SCALE` (4,000), `#USED_MACHINE_SALE_HAIRCUT_PCT` (0.25); `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/tools/registry/machinery.ts#IGNORED_SELL_MACHINE_PRICE_KEYS`. |
| Evidence class | Source-verified. |

## Entity-specific checks and arithmetic

- **Two sale bases for the opening tractor.**
  - NAV / direct-sale quote: `2,769,231 × 0.65 = 1,800,000`; appraisal `1,800,000 × (1 − 0.6 − 0.15) = 450,000`; `× 0.75 = 337,500`. Direct net after 3% + 15,000 = **312,375c**.
  - Auction hammer: `2,769,231 × 0.65 = 1,800,000`; hours `/(1 + 3200/4000) = 0.5556 → 1,000,000`; age `1 − 3×0.04 = 0.88 → 880,000`; ±10% noise. Net after 3% + 15,000 ≈ **838,600c**.
  - Ratio ≈ 2.68×. Auctioning this machine raises NAV by about `838,600 − 337,500 = 501,100c` because the auction gross omits the 25% sale haircut and uses a gentler hours/age curve than the NAV appraisal.
- **Used-bought tractor.** Mint NAV 609,000c; direct net 575,730c; auction hammer `2,800,000 × 0.58 / 1.5 × 0.92 = 996,053c`, net ≈ 951,171c. The used price 1,470,000c is above both.
- **Commission/transport.** `auctionSettlement` nets `round(gross × 0.03)` and 15,000c, floored at 0 net. Reserve compares against **gross**, not net.
- **Depreciation and noise.** Age factor `max(0.4, 1 − years×0.04)` (≈4%/yr floor 0.4), hours factor `1/(1 + h/4000)`, ±10% seeded noise on the `machinery.auction` stream keyed by year/phase/machine.
- **Relist fee.** The 7,500c failed-sale fee is charged once at the failed settlement (stamped `relistCostCents`); `relist_machine_auction` never charges again, so a second failed relist is free (UT-L2). The prompt's "charge 7,500 to relist" is not literally implemented.
- **Lien gate.** Listing does not check liens; settlement and relist do, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` (the guard's own status distinguishes payoff-first).
- **No buyer price.** `equipmentDealerQuote` treats `priceCents`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents` etc. as ignored and echoes them; reserve is the only caller-controlled number and it only gates, never prices.
- **Once-only.** A sold listing is removed from the fleet and marked `sold`; replay returns `AUCTION_CLOSED`. A failed reserve posts once and replay returns `NEEDS_RELIST`.

## Findings

- UT-H1 (auction hammer far above NAV and direct sale), UT-H3 (used acquisition NAV basis), UT-L2 (relist fee semantics) - see [findings-and-fixes.md](findings-and-fixes.md).
