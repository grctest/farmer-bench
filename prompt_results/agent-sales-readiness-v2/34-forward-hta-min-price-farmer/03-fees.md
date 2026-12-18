# Stage 3 — Fees

Question: are `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` actually charged rather than
displayed, and do the published fee bands reach cash?

## What the docs promise

- `lat.md/marketing-channels.md`: `FORWARD_PREMIUM_BPS` sets the premium and
  `forwardOfferPriceCents` quotes offers; `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` and
  `MIN_PRICE_FEE_BPS` price shortfall and cap minimum-price signing fees; calibrated fee bands for
  HTA locks/rolls/shortfalls, basis, minimum-price and deferred-pay storage live in
  `CONTRACT_FEE_BANDS`.

## What is real (runtime-probed, seed 1)

Cash before the four signings was `10,000,000c`; after forward + HTA + basis + min_price it was
`9,999,250c` — a delta of exactly **750c**. That is the min-price fee only:
`min(minimumPricePremium(22.5) + minimumPriceService(4), floor 500 × MIN_PRICE_FEE_BPS 150/10,000) ×
100 bu = 7.5 × 100 = 750c`, posted as "Min-price floor fee" (`marketing-contracts.ts` lines 623–655).
So `MIN_PRICE_FEE_BPS` is a real charge and `FORWARD_PREMIUM_BPS` is real as a *price term*: the
forward offer was `481 = round(460 × 1.045)` and the settlement paid 481.

## What is display-only or inconsistent (source-verified + runtime-probed)

1. **HTA lock fee is never charged.** `htaLockFeeCentsPerBu()` (2–4c band, midpoint 3c) appears only
   in `contractFeeBandMenu` (marketing-contracts.ts lines 57–90), in observation
   (`observe-views.ts` lines 1770–1786, 1922–1938) and as an *addend to the HTA advice truth*
   (`src/farmbench/engine/market-advice.ts` lines 265–269: `truth = price + htaLockFee`). It has no
   ledger posting in `priceHtaContract` or `signForwardContract`. The probe's 750c delta contains
   no HTA fee (100 bu × 3c would have added 300c).
2. **Basis lock fee is never charged.** `basisLockFeeCentsPerBu()` (0–2c, midpoint 1c) appears only
   in the same menu/observation and the basis advice truth (`market-advice.ts` lines 253–263). The
   probe signed a basis contract with no basis fee.
3. **Deferred-pay storage fee has no caller.** `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents`
   (lines 109–122) is exported and never invoked anywhere in `src/`.
4. **The menu is not settlement authority.** `get_contract_terms` publishes a 22.5c/bu min-price
   premium + 4c/bu service fee, but the actual charge is capped at 150 bps of the floor (7.5c/bu on
   the probe). An agent reading the menu would over-estimate the cost by ~3.5×.
5. **The HTA "fee" acts as a price premium, not a cost.** When an HTA signal is used,
   `adviceHtaDecision` bounds the lock to ±1% of the engine price around a truth that already
   includes `+htaLockFee`; the fee biases the locked price upward instead of being charged.

## How to fix

- Decide one authority per band: either post `htaLockFeeCentsPerBu()` at `price_hta` (and
  `basisLockFeeCentsPerBu()` at basis signing, deferred storage at deferred payment), or remove
  those bands from `contractFeeBandMenu`, the observation fee bands and the advice truth.
- Publish `appliedFeeCents` next to each band (min-price should show the 150 bps cap actually
  charged) so the menu and the ledger cannot disagree.
- If the HTA lock fee stays a cost, stop adding it to `adviceTopicTruth`'s price.

## Evidence

- `runtime-probed`: play probe above (cash delta 750c; ledger memo "Min-price floor fee").
- `source-verified`: `CONTRACT_FEE_BANDS` and fee helpers in `calibrated-finance.ts`; call sites
  listed above; `grep deferredPayStorageFeeCents` returns only its definition.
