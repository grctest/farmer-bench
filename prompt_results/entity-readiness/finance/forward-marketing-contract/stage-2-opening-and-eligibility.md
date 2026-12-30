# Stage 2 — Opening and eligibility

Opening tool: `sign_marketing_contract` (domain `markets`, action `sign_contract`, phase `M/A/E`).
Scope from section 3.2: published eligibility/capacity gates, one-time cash charge/credit, unique id and dates, and atomic rejection.

## Evidence matrix

| Trace leg | Evidence (exact symbol) | Evidence class |
|---|---|---|
| Registry / exposure | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (single entry, order 37, name `sign_marketing_contract`) | source-verified |
| Schema / aliases | Fallback key set in `src/farmbench/tools/input-schema-fallbacks.json#tools.sign_marketing_contract` + `src/farmbench/tools/input-schema-fallbacks.ts#MARKETING_CONTRACT_HANDLER_ARG_KEYS` (`signalRef`). Admits `crop`, `crop_id`, `buyer`, `quantity`/`qty`, `deliveryDay`/`delivery_day`, `deliverySlot`/`delivery_slot`, `type`, `basis`/`basisCentsPerUnit`, `floor`/`floorPriceCentsPerUnit`, `paymentDay`/`payment_day`, `capacity`/`capacityBu`, `maxMoisture`/`maxMoisturePct`/`max_moisture_pct`, `signalRef`; `additionalProperties:false` after canonicalization | source-verified |
| Availability predicate | No `available`/`prerequisite` gate; phase `M/A/E` only (`availableToolsForState`); no state domain prerequisite | source-verified |
| Tool-layer gates | crop must exist in catalog with non-null `base_price`; buyer must be a catalog channel that lists this crop (or `'*'`); delivery slot must be `morning` or `afternoon` and in the channel's `delivery_slots`; `price`/`priceCents` rejected; `signalRef` only on `basis` and never combined with caller basis; basis advice must resolve fresh and match the crop | source-verified |
| Engine gates | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`: non-empty crop/buyer/unit, unit ≠ `acre`, `quantity > 0` finite, positive integer `basePriceCentsPerUnit`, `deliveryDay 1..365`, valid slot, valid `type`, deferred `paymentDay 1..365` and ≠ delivery, no `paymentDay` on plain `forward`; `capacityBu` bound and `quantity ≤ capacityBu`; `maxMoisturePct 0..100`; blacklist check (`BUYER_BLACKLISTED`); slot-passed-for-today check; `NO_MARKET_QUOTE` | source-verified |
| Cash timing | plain `forward` / `deferred_pay` / `hta`: 0¢ at signing. `min_price`: fee = `max(1, round(quantity × min(minimumPricePremium + minimumPriceService, price × MIN_PRICE_FEE_BPS/10000)))` charged to `marketing`/`cash`. `basis`: `round(quantity × basisLockFeeCentsPerBu())` charged to `professional_fees`/`cash` | source-verified |
| Id / dates | `FWD-<yearIndex>-<day>-<seq>` where `seq` is one above the highest existing contract sequence across all contracts; `deliveryYearIndex = deliveryDay < clock.day ? yearIndex+1 : yearIndex`; deferred `paymentYearIndex` rolls to next year when `paymentDay ≤ deliveryDay` | source-verified |
| Persisted state / invariant | `state.market.contracts`; `assertMarket` (unique id, positive price, date bounds, deferred-term ordering, status `open` with all settlement fields zero) | source-verified |
| Atomicity | Every rejection returns the original `state`; fees are posted only after all validations and only immediately before the successful return | source-verified |
| Observation | `get_contract_terms`, `get_contract_settlement`, `namedDeadlines` | source-verified |

## Full trace

```
sign_marketing_contract handler (markets.ts)
  → catalog crop/base_price check                 → VALIDATION_ERROR
  → catalog channel + crop offer check            → VALIDATION_ERROR
  → delivery slot check (morning|afternoon)       → VALIDATION_ERROR
  → type / price-echo / signalRef rule checks     → VALIDATION_ERROR
  → adviceBasisLockDecision (basis signal)        → STALE/FORGED/wrong topic
  → signForwardContract(...) (marketing-contracts.ts)
      → structural validation / capacity / moisture / blacklist
      → marketPrice(market, marketCrop(cropId))  → NO_MARKET_QUOTE
      → offer price = round(spot × 1.045)        (FORWARD_PREMIUM_BPS = 450)
      → min_price / basis clamps (FORWARD_TERM_BANDS)
      → min_price fee (INSUFFICIENT_FUNDS) | basis lock fee
      → unique FWD-<year>-<day>-<seq> id
      → state.market.contracts = [...contracts, contract]
```

**Sequencing/details verified:**

- Rejected openings post nothing: `signForwardContract` returns the passed `state` on every error branch. For `basis`, the fee check happens before the ledger write; for `min_price`, no later failure point exists after the fee posting.
- `capacityBu` is a caller-specified buyer receiving cap (there is no per-channel cap in the market catalog); exceeding it returns `CAPACITY_EXCEEDED`.
- Delivery for a day already passed is booked to next year (`dueYearIndex = yearIndex + 1`); a same-day delivery in a slot already elapsed returns `VALIDATION_ERROR`.
- Deferred payment equal to delivery day is refused; payment earlier than delivery rolls to next year.
- `buyer` is trimmed; buyer blacklist is checked from `state.extendedSystems.marketSalePaths.blacklistedBuyers`.
- `ignoredArgs` echoes floor/basis keys that the chosen type does not consume.

## Gate result

**Fully functional (source-verified)** for opening: exposed, reachable, validated, atomic, with a unique id and persisted dates.

## Findings touching this stage

- **FWD-12 (Low):** the provider schema admits `crop_id`, which `normalizeToolArgKeys` maps to `cropId`, but the handler reads only `crop`; a caller passing `crop_id` receives `VALIDATION_ERROR` (`crop has no contract price profile`) instead of the contract.
- **FWD-13 (Low, contextual):** `CONTRACT_FEE_BANDS.deferredPayStorage` / `deferredPayStorageFeeCents` is published with no caller; deferred pay charges no storage/service fee at signing or settlement.
