# Stage 1 — Identity and terms

Instrument: **forward contract** (Forward, a forward/deferred/HTA/basis/min-price sale contract).
Scope from section 3.1: catalog-/state-derived terms, statuses `open | pending_payment | settled | defaulted`, and a `get_contract_terms` readout whose values come from state, never a caller label.

## Evidence matrix

| Trace leg | Evidence (exact symbol) | Evidence class |
|---|---|---|
| State shape | `src/farmbench/engine/markets.ts#ForwardMarketingContract`; `#ForwardMarketingContractStatus`; `#ForwardMarketingContractType`; `#contractPricingType` | source-verified |
| Status set | `ForwardMarketingContractStatus` = `open`, `pending_payment`, `settled`, `defaulted`, `relieved`, `cancelled`. The prompt's four states are the core set; the two excused states are admitted by `src/farmbench/engine/state/invariants.ts#assertMarket` only in a closed zero-money form | source-verified |
| Terms carried on state | `id`, `type` (`forward`, `deferred_pay`, `hta`, `basis`, `min_price`), `pricingVariant`, `cropId`, `buyer`, `quantity`, `unit`, `priceCentsPerUnit`, `deliveryYearIndex`, `deliveryDay`, `deliverySlot`, `paymentYearIndex`, `paymentDay`, `status`, `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `moistureRejectedQuantity`, `dryingFeeCents`, `receivableCents`, `shortfallQuantity`, `settlementCents`, `basisCentsPerUnit`, `htaPriced`, `capacityBu`, `maxMoisturePct` | source-verified |
| Exposed readout | `src/farmbench/tools/registry/quotes.ts#getContractTerms` (`get_contract_terms`, domain `markets`, action `get_contract_terms`, phase `*`, `readOnly: true`; entry is inside `quotesToolEntries`) | source-verified |
| Schema/admission | Generated fallback schema from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` / `COMMON_TOOL_ARG_KEYS` (includes `contractId` and `contract_id`, canonicalised by `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`); no state `available` predicate; phase `*` means `availableToolsForState` returns it in every phase | source-verified |
| Handler reads | `contractId = stringArgAny(input, 'contractId', 'contract_id')`; `contracts = state.market.contracts` filtered by id or all | source-verified |
| State-derived quote | row `spotCents = marketPrice(market, contract.cropId)`; `offerCents = forwardOfferPriceCents(spotCents)`; `feeBands = contractFeeBandMenu()`; top-level `claim = forceMajeureClaimStatus({...state.forceMajeure...})` | source-verified |
| Persisted state & invariant | `state.market.contracts`; duplicate ids, positive price, valid date/slot, deferred-term ordering, status/quantity reconciliation enforced by `src/farmbench/engine/state/invariants.ts#assertMarket` | source-verified |
| Observation / alerts | `get_contract_terms` (explicit read) and `namedDeadlines` (see Stage 7); `get_contract_settlement` (`quotes.ts#getContractSettlement`) | source-verified |
| Ledger / NAV | No posting at identity time; a contract is not a ledger balance until delivery/payment (Stage 3) | source-verified |

## Full trace

1. **Creation shape.** `src/farmbench/engine/marketing-contracts.ts#signForwardContract` constructs a `ForwardMarketingContract`, stores `storedType` as `'forward'` for HTA/basis/min-price variants and keeps the variant in `pricingVariant`, so the invariant's `contract.type` check holds. Status starts `'open'`, all settlement counters zero, `settlementCents: null`.
2. **Terms are state-derived.** `signForwardContract` computes the forward offer from the live market quote: `forwardOfferPriceCents(marketPrice(market, marketCrop(cropId)))` with `FORWARD_PREMIUM_BPS = 450`. The caller's `basePriceCentsPerUnit` is used only to check that a market quote exists (`NO_MARKET_QUOTE`). A caller-supplied `price` / `priceCents` is rejected by the `sign_marketing_contract` handler.
3. **Bounded caller terms.** `basisCentsPerUnit` is clamped to ±`FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` (50¢/bu); `floorPriceCentsPerUnit` is clamped to the offer ±`FORWARD_TERM_BANDS.floorBandBps` (1000 bps); an out-of-band value is reported in `ignoredArgs`.
4. **Readout.** `get_contract_terms` spreads the persisted contract (so status, quantities, dates, basis/floor/variant, capacity and moisture spec are state-derived) and adds live `spotCents`, `offerCents`, published `feeBands` and the force-majeure `claim`. It does **not** accept, read or price any caller-supplied rate/price/premium/deadline.
5. **Historical caveats re-checked.**
   - FWD-01 (term readout priced every row off corn): **not present**. The row calls `marketPrice(market, contract.cropId)`, and `markets.ts#marketPrice` routes through `marketCrop` (so `corn_early → corn`, `winter_wheat → wheat`; all other crops look up their own key).
   - FWD-02 (force-majeure readout caller-labelled): **not present**. `get_contract_terms` and `get_force_majeure` read `state.forceMajeure`; caller-supplied `filed`/`tick` booleans are echoed in `ignoredArgs` and ignored.
   - FWD-03 (next-year delivery missing from deadline wall): **not present**; `namedDeadlines` uses `contract.deliveryYearIndex` (Stage 4/7).

## Gate result

**Fully functional (source-verified).** One registry entry for `get_contract_terms`; status and term fields are state-derived; no caller-supplied price/premium/rate can reach the contract; `contractPricingType` keeps variant semantics consistent.

## Notes / residual risk

- The contract record stores delivery and payment dates but no signing timestamp; audit can still use the monotonic `FWD-<year>-<day>-<seq>` id.
- `get_contract_terms` computes `offerCents` with `forwardOfferPriceCents`, which throws if the live quote is 0. Contracts cannot be created without a quote (`NO_MARKET_QUOTE`), and prices are floored at 1, so this is unreachable in normal state.
