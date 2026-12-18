# Stage 2 - Locking price

**Persona intent.** Sign engine-priced forward, deferred-pay, HTA, basis and minimum-price
contracts, and price an open HTA later, without a caller price, basis, floor or fee becoming the
payable price.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Not functional.** The engine path is largely honest about caller economics, but
the exported provider schema cannot express the contract at all (no buyer, quantity or type), and
delivery settlement can write state the invariant hub rejects. Fee bands for HTA/basis locks are
advertised but never charged.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sign forward | `sign_marketing_contract`, `action=sign_contract`, phase `M/A/E` | `marketsToolEntries`, order 37, domain `markets`; no prerequisite | validates catalog crop and channel, rejects caller `price`/`priceCents`, resolves slots, optional basis `signalRef` | `signForwardContract` appends `ForwardMarketingContract` | `settleDueForwardContracts` in the markets system each phase | `market.contracts`; invariant `assertMarket` (`invariants.ts:1752`) | `get_contract_terms`, `get_market_prices`, deadline `contract_delivery:<id>` in `get_upcoming_obligations` | no cash at sign (except min-price fee) | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` line 437; `src/farmbench/engine/marketing-contracts.ts#signForwardContract` line 411 | source-verified |
| Forward price | same | same | passes catalog `base_price.amount_cents` as `basePriceCentsPerUnit` | `forwardOfferPriceCents(spot)` = spot × (1 + 450 bps) | n/a | stored `priceCentsPerUnit` | result carries price | settlement pays stored price × standing × grade | `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents` line 395; `FORWARD_PREMIUM_BPS` line 135 | source-verified |
| Deferred pay | same, `type=deferred_pay` | same | requires `paymentDay`; rejects `paymentDay === deliveryDay` | stores `paymentYearIndex`, `paymentDay`, `receivableCents: 0` | `settleDueForwardContracts` evening branch pays receivable | invariant `deferredTermsInvalid` (`invariants.ts:1763`) requires payment strictly after delivery | deadline from `contract_delivery` | delivery posts to `receivables`; payment posts cash/marketing | `src/farmbench/engine/marketing-contracts.ts#signForwardContract` lines 520-531, 685-691 | source-verified |
| HTA | same, `type=hta` | same | stored `type: 'forward'` + `pricingVariant: 'hta'` | sign stores current spot; `price_hta` later locks delivery-day quote | `settleDueForwardContracts` floats unpriced HTA to delivery spot | invariant treats it as forward (no payment fields) | `get_contract_terms` | unpriced settles at delivery spot, priced at locked price | `src/farmbench/engine/markets.ts#contractPricingType` line 248; `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` line 726 | source-verified |
| Price HTA | `price_hta`, phase `M/A/E` | `marketsToolEntries`, order 38 | resolves contract, refuses non-HTA / non-open / already priced; optional HTA advice via `adviceHtaDecision`; rejects wrong-crop advice | sets `htaPriced: true` and `priceCentsPerUnit = appliedValue ?? spot` | none | one-shot by `htaPriced` | result echoes `appliedValue` | no fee posted | `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` line 726; `src/farmbench/tools/registry/markets.ts#price_hta` line 681 | source-verified |
| Basis | same, `type=basis` | same | requires integer `basisCentsPerUnit` or a fresh basis `signalRef` (never both) | clamps basis to ±`FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` (50c) and reports `ignoredArgs` | settlement uses `deliverySpot + basis` | stored `basisCentsPerUnit` | `appliedBasisCentsPerUnit` in result | price is spot at sign, basis settles at delivery | `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` line 55; `marketing-contracts.ts` lines 592-599 | source-verified |
| Min price | same, `type=min_price` | same | caller floor clamped to ±1,000 bps of the offer; fee `min(premium+service, 150 bps)` charged at sign | posts marketing debit / cash credit for fee | settlement takes `max(floor, deliverySpot)` | fee is cash, stored floor | `appliedFloorCentsPerUnit`, `minPriceFeeBps` | fee at sign; floor at delivery | `src/farmbench/engine/marketing-contracts.ts#signForwardContract` lines 565-591, 623-655; `MIN_PRICE_FEE_BPS` line 140 | source-verified |
| Basis signal | same | same | `adviceBasisLockDecision` before any state change; stale/forged/wrong-topic/wrong-crop rejected | basis value is accuracy-weighted and contract-bounded | n/a | no state on rejection | `basisSignalAccuracy`, `basisSignalCapBps` | same as basis | `src/farmbench/engine/market-advice.ts#adviceBasisLockDecision`; `markets.ts` lines 549-586 | source-verified |
| Buyer capacity | `capacityBu` argument | handler-read; **absent from provider schema** | refuses quantity over capacity | stored `capacityBu` | n/a | optional field | result | none | `marketing-contracts.ts` lines 447-471 | source-verified |
| Moisture spec | `maxMoisturePct` argument | handler-read; **absent from provider schema** | accepts 0..100 | stored `maxMoisturePct` | settlement excuses rejected bushels | optional field | result | loss (see CDM-06) | `marketing-contracts.ts` lines 472-484, 1218-1225 | source-verified |
| Delivery slot | `delivery_slot` / `deliverySlot` | provider schema carries `delivery_slot` | tool accepts only morning/afternoon and only a catalog slot | stored `deliverySlot` | settlement fires in that phase | invariant accepts morning/afternoon/evening | deadline | cash at delivery | `markets.ts` lines 477-503 | source-verified |
| Duplicate contract ids | engine id `FWD-<year>-<day>-<n>` | n/a | sequence is `contracts.length + 1` | contracts are never removed from `market.contracts` (only rewritten), so the id is unique in practice | n/a | invariant rejects duplicate ids (`invariants.ts:1783`) | n/a | n/a | `marketing-contracts.ts` lines 657-659 | source-verified |

