# Stage 10 — Sale economics by quality grade (`sunflower`)

**Stage verdict: Partially functional.** The spot sale settles the lot in
pounds at an engine-derived price with grade/standing/delivery/lien gates;
specialty-oil pricing and bushel-denominated moisture economics are absent.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Spot 25¢/lb, channels spot/co-op/direct/CSA/food-hub | `sunflower.json:64-68`; `markets.json:5-101` (sunflower in spot, direct_local, direct_csa, food_hub; **not** coop_contract at `:35`) | source-verified | Exposed | partial — SF-13 |
| Specialty oil contract quality gates + spread | no sunflower entry in `specialty-contracts.ts:584-693` `SPECIALTY_PROGRAMME_TERMS`; `specialtyCropEconomicsBand` (`crop-quality.ts:675`) has no caller | source-verified | Reachable | **fail — SF-04** |
| `settledLotPriceCents` from persisted truth | `market-sale-paths.ts:108-182`; called at `markets.ts:623-640` `spotQuoteForLot` and `markets-tool-sell-spot.ts:397-432` | source-verified | Effective | pass |
| Caller price cannot mint | `markets-tool-sell-spot.ts:123-135` `CALLER_PRICING_IGNORED`; price from `counterpartySalePriceCents` (`market-system.ts:930-939`) or catalog fallback (`:150-151`); cap at 2× authoritative quote (`markets.ts:698-705`) | source-verified | Settled | pass |
| Buyer standing / reputation moves price | `buyer-standing.ts:42` `getBuyerStanding`; `market-sale-paths.ts:122-136` `applyCounterpartyTerms` via `reputationPriceMultiplier`; `market-system.ts:939` | source-verified | Effective | pass |
| Lower grade / wetter lot earns less | grade haircut `market-sale-paths.ts:22-54` and lot value cap `:162-167`; wet-loss at harvest `crop-completion.ts:838-872`; but elevator moisture dockage/shrink skip lb lots (`markets-tool-sell-spot.ts:331,358`) | source-verified | Effective | partial — SF-02 |
| Freight / shrink / moisture dockage / liens / collections | freight `rankHaulDestinations` `tools/registry/logistics.ts`; lien `lender.ts:562` `lienSaleGuard` at `markets-tool-sell-spot.ts:111` and `markets.ts:117/490/620`; collections `marketing-contracts.ts#settleDueCollections`; shrink/dockage unit-gated (SF-02) | source-verified | Settled | partial |
| `sell_spot scheduleHaul:true` agrees with `sell_product` redirect | `markets-tool-sell-spot.ts:241-265` `scheduleHaulBooking`; `market-sale-redirect.ts:33` `redirect:['sell_spot','sell_direct']` for crop products (`lat.md/tool-catalog.md:29`) | source-verified | Reachable | pass |
| `buildSettlementTicket` / elevator ticket | `elevator.ts:755` used in advisory `tools/registry/logistics.ts:561`; live spot settlement uses `sellSpotLot` (`markets.ts:654+`) | source-verified | Effective | pass (advisory ticket) |
| Every outlet applies gates | spot (`markets-tool-sell-spot.ts`), markets tools (`registry/markets.ts:117,490,620`), channels (`market-channels.ts:315,490`), specialty (`markets-specialty.ts`), direct (`direct-channels.ts#directSalePriceCents`). Lien/standing applied across; unit-gated moisture economics applied to none for sunflower | source-verified | Effective | partial — SF-02/SF-04 |
| 2,200 lb × 25¢ settles as pounds × cents | `catalog/economics.ts:74-79` unit match; `crop-completion.ts:658/1183`; `settledLotPriceCents` uses lot `valueCents/quantity` (25¢/lb) as the binding cap against the 2,000¢ market quote — no bushel conversion | source-verified | Settled | pass |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` — domain `markets`,
  generated fallback schema; args `crop`/`productId`, `lotId|lot_id`,
  `quantity`/`qty`, `scheduleHaul`, `enforceDelivery`, `destination|dest|buyer`;
  caller price keys are explicitly detected and rejected
  (`markets-tool-sell-spot.ts:123-135`). `sell_product` for a crop returns a
  validation rejection with `redirect:['sell_spot','sell_direct']`
  (`market-sale-redirect.ts:33`). `sign_specialty_contract`,
  `settle_specialty_contract`, `get_specialty_terms`
  (`markets-specialty.ts:353,762,716`); `sell_direct`/`sell_via_channel`
  (`market-channels.ts`); `claim_from_contract`, `settle_elevator`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`. Specialty tools are registered but no
  sunflower programme exists in their authority table (SF-04).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169/1387`;
  markets domain is in `DRY_RUN_DOMAINS` (`registry.ts:198-209`) so `dry_run`
  is admitted and previews run on cloned state.
- **invokeTool → handler.** `dispatcher.ts:798/881`; `sell_spot` handler
  `markets-tool-sell-spot.ts` → quote (`:142-158`, `:397-432`),
  delivery (`:241-265`), lien (`:111`), `sellSpotLot`
  (`markets.ts:654-733`) → `consumeInventoryQuantity` (`:719`) and ledger
  posting (`:721-733`).
- **Engine mutation.** Inventory lot quantity decremented once; cash or
  receivables debited; drying fee subtracted; scale shrink applied; grade and
  reputation terms applied through `settledLotPriceCents`; `isBankrupt`
  gates sales in dispatcher.
- **Scheduler / Night caller.** `finance-system.ts#createFinanceSystem`
  night passes post collections (`marketing-contracts.ts#settleDueCollections`),
  market rhythm/queue settle at Night (`market-system.ts:254-262`);
  `tick.ts#runTick`.
- **Persisted state + invariants.** `FinanceState.cashCents`, ledger balanced
  postings, `inventory` lot consumption, `market.contracts`,
  `buyerStanding`, `scheduled` receivables; `state/invariants.ts` enforces
  ledger cash = `finance.cashCents`, safe-integer sale quantities
  (`core/money.ts#assertNonNegativeInteger`, `remediation-state.md:15`),
  and deferred-contract status rules.
- **Observation / alert.** `quote_sale`/`get_observation` project
  `SpotLotQuote` (`markets.ts:568-578`) and storage/moisture views
  (`observe-views.ts:354-400`); rejection codes are specific
  (`ELEVATOR_REJECTED`, `DELIVERY_REQUIRED`, `CALLER_PRICING_IGNORED`,
  `SALE_REQUIRES_LIEN_RELEASE`) and non-destructive.
- **Ledger / NAV settlement.** `sellSpotLot` posts `cash`/`receivables` debit
  and `crop_sales` credit (`markets.ts:721-733`); `scoreFarmRun`
  (`scoring.ts`) reads cash/receivables/inventory; `terminalSettlementPayout`
  only on forced-liquidation basis.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-04 (High):** no sunflower oil programme => no IP premium, no oil/free
  fatty-acid gate, no approved SKU, no price spread for this crop.
- **SF-02 / SF-13 (as listed):** wet-lot economics bypass and co-op channel
  exclusion are source-verified unit/data gaps.
