# Stage 8 — Resale and NAV

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe. `sell_machine`, auction listing/settlement/relist, commission/transport, lien gate and NAV all treat `skid_loader_forks` as a separate machine; the used-acquisition NAV basis (FRK-USED-NAV) and a wrong lien enabling-tool hint (FRK-LIEN-HINT) remain.

`sell_machine` (`tools/registry/machinery.ts:1460–1604`, `M/A/E`, single registration): rejects `UNKNOWN_MACHINE`, `LEASED_MACHINE` → `terminate_lease`, `SALE_REQUIRES_LIEN_RELEASE` via `lienSaleGuard`, `MACHINE_IN_USE` → `cancel_work_order`; ignores caller price keys (`IGNORED_SELL_MACHINE_PRICE_KEYS`) and uses `machineSaleQuoteCents(machine, state.clock)` → `realisticResaleValueCents` → `auctionSettlement(gross)` (3% commission `AUCTION_COMMISSION_RATE = 0.03`, flat `AUCTION_TRANSPORT_CENTS = 15_000`, `machinery.ts#auctionSettlement` line 2106–2125). Posts balanced cash debit, equipment credit at `machineBookValueCents`, and other_income/losses legs once, then `sellMachine(posted, machineId, proceeds, {cashAlreadyPosted:true})` removes only that `machineId`. `closeMachineAuctionListings` closes any open listing.

Auction: `auctionToolEntries` (`tools/registry/machinery-auction.ts#auctionToolEntries`, line 27+) registers `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (orders 45.5–45.7). Leased kit refused; `lienSaleGuard` gates list/settle/relist; `auctionRealisedGrossCents` prices from `fullConditionValueCents` (`machinery.ts#fullConditionValueCents` line 501) with condition/hours/age/noise; `auctionMeetsReserve` gates on gross; failed reserve posts the once-keyed 7,500¢ fee (`AUCTION_RELIST_COST_CENTS`, line 1829) at settlement, relist never charges again. `resaleValueAtCondition` (`machinery.ts#resaleValueAtCondition` line 506) and `withRecomputedResale` (line 561) share one stable basis so repair/completion cannot compound NAV.

NAV: `src/farmbench/engine/scoring.ts#computeNav`/`computeDetailedNav` sums `state.machinery.machines.reduce((t,m) => t + m.resaleValueCents, 0)` (line 780–783); each machine is a separate line in the `machinery` bucket (line 841, 893, 952, 975). Forced-liquidation haircut `machinery: 0.75` (line 1056) applies to the bucket. Therefore forks contributes separately from the loader.

Used-purchase caveat (FRK-USED-NAV): buy handler stamps `fullConditionValueCents = equipment.purchase_price_cents` (165,000) for a used forks bought for 82,500, `condition = 58`, `engineHours = 2000` (`machinery.ts:1162–1196`). `realisticResaleValueCents` (line 580–595) → `appraisalResaleCents` (`transaction-friction.ts:122–137`) gives `resale = round(165000 × 0.58 × (1 − 2000/5000 − floor(2000/1000)×0.05) × (1 − 0.25)) = round(95700 × 0.5 × 0.75) = 35,888¢` — ~43.5% of the 82,500¢ paid. Source arithmetic only; no runtime claim.

Lien hint caveat (FRK-LIEN-HINT): `lienSaleGuard` returns the correct `enablingTool` (`pay_off_lien` until payoff, then `release_lien`, `lender.ts#lienSaleDecision` line 856–870), but `sell_machine` (line 1500) and `settle_machine_auction` (`machinery-auction.ts:204`) hard-code `enablingTool: 'release_lien'`, so an un-paid-off pledge points the agent at a tool that cannot yet release it.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine` + three auction tools single provider-visible registrations; ignored price keys echoed |
| Reachable | PASS | `M/A/E`; gates are state-derived (lease, lien, bound orders, cash) |
| Executed | PASS | canonical quote → auction settlement → balanced ledger → asset removal, once per sale |
| Effective | PARTIAL | gross/net/commission/transport and NAV are real; used NAV basis loses ~56% of price; lien hint can be wrong |
| Observable and recoverable | PASS | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `UNKNOWN_MACHINE`, ignoredArgs; enabling tools present but one hint wrong |
| Settled and durable | PASS | ledger entries once, machine removed, NAV bucket sums once, handler post-invoke invariants |
| Repeatable and economical | NOT VERIFIED | source-only; used-buy flip is a loss; no fixed-seed run |

## Trace

`TOOL_REGISTRY` → `sell_machine`/auction handler → `machineSaleQuoteCents` → `realisticResaleValueCents` → `auctionSettlement` → `applyEffects` ledger → `sellMachine`/`closeMachineAuctionListings` → `assertStateInvariants` → `computeNav` machinery bucket → observation resale/auction rows. Evidence class: **source-verified**.

Back to the [pack index](README.md).
