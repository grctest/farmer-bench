# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional** (FC-USED-NAV, Medium)

## Claim under test

`resaleValueAtCondition` prices the cultivator from real condition and hours against the 600,000¢ reference; `auctionRealisedGrossCents` applies 3% commission + 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. `scoreFarmRun` counts the implement and any receivable in NAV; a lease return removes it; no sale posts twice across a tick or year boundary.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Resale from condition/hours | `resaleValueAtCondition(asset, condition) = basis × condition/100`; `realisticResaleValueCents` adds hours/age depreciation and the 25% haircut; leased kit = 0 | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale` (~L506-595) | source-verified |
| 600,000¢ anchor | starting fleet row condition 60, resale 600000 → full basis 1,000,000; opening invariant `resale ≤ anchor` | `equipment.json` starting_fleet; `src/farmbench/engine/scenario.ts` (~L587-640) | source-verified |
| Auction gross | `auctionRealisedGrossCents = book × condition × hours/age × ageFactor × (1±10% noise)`; age 4%/yr, floor 0.4 | `machinery.ts#auctionRealisedGrossCents` (~L1954-2010), constants ~L1820-1837 | source-verified |
| Commission/transport | `auctionSettlement`: 3% commission, 15,000¢ transport, net = gross − commission − transport (floored 0) | `machinery.ts#auctionSettlement`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS` (~L2106-2125) | source-verified |
| Failed-sale relist 7,500¢ once | failed reserve posts flat `AUCTION_RELIST_COST_CENTS=7500` once, stamps `relistCostCents`, relist free | `src/farmbench/tools/registry/machinery-auction.ts` (~L232-290, ~L390-505); `machinery.ts#AUCTION_RELIST_COST_CENTS` | source-verified |
| Single sale posting | `sell_machine` uses `machineSaleQuoteCents` and once-key; auction settlement marks listing; replay returns `ALREADY_SETTLED`/relist guard | `machineryToolEntries#sell_machine`; `machinery-auction.ts` | source-verified |
| NAV counts machinery + receivables | `scoreFarmRun` NAV `machinery` bucket = Σ `machine.resaleValueCents`; `receivables` at par; liquidation haircut machinery 0.75 | `src/farmbench/engine/scoring.ts` (~L780-781, ~L952, ~L1056, ~L1291, ~L1724) | source-verified |
| Lease return removes it | Night lease-return removes leased machines; leased kit resale = 0; auction refuses leased kit | `machinery-system.ts` lease night; `machinery.ts#realisticResaleValueCents`; `machinery-auction.ts` (~L440) | source-verified |
| Used sale basis matches mint | `machineSaleQuoteCents = realisticResaleValueCents`; buy mints same helper → no double haircut on immediate flip | `machinery.ts#machineSaleQuoteCents`; `machinery.ts#buy_machine` mint (~L1178-1196) | source-verified |

## Full trace

- **Public tool / action.** `sell_machine {machineId}`, `list_machine_auction {machineId, reservePriceCents?}`, `settle_machine_auction {listingId}`, `relist_machine_auction {listingId}`.
- **Registration/availability.** `machineryToolEntries` and `machineryAuctionToolEntries` spread once; leased kit gated out of auction.
- **Handler → engine mutation.** `sell_machine` prices from `machineSaleQuoteCents`, removes the machine, posts cash once; auction settlement derives gross from state book/condition/hours, checks reserve, applies commission/transport, stamps the listing and posts cash once; failed sale posts the flat fee once.
- **Scheduler/Night.** Lease-expiry night pass removes leased machines; `machineAvailable`/resale recompute on condition writes at Night.
- **Persisted state / invariants.** Machine and auction listing state persisted; `assertStateInvariants` validates unique ids and finite resale.
- **Observation.** `NEEDS_RELIST → relist_machine_auction`, `MACHINE_DELIVERED → get_machinery_status` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`); `get_machinery_status` publishes resale value.
- **Ledger/NAV.** One balanced posting per sale; NAV machinery bucket and receivables consumed once; no cross-year double post (listing marked sold/not_sold).
- **Recovery.** Failed reserve → `relist_machine_auction`; leased kit → return at expiry; under-value sale has no recovery (see FC-USED-NAV).

## FC-USED-NAV (Medium, open)

A used cultivator costs 630,000¢ but mints NAV ≈ 261,000¢: full-condition basis = 1,200,000 (new price), resale at condition 58 = 696,000, then `appraisalResaleCents` applies 40% hours wear (2,000/5,000), 10% age (2 yr × 5%) and the 25% retained haircut → 696,000 × 0.5 × 0.75 = 261,000. No sale outlet (`sell_machine`, auction) recovers the 630,000¢ price. The mint is now consistent with the sale quote (the prior double-haircut inconsistency is resolved), but buying used remains a ~58.6% instant NAV drag. Exact fix and paired regressions in findings-and-fixes.md. Quantified arithmetic is source-verified, not runtime-probed.

Back to [index](README.md).
