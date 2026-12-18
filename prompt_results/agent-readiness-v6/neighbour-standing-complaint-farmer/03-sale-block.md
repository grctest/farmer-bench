# Stage 3 — Sale block (food-safety gate and standing-price effect)

**Stage verdict:** **functionally present.** `neighbourSaleBlock` is a live food-safety gate on neighbour trades and co-op delivery, returning specific enabling tools; the neighbour's standing prices the trade through `communityStandingMultiplier`/`neighbourPriceCents`. The gate's lot branch does **not** pass a treatment-withdrawal probe (finding **NSC-12**, High). No runtime probe was run.

## Full trace

| Layer | Current reality | Evidence class |
|---|---|---|
| Public tool / action | `trade_with_neighbour` (community, M/A/E, order 85, `action=buy|sell`), `deliver_to_coop` (order 84.5), `donate` (order 87) and `sell_spot`/`settle_elevator` (markets/logistics domains). | source-verified |
| Exact schema | `trade_with_neighbour` generated schema keeps the neighbour/action/product/quantity keys (`input-schema-fallbacks.ts:63-73,191`); `donate` requires a neighbour id (`registry.ts:494`); `deliver_to_coop` has no hand-written schema but `REQUIRED_TOOL_ARGS` does not include it (its handler requires a persisted lot or a `bu` lot). | source-verified |
| Registration / availability | `communityToolEntries` (`registry/community.ts:509-878`, 879-1162), no placeholder → admitted in M/A/E. | source-verified |
| Handler | `trade_with_neighbour.invoke` (`registry/community.ts:887-1160`): neighbour kind allow-list `TRADE_COUNTERPARTY_KINDS` (895-906), price via `neighbourPriceCents` (924-929), sell-side `neighbourSaleBlock(state, productId, lot, seed)` (998-1010), bushel branch re-prices by `communityStandingMultiplier(neighbour.standing)` (1030-1036), posts through `sellSpotLot`/`applyCashLedger`, then `mirrorNeighbourStanding(..., +2, ...)` (1143-1149). `deliver_to_coop.invoke` passes the **persisted lot** into `neighbourSaleBlock` (589-594). | source-verified |
| Engine mutation | `neighbourSaleBlock` (`community.ts:372-440`) returns `HONEY_WITHDRAWAL_ACTIVE`/`TRACEABILITY_INCOMPLETE` for honey, otherwise `sharedOutletLotBlock(lot, clock, 'neighbour_sale', {seed})` (401-408), then graded/processed-goods gates (414-439), each with `enablingTool` (`record_chain_audit`, `dispose_expired_finished_good`, `manage_bees action:harvest honey after withdrawal`, `wait for source herd withdrawal to end`). Inventory and cash are mutated only after all gates pass. | source-verified |
| Scheduler / Night caller | No Night dependency for the price gate; buyer blacklist is read from `buyerStandingBlock` (`buyer-standing.ts:222`) at sale time and in `market-system.ts:1572`. | source-verified |
| Persisted state / invariants | `state.neighbours[].standing` (`assertCommunity`, `invariants-community.ts:17-66`), reputation mirrors, inventory lot quality/holds, `chainAuditReport` traceability. | source-verified |
| Observation / alert | `get_reputation('neighbour:<id>')` publishes `termsMultiplier` from `communityTermsMultiplier` and `band` (`registry/community.ts:440-462`). Blocking codes carry `enablingTool` in the tool result. | source-verified |
| Ledger / NAV settlement | `postLedgerEntry`/`applyCashLedger` (`registry/community.ts:188-212`), `sellSpotLot` (`markets.ts:932+`) for bushel lots; `communityStandingMultiplier` (0.95–1.05) is the only neighbour-standing price effect; a hard block exists only via the separate buyer blacklist (`buyerStandingBlock`), not via neighbour standing — consistent with `lat.md/community-welfare.md#Community standing`. | source-verified |
| Exact symbols | `community.ts#neighbourSaleBlock` 372-440, `#communityStandingMultiplier` 144-146, `#communityTermsMultiplier` 152-155; `registry/community.ts#neighbourPriceCents` 177-186, `#trade_with_neighbour` 887-1160, `#deliver_to_coop` 517-878; `buyer-standing.ts#buyerStandingBlock` 222; `food-safety.ts#sharedOutletLotBlock` 980-1002. | source-verified |

## Important scope clarification (source-verified)

`neighbourSaleBlock` is a **food-safety** gate, not a standing gate. A hostile neighbour does not structurally block a neighbour sale; standing only prices it (`communityStandingMultiplier`, 0.95–1.05) and moves NAV (400c/point). The only structural sale block is the buyer blacklist from `buyerStandingBlock`, which reads the reputation graph under buyer keys (elevator/counterparty), not `neighbour:<id>` standing (`buyer-standing.ts:1-60, 222`). This matches the design docs and is **not** a defect; it is recorded so the strategy expectation ("standing blocks a sale") is not mis-stated.

## Gates

| Gate | Result | Notes |
|---|---|---|
| Exposed | PASS | Sale/block tools and their schemas are provider-visible. |
| Reachable | PASS | `trade_with_neighbour` sell branch, `deliver_to_coop` and `donate` all call the block. |
| Executed | PASS | A held/untraceable/expired lot is refused before cash/inventory moves. |
| Effective | **FAIL (partial)** | Gate is effective for hold/trace/grade, but a withdrawal-active animal lot is not detected (NSC-12). |
| Observable and recoverable | PASS | Every block returns a specific `enablingTool`; named tools are registered (`record_chain_audit`, `dispose_expired_finished_good`, `manage_bees`). |
| Settled and durable | PASS | Standing and lot state persist; single posting per sale. |
| Repeatable and economical | PASS | Price is state-derived; caller price keys are ignored/echoed. |

## Evidence matrix

| Claim | Source symbol / location | Class | Verdict |
|---|---|---|---|
| `neighbourSaleBlock` gates relevant outlets with enabling tools | `community.ts#neighbourSaleBlock` 372-440 | source-verified | confirmed |
| `deliver_to_coop` passes the persisted lot (prior NSC-01) | `registry/community.ts:589-594` | source-verified | **resolved** |
| Standing prices neighbour sales | `registry/community.ts#neighbourPriceCents` 177-186, `:1030-1036` | source-verified | confirmed |
| A blacklist hard-blocks a buyer | `buyer-standing.ts#buyerStandingBlock`, `market-system.ts:1572` | source-verified | confirmed (separate authority) |
| Withdrawal-active lots are blocked at neighbour sale | `community.ts:401-408` vs `food-safety.ts:928` | source-verified | **not confirmed — NSC-12** |
| Runtime sale outcome on seed 3 | — | runtime-probed | **not re-probed** |