## Trace details

1. **Pricing is engine-owned.** `signForwardContract` requires a positive engine `spotPrice` for the
   crop; a caller `basePriceCentsPerUnit` cannot substitute for a missing quote (`NO_MARKET_QUOTE`).
   Forward uses the 4.5% premium offer, HTA/basis/min-price use the engine spot, basis adds only a
   clamped spread at settlement, min-price takes the better of the clamped floor and delivery spot.
   `price_hta` locks the delivery-day engine quote and is one-shot (`htaPriced`).
2. **Caller terms are clamped or refused.** Floor is clamped into ±10% of the offer and reported in
   `ignoredArgs`; basis is clamped to ±50c and reported; min-price fee is capped at 150 bps; roll and
   cancel fee overrides are accepted only inside the published band (`contractRollOutcome`,
   `contractCancelOutcome`). `price`/`priceCents` are rejected outright.
3. **The provider surface cannot express the contract.** The generated schema for
   `sign_marketing_contract` is `fallbackInputSchema` narrowed by `mutationToolArgKeys`
   (`src/farmbench/tools/registry.ts:392-465`). `MARKETING_CONTRACT_HANDLER_ARG_KEYS` adds only
   `signalRef` (`input-schema-fallbacks.ts:259-263`), and the raw per-tool table's `buyer`,
   `quantity`, `qty`, `type`, `paymentDay`, `maxMoisturePct`, `capacityBu` are all dropped because
   their words do not occur in the description. The exported schema still carries `basis`,
   `basisCentsPerUnit`, `floor`, `floorPriceCentsPerUnit`, `delivery_day`, `delivery_slot`, `crop`,
   `unit`, `contract_id` and `feeCentsPerUnit`. A schema-conforming call therefore has no way to name
   a buyer or a quantity: the handler defaults to quantity 0 and buyer `''` and returns
   `VALIDATION_ERROR`. Dispatch validation is broader (`validationSchemaFor(domain, true)` over the
   whole `VALIDATION_ARG_KEYS` union), which is why scripted/direct callers still work and the gap is
   invisible to them.
4. **Delivery settlement posts once but can corrupt state.** At the delivery slot,
   `settleDueForwardContracts` sells matching lots, applies standing and grade, books drying and
   scale shrink, and writes status. If any lot is wet enough for elevator shrink (or exceeds a
   contract moisture spec), the written `deliveredQuantity`/`shortfallQuantity` no longer satisfy the
   invariant's reconciliation. See CDM-01.
5. **Fees.** `contractFeeBandMenu()` publishes HTA lock, HTA roll, HTA shortfall, basis lock,
   min-price premium and min-price service. Only the min-price fee is ever posted by the sign path;
   the HTA and basis lock fees have no posting caller (CDM-15).

## Findings

- **CDM-01 (Critical):** forward settlement can produce invariant-invalid contract state.
- **CDM-02 (Critical):** provider schema for `sign_marketing_contract` omits load-bearing arguments.
- **CDM-06 (Medium):** `maxMoisturePct` is a caller quality spec with no engine bound.
- **CDM-15 (Low):** advertised HTA/basis lock fees are never charged.

## Not established

- Whether a 365-day run can profit from this rail: requires an authorized run (stage 7).
- Whether the catalog delivery slots leave enough receiving capacity for a full contract: the
  elevator queue path exists, but source alone cannot prove a fixed-seed run.
