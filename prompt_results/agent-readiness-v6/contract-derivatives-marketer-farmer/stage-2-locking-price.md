# Stage 2 — Locking price

**Status: source-supported at signing; downstream settlement defect F-01.**

Run identity: 365-day season; `seed` / `rulesetId` / opening scenario not exercised. All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | `sign_marketing_contract` (order 37, `M/A/E`, domain `markets`) and `price_hta` (order 38, `M/A/E`) each registered once. Exported schema admits `type`, `crop`, `buyer`, `qty`/`quantity`, `delivery_day`, `delivery_slot`, `basis`/`basisCentsPerUnit`, `floor`/`floorPriceCentsPerUnit`, `capacity`/`capacityBu`, `maxMoisture`/`max_moisture_pct`, `payment_day`, `signalRef`. | `src/farmbench/tools/registry/markets.ts` (orders 37, 38); exported schema via `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Reachable | Pass | No state gate beyond phase; buyer must be a catalog channel for the crop and an offered delivery slot. | `sign_marketing_contract` handler; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` |
| Executed | Pass | Handler validates and calls `signForwardContract` / `priceHtaContract`; success mutates `state.market.contracts` and (for basis/min-price/HTA lock) the ledger. | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `#priceHtaContract` |
| Effective | Pass | Price is engine-set from `marketPrice(market, marketCrop(crop))`, not caller `basePriceCentsPerUnit`; floor clamped to `offer ± 10%` (`FORWARD_TERM_BANDS.floorBandBps=1000`); basis clamped to ±50c (`basisMaxAbsCentsPerBu=50`); forward offer adds 450 bps. | `#forwardOfferPriceCents`, `FORWARD_PREMIUM_BPS=450`, `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` |
| Observable | Pass | Success payload echoes contract, `ignoredArgs`, applied basis/floor; `price_hta` returns the locked row; deadlines surface in `observe-alerts`. | `sign_marketing_contract`; `#priceHtaContract`; `observe-alerts.ts` |
| Settled/durable | Pass at signing | Contract added to `state.market.contracts`; monotonic id; invariant admits open contracts; fee postings use once-keys where needed. | `#signForwardContract`; `src/farmbench/engine/state/invariants.ts` contract block |

## Trace

- **Forward / deferred-pay / HTA / basis / min-price** (`sign_marketing_contract`):
  - Handler validates crop has a contract price profile (`catalog.crops`), buyer channel accepts the crop, delivery slot is `morning`/`afternoon` and offered by the channel, and rejects caller `price`/`priceCents`.
  - `signForwardContract` derives `spotPrice = marketPrice(...)`; `NO_MARKET_QUOTE` when absent. Forward price = `forwardOfferPriceCents(spot)`; HTA = spot until pricing; basis = spot with bounded spread; min-price = floor within band else offer.
  - Fee bands: basis lock `CONTRACT_FEE_BANDS.basisLock` (0–2 c/bu); minimum-price fee capped by `MIN_PRICE_FEE_BPS=150` on notional; both post from cash (`INSUFFICIENT_FUNDS` otherwise).
  - Contract id is state-scoped monotonic `FWD-<year>-<day>-<seq>` scanned over all contracts, so settled/removed ids are not reused.
  - Deferred-pay requires `paymentDay`; payment year rolls to next year when payment day ≤ delivery day, and payment day == delivery day is rejected.
  - `capacityBu` checked at signing; `maxMoisturePct` stored for settlement.
  - `deliverySlot` defaults to the channel's first slot; `deliveryDay` may point to next year (day < current day).
- **HTA pricing** (`price_hta`): one-shot (`htaPriced` guard); prices at current `marketPrice` (or bounded `adviceHtaDecision` when `signalRef` supplied); charges `htaLockFeeCentsPerBu` (midpoint of 2–4 c/bu); `INSUFFICIENT_FUNDS` if cash short; posts with ledger once-key `hta-lock-fee:<id>`.

## Defect affecting this loop

- **F-01 (Critical)** is in the *settlement* of contracts signed here: `settleDueForwardContracts` adds full-lot `moistureRejectedQuantity` without capping to the contract's remaining quantity, which can fail the forward-contract invariant when a `maxMoisturePct` contract faces wet lots totalling more than its quantity. See [findings-and-fixes.md](findings-and-fixes.md).

## Conclusion

Signing and HTA pricing are engine-priced, bounded and observable. No caller-supplied price becomes truth. The loop is only fully usable end-to-end once F-01 is fixed.

