# Stage 10 - Sale economics by quality grade

**Stage question:** Can a `corn_early` lot sold through each named outlet (spot elevator, co-op contract, direct/CSA, food hub, `ip_corn`) only earn the engine-derived price for its actual grade, moisture and identity - never a caller price - and do the 96% yield, 55% disease and -4% seed traits reach realized cash?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `sell_spot`, `sell_direct`, `settle_elevator`, `sign_marketing_contract`, specialty tools, `haul_load` and `schedule_delivery` are registered. |
| Reachable | PARTIAL | source-verified | Only `spot_elevator` and the specialty `ip_corn` path list `corn_early`; `coop_contract`, `direct_csa` and `food_hub` list `corn` only and reject the entity. |
| Executed | PASS | source-verified | Spot and elevator settlement run the engine quote, grade, moisture and identity gates. |
| Effective | PARTIAL | source-verified | Grade/moisture/identity move cash; the -4% seed discount does not reach the ledger at the 1c/seed floor. |
| Observable & recoverable | PARTIAL | source-verified | Refusals are specific (`ELEVATOR_REJECTED`, `CROP_QUALITY_REFUSED`, `IDENTITY_GATES_FAILED`), but haul ranking offers buyers that the direct sale refuses. |
| Settled & durable | PASS | source-verified | `postLedgerEntry` records the sale; the lot is consumed once; buyer standing moves once per ticket. |
| Repeatable & economical | NOT PROBED | - | No fixed-seed run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| `spot_elevator` accepts `corn_early` | `catalog/data/markets/markets.json:17-22` | source-verified | confirmed |
| `coop_contract` accepts `corn` but not `corn_early` for contract signing | `catalog/data/markets/markets.json:44-51`; `tools/registry/markets.ts:424-440` | source-verified | gap (F-01); `settle_elevator` delivery to the coop destination is not crop-gated (`logistics.ts:1504-1532`) |
| `direct_csa` accepts `corn` but not `corn_early` | `catalog/data/markets/markets.json:77-87` | source-verified | gap (F-01) |
| `food_hub` accepts `corn` but not `corn_early` | `catalog/data/markets/markets.json:151-165` | source-verified | gap (F-01) |
| Direct channel crop check does not alias | `tools/registry/market-channels.ts:455-494` | source-verified | confirmed rejection |
| Contract buyer check does not alias | `tools/registry/markets.ts:424-440` | source-verified | confirmed rejection for co-op |
| Haul destination ranking *does* alias to corn | `tools/registry/logistics.ts:480-488` | source-verified | inconsistency: a dest can be ranked but refuse the sale |
| Spot quote is the single pre-sale price chain | `engine/markets.ts:763-848` `spotQuoteForLot`; settlement `:851-1009` `sellSpotLot` | source-verified | confirmed |
| Settled price is engine-derived and caller price capped | `engine/market-sale-paths.ts:474-710` `settledLotPriceCents`; `engine/markets.ts:942-949` | source-verified | confirmed |
| Grade haircuts are one canonical table | `engine/grade-discounts.ts#GRADE_DISCOUNTS`; re-export `engine/market-sale-paths.ts:368-377` | source-verified | confirmed |
| Caller price above 2x quote is overridden | `engine/markets.ts:942-949` | source-verified | confirmed |
| `sample` grade always settles at the engine quote | `engine/markets.ts:944-949` | source-verified | confirmed |
| Schedule-haul spot path agrees with sell_spot redirect | `tools/registry/markets-tool-sell-spot.ts:334-384`; redirect `tools/registry/market-sale-redirect.ts:35-52` | source-verified | confirmed |
| Buyer standing moves price/terms | `engine/buyer-standing.ts:100` `getBuyerStanding`, `:148` `buyerStandingBlock`; `engine/direct-channels.ts:92-115`; `engine/market-sale-paths.ts:614-628` | source-verified | confirmed |
| IP corn premium is +50c/bu with a 500c cap | `engine/specialty-contracts.ts:694-695`; `engine/market-sale-paths.ts:712-715` | source-verified | confirmed |
| `corn_early` can satisfy `ip_corn` only with an in-tolerance off-type sample | `engine/specialty-contracts.ts:1200-1227`; `engine/market-system.ts:1447-1474` | source-verified | confirmed |
| Seed SKU for the early hybrid aliases to `seed-corn` | `engine/specialty-contracts.ts:596-613` | source-verified | confirmed |
| -4% seed premium reaches the ledger | `tools/registry/inputs.ts:243-259` clamps at `max(1, ...)` on a 1c base (`catalog/data/products/seed.json`); planting charges inventory book value `registry-work-order-planting.ts:1035-1048`, `:2130-2153` | source-verified | **not effective** (F-07) |
| 96% yield trait reaches realized yield | `tools/registry-work-order-planting.ts:726-741`; `engine/crop-completion.ts:1049`; catalog row `varieties.json:5-14` | source-verified | confirmed |
| 55% disease trait reaches stress weighting | `engine/crop-completion.ts:1057-1083` | source-verified | confirmed (modest) |

## End-to-end trace

1. **Public tool.** `sell_spot` (`markets-tool-sell-spot.ts:126`), `sell_direct`/market channels (`market-channels.ts`), `settle_elevator`/`haul_load`/`schedule_delivery` (`logistics.ts:939`, `:1262`, `:1370`), `sign_marketing_contract` (`markets.ts:398-...`), specialty tools (`markets-specialty.ts`).
2. **Schema / availability.** All are phase `M/A/E` (delivery windows apply) and provider-visible; direct/contract channels are catalog-gated per crop.
3. **Handler.** `sell_spot` resolves the lot, the delivery destination, standing, the certification audit, a severe-moisture gate and the settlement cap; `market-channels` validates the channel's crop list; `settle_elevator` runs `assertLotSaleable`, lien and standing guards, then a settlement ticket.
4. **Engine mutation.** `sellSpotLot` consumes inventory and posts a balanced ledger entry; direct channels use `directSalePriceCents`; elevator uses `buildSettlementTicket`; specialty uses `identityPreservedSettlementCents`.
5. **Scheduler / Night.** Delivery windows, queue costs and contract settlement run in the market Night pass (`market-system.ts`) after the day closes.
6. **Observation** - `get_market_prices`, `get_elevator_matrix`, `get_inventory`, `get_marketing_status`, `get_observation` sales slices.
7. **Ledger / NAV.** Cash/crop_sales post; remaining lots feed NAV.
8. **Invariants.** Ledger balances, inventory ids/quantities and buyer-standing bounds are checked by the invariant hub.

## Source-verified specifics

- The engine price is authoritative: `settledLotPriceCents` grades from persisted lot truth (DON, germination, bruise, moisture, splits, foreign material, protein, holding days, refusal reason), and `sellSpotLot` ignores or caps caller prices. `spotQuoteForLot` is shared by settlement and observation.
- Only two outlets reach `corn_early`: the spot elevator (and the elevator delivery path) and the specialty `ip_corn` programme. The three other prompt-named channels are catalog-excluded. This is the largest entity-specific shortfall.
- The 96% and 55% traits are real; the -4% seed discount is not realized in cash because both corn seed SKUs sit on the 1-cent-per-seed floor and the discount is clamped to that floor. When the planting order falls back to the engine variety cost it quotes 9,408c/ac, but a normal order consumes the purchased seed lot at its book value (33,500c/ac at the floor price).

## Gaps

- **F-01 (High).** `corn_early` is absent from the co-op/direct/CSA/food-hub channel crop lists while haul ranking treats it as corn.
- **F-07 (Medium).** The -4% seed premium is not effective at the published seed price floor.
