# Stage 2 — Locking price

**Question:** can the agent sign engine-priced forward offers with premiums and HTA/basis/min-price variants, and are the published fee bands actually applied?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Forward contracts and collections`: `FORWARD_PREMIUM_BPS` sets the premium and `forwardOfferPriceCents` quotes offers; `MIN_PRICE_FEE_BPS` prices minimum-price terms; the calibrated Plan 29 fee bands (HTA locks/rolls/shortfalls, basis, min-price premium/service, deferred-pay storage) live in `CONTRACT_FEE_BANDS`. Prices must be engine-derived, never caller-asserted (`lat.md/enterprise-economics.md#Chains and sale paths`).

## What works now (seed 1, probes a/b/b2)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Engine-priced forward | `signForwardContract` `src/farmbench/engine/marketing-contracts.ts:164`; `forwardOfferPriceCents` `:148` | OK; corn spot 460 → contract price 481 = round(460 × 10450/10000). Tool rejects caller `price`/`priceCents` (`registry/markets.ts:862-880`) |
| HTA variant | `signForwardContract` `:303-310`, `:368-375` | OK; signed at spot 460, stored `type:'forward', pricingVariant:'hta'`, `htaPriced` set by `priceHtaContract` `:420` (probe b: re-priced to 462) |
| Basis variant | `signForwardContract` `:290-300`, `:386-388` | OK; requires integer `basisCentsPerUnit`, stores it; stored `pricingVariant:'basis'`; INV OK |
| Min-price variant | `signForwardContract` `:331-363` | OK; floor 480 honored, fee debited to `marketing`/credited `cash`, stored `pricingVariant:'min_price'`; INV OK (probe b2) |
| Deferred-pay variant | `signForwardContract` `:188-191`, `:393-399` | OK; `paymentDay` after delivery accepted, `receivableCents:0` seeded; INV OK (probe b2) |
| Variant invariant compatibility | `src/farmbench/engine/markets.ts:62-64` (`contractPricingType`), `src/farmbench/engine/state/invariants.ts:1045-1063` | OK; every variant stored with `type:'forward'` so the contract invariant accepts it. Sign + tick → `INV OK` for all four (CDM-01, High FIXED) |
| No caller price mint | `registry/markets.ts:862-880`, `marketing-contracts.ts:301-317` | OK; caller price keys rejected and notional range-checked (CDM-03, High FIXED) |

## What is broken or missing now

- **CDM-12 (Medium, NEW): the calibrated `CONTRACT_FEE_BANDS` helpers are almost entirely dead.** Of the helpers in `src/farmbench/engine/calibrated-finance.ts:48-108`, only `htaRollFeeCentsPerBu` has a live caller (`marketing-contracts.ts:4`, used as `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`). `htaLockFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, `basisLockFeeCentsPerBu`, `minimumPricePremiumCentsPerBu`, `minimumPriceServiceFeeCentsPerBu` and `deferredPayStorageFeeCents` have **zero** callers in `src/`. Instead:
  - Min-price signing charges `MIN_PRICE_FEE_BPS = 150` of notional (`marketing-contracts.ts:38`, `:331-338`). At a 480¢ floor that is 7.2¢/bu, well below the calibrated 15–30¢/bu premium plus 4¢/bu service band (`calibrated-finance.ts:42-43`, `:80-89`).
  - The roll default is the calibrated 4¢/bu midpoint (correct, `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`), but cancellation defaults to a 0¢ fee (`advanced-systems.ts:1036`) even though the 10–15¢/bu shortfall-cancellation band exists.
  - Deferred-pay storage (`deferredPayStorageFeeCents`, 5¢/bu/month) is never charged on the deferred-pay settlement path (`marketing-contracts.ts:483-555`).
  - The shortfall adder uses the fixed `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`marketing-contracts.ts:35`, `:816-823`), which happens to sit at the top of the 10–15¢ band but is not wired to the helper.

## Exact fixes

1. Wire `minimumPricePremiumCentsPerBu()` + `minimumPriceServiceFeeCentsPerBu()` into `signForwardContract` (`marketing-contracts.ts:331-338`) in place of `MIN_PRICE_FEE_BPS`, so a 10 bu min-price contract at a 480¢ floor charges the published 19–34¢/bu, not 7.2¢/bu.
2. Default `cancel_forward_contract`'s `cancelFeeCents` (`advanced-systems.ts:1036`) to `htaShortfallCancellationFeeCentsPerBu() * remaining`, and charge `deferredPayStorageFeeCents()` on the deferred-pay payment settlement (`marketing-contracts.ts:496-532`).
3. Either call `htaLockFeeCentsPerBu()`/`basisLockFeeCentsPerBu()` at signing or remove the dead helpers and update `lat.md/marketing-channels.md#Forward contracts and collections` so the docs stop advertising bands the engine does not apply. Keep `pricingVariant` and the caller-price rejection (CDM-01/CDM-03) intact.
