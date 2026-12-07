# Stage 10 - Sale economics by quality grade

## Stage question

At 600c/bu spot reference, with `spot_elevator`, co-op, `direct_csa` and `food_hub` channels, do grades sensitive to test weight, protein, sprout damage and DON price differently, and do `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, contract settlement, freight, shrink, moisture dockage, liens and collections apply at every outlet - with no caller price, `sell_spot`/`scheduleHaul` and `sell_product` agreeing, buyer standing moving terms, and any straw sale settled from persisted truth without double-counting the grain lot?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:126`), `sell_direct` (`market-channels.ts:405`), `sign_marketing_contract` (`markets.ts:401`), `sell_product` (`markets.ts:838`), `settle_elevator` (`logistics.ts:1370`). |
| Reachable | Pass | Channels list winter wheat for spot, co-op and food hub; contracts can be signed through co-op/food-hub channels. |
| Executed | Pass | The sale tools call `settledLotPriceCents` and post the ledger. |
| Effective | Partial | Common price authority applies; the wheat-specific grade signals are thin (no protein/DON for wheat), `direct_csa` does not accept wheat, and straw cannot be sold. |
| Observable & recoverable | Pass | Quotes, settlement tickets, refusals with codes and disposal costs. |
| Settled & durable | Pass | `postLedgerEntry` once; inventory decremented; contract delivery persisted. |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Winter wheat spot reference 600c/bu | `winter_wheat.json` `base_price`; `src/farmbench/engine/markets.ts:235,298` (`wheat: 600`) | source-verified | Confirmed |
| Wheat maps to market commodity `wheat` | `src/farmbench/engine/markets.ts:698` | source-verified | Confirmed |
| `spot_elevator` accepts winter wheat | `src/farmbench/catalog/data/markets/markets.json` `channels[spot_elevator]` | source-verified | Confirmed |
| `coop_contract` accepts winter wheat (2% premium) | `markets.json` `channels[coop_contract]` | source-verified | Confirmed |
| `food_hub` accepts winter wheat (8% premium, `local_csa` certification) | `markets.json` `channels[food_hub]` | source-verified | Confirmed |
| `direct_csa` accepts winter wheat | `markets.json` `channels[direct_csa]` crop list excludes `winter_wheat` | source-verified | **Not supported** (prompt drift, Low) |
| One price authority across outlets | `src/farmbench/engine/market-sale-paths.ts:474-760` (`settledLotPriceCents`); callers at `markets-tool-sell-spot.ts:607`, `market-channels.ts:1080`, `markets-specialty.ts:1272`, `logistics.ts:1709`, `src/farmbench/engine/markets.ts:794` | source-verified | Confirmed |
| Caller price is ignored/overridden | `markets-tool-sell-spot.ts:265-280` (`CALLER_PRICING_IGNORED`); `src/farmbench/engine/markets.ts:851-900` (`sellSpotLot` 2x cap unless state-derived) | source-verified | Confirmed |
| `scheduleHaul: true` schedules delivery instead of refusing | `markets-tool-sell-spot.ts:340-380` (`DELIVERY_REQUIRED` unless scheduled) | source-verified | Confirmed |
| `sell_product` redirects crop lots to sale tools | `src/farmbench/tools/registry/markets.ts:884-905` via `cropSaleRedirectFor` (`market-sale-redirect.ts:30-80`) | source-verified | Confirmed |
| Settlement ticket is itemized | `src/farmbench/engine/elevator.ts:916-1060` (`buildSettlementTicket`) used by `settle_elevator` at `logistics.ts:1942` | source-verified | Confirmed |
| Buyer standing moves price/terms | `src/farmbench/engine/buyer-standing.ts:99-145`; `reputationPriceMultiplier` applied in `market-sale-paths.ts:612-625` | source-verified | Confirmed |
| Sprout-damaged lot earns less | `GRADE_DISCOUNTS.sprout_damaged = 0.25` (`src/farmbench/engine/grade-discounts.ts`); grade-adjusted price `market-sale-paths.ts:560-570` | source-verified | Confirmed |
| Protein affects wheat price | Only barley has a protein gate (`crop-completion-harvest.ts:735-790`; `crop-quality.ts#maltingBarleyQuality`) | source-verified | Not for wheat |
| DON affects wheat price | `donRiskPct` is set only for barley (`crop-completion-harvest.ts:985-992`); `cropQualityRefusal` has dry_bean and barley branches only (`crop-quality.ts:2256-2352`) | source-verified | **Not for wheat (WW-M01)** |
| Contract fallback 0.8 applies | `src/farmbench/engine/timing-curves.ts:1081-1140` (`CONTRACT_DISCOUNTED_CROPS` includes winter wheat, `CONTRACT_FALLBACK_FACTOR`), consumed at `crop-completion-harvest.ts:730-750` | source-verified | Whole-field only |
| Lien sale guard applies | `src/farmbench/engine/lender.ts#lienSaleGuard` called in `sell_spot` (`markets-tool-sell-spot.ts:229-250`) and `sell_product` (`markets.ts:926-935`) | source-verified | Confirmed |
| Straw sale settles from persisted truth | No sale channel for `straw-bedding`; `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` (`market-sale-paths.ts:245-253`) have no writer | source-verified | **Gap (WW-H04)** |
| Straw cannot be double-counted with grain | Straw is a separate lot `L-<order>-STRAW` (`crop-completion-harvest.ts:343-354`) | source-verified | Structurally separate; the once-stamp is unused |
| `specialtyCropEconomicsBand` is advisory | Used only in `get_crop_guide` (`observability.ts:1708`) and `profit-levers` (`src/farmbench/tools/registry/profit-levers.ts:46`), labelled `advisoryEconomics` | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, `sign_marketing_contract`.
2. Schema/registration/availability: markets/logistics domains; `sell_product` is livestock-gated (`src/farmbench/tools/registry.ts:717-760`).
3. Handler: `sellSpotToolEntries`, `marketChannelsToolEntries`, `marketsToolEntries`.
4. Engine mutation: `settledLotPriceCents` -> `sellSpotLot` (`src/farmbench/engine/markets.ts:851`) -> inventory decrement + `postLedgerEntry`.
5. Scheduler/Night: contract delivery window misses, forward settlement, wet/grade aging.
6. Observation: settlement ticket, refusal codes, quote.
7. Ledger/NAV: cash/crop sales and receivables; inventory NAV drops.
8. Invariants: ledger balanced; lot quantities non-negative.

## Source-verified specifics

- The elevator applies the catalog 16% severe gate, drying fee and scale shrink for winter wheat (`markets-tool-sell-spot.ts:487-545`); the winter-wheat drying fee and shrink rates are `null` in the catalog, so the elevator falls back to the published defaults and reports `unavailable` where no rate exists.
- A `sample` grade is always priced by the engine quote (`market-sale-paths.ts#settledLotPriceCents`), and the lot's booked value can only lower - never raise - the payable price above the grade-adjusted market price.
- Spot sale with `scheduleHaul: true` books the haul and returns `DELIVERY_SCHEDULED`, so the two paths agree.

## Gaps

- Wheat has no protein or DON-based grade/refusal; a Fusarium-damaged wheat lot is only downgraded via the timing grade, and its DON is never persisted (WW-M01).
- `direct_csa` is not a wheat channel.
- No straw outlet, and the straw once-stamp is dead code (WW-H04).
