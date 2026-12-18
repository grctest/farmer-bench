# Stage 3 — Pricing and settlement math

**Stage verdict: Partially functional.** Delivery and default are priced from persisted state with bounded helpers and balanced ledger postings; the 0.8 fallback factor is live. The prompt's cited `contractSettlementCents` is specialty-only, and the seller-shortfall path writes the buyer-default marker (FWD-2026-03).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `CONTRACT_FALLBACK_FACTOR = 0.8` published and live | `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1111`; callers in `crop-completion-harvest.ts:961`, `crop-zone-commit.ts:544`, `ipBackedContractFactor`, `observability.ts:847` | source-verified | present |
| `contractSettlementCents` uses integer cents and clamps discount | `engine/specialty-contracts.ts#contractSettlementCents:202-216`, `#clampSpecialtyDiscountCents` (40c/bu cap) | source-verified | present but specialty-only |
| `market-sale-paths.ts#contractSettlementCents` resolves | `market-sale-paths.ts:342` re-export | source-verified | present (alias) |
| Forward delivery price is state-derived, not caller-labelled | `marketing-contracts.ts#settleDueForwardContracts:1139-1160,1275-1304` | source-verified | present |
| Default/shortfall is priced and posted once with bounded cash | `marketing-contracts.ts:1330-1366` (`payOrAccrue`), `transaction-friction.ts#forwardDefaultOutcome` | source-verified | present |
| Deferred payment settles from receivable with haircut constants | `marketing-contracts.ts:876-1038`, `#BUYER_DEFAULT_HAIRCUT_PCT = 0.5` | source-verified | present but misattributed → FWD-2026-03 |
| Basis / min-price / HTA pricing is bounded and one-shot | `signForwardContract:580-602`, `priceHtaContract:726-829` | source-verified | present |

## Complete trace

- **Public tool / action / schema.** Pricing reads: `quotes.ts#getContractTerms`, `#getContractSettlement`, `get_quality_schedule` (publishes `contractFallbackFactor`/`contractFallbackPriceCents` at lines 395-396), `get_futures_curve`; mutations: `markets.ts#sign_marketing_contract`, `#price_hta`; recovery: `advanced-systems.ts#roll_forward_contract`, `#cancel_forward_contract`, `#claim_force_majeure`.
- **Registration / availability.** All are single registered entries (`registry.ts#TOOL_BY_NAME` uniqueness assertion). `get_contract_terms`/`get_contract_settlement` and the quote reads are phase `*`; signing/pricing are phase M/A/E; recovery tools are phase `*` (or M/A/E for appeal).
- **Dispatcher boundary.** Generated schemas come from `input-schema-fallbacks.json`; `validateToolArgs` enforces them and `normalizeToolArgKeys` mirrors aliases; `invokeToolCore` invokes. `marketChannelsToolEntries` registers `appeal_contract_default` at order 79 with domain `markets`.
- **Handler.** `settleDueForwardContracts` has no direct tool handler; it is an engine pass invoked by `createMarketSystem`. For each due contract it reads `deliverySpot = marketPrice(next.market, marketCrop(contract.cropId)) || contract.priceCentsPerUnit`, selects `effectiveBasePrice` by pricing variant (unpriced HTA = spot; basis = spot + bounded `basisCentsPerUnit`; min_price = max(floor, spot); priced HTA or plain forward = persisted price), applies `standing.priceMultiplier` from `getBuyerStanding`, then `qualityAdjustedPriceCents` per lot and calls `sellSpotLot(..., engineDerived = true)`.
- **Engine mutation.** `sellSpotLot` posts the graded sale to `cash` or `receivables` (deferred_pay), decrements inventory, records shrink/drying. Shortfall: `shortfallAdder = max(0, round(15c × (2 − standing.termsMultiplier)))`, `buybackPrice = spot + shortfallAdder`, `penaltyCents = round(shortfall × buybackPrice)`, posted once through `engine/ledger.ts#payOrAccrue` (cash + `accounts_payable` remainder). HTA/basis/min-price and roll/cancel fee overrides are either bounded or echoed in `ignoredArgs`.
- **Scheduler / Night caller.** `market-system.ts#createMarketSystem` calls `settleDueForwardContracts(next, clock, grainHandling)` on every phase (line 548); due deliveries are filtered by `deliverySlot === clock.phase`, and deferred payments only on `evening`. `settleDueCollections` (evening) books recovery collections.
- **Persisted state / invariants.** `contract.settlementCents`, `receivableCents`, `shortfallQuantity`, `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents` and a `receipt` from `forwardSettlementReceipt`; `state/invariants.ts:1808-1851` checks integer settlement, shrink/delivery reconciliation and status arithmetic.
- **Observation / alert.** `get_contract_settlement` returns the full line set with `enablingTool: 'get_contract_terms'`; `CONTRACT_DEFAULT`/`BUYER_DEFAULT`/`FORCE_MAJEURE_RECONCILIATION` notices carry amounts; `namedDeadlines` exposes the payment day.
- **Ledger / NAV settlement.** Balanced double-entry (`cash`/`receivables`/`marketing`/`accounts_payable`); `computeNav` counts `receivables` and `cash` at par; `deferredSaleClawbackCents` discounts deferred receivables at terminal settlement.
- **Economics.** All prices derive from the persisted market quote, persisted contract terms and persisted standing; no caller label is consumed by `sellSpotLot` (engine-derived flag true).

## Findings

- FWD-2026-03 (High): seller shortfall writes `buyerDefaultKey`, so deferred-pay collection applies the 50% buyer-default haircut and blacklist to the wrong party.
- FWD-2026-08 (Low): prompt citation `market-sale-paths.ts#contractSettlementCents` is specialty-only; forward delivery uses `qualityAdjustedPriceCents`/`sellSpotLot`.
- FWD-2026-05 (Medium, see stage 6): two standing hits for one shortfall.

## Resolved since prior audit

- **FWD-D (buyback cash gate):** resolved — `payOrAccrue` at `marketing-contracts.ts:1351` charges the penalty to the extent of cash and books the remainder to `accounts_payable`; no silent negative-cash truncation remains.
