# Fees

## Scope

Are `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` actually charged rather than displayed?

## Live caller chain

| Constant | Source | Live use | Probe result |
|---|---|---|---|
| `FORWARD_PREMIUM_BPS = 450` | `marketing-contracts.ts:134` | `forwardOfferPriceCents` (line 425) → `signForwardContract` line 604 → stored `priceCentsPerUnit`, paid at settlement | day-120 spot 495 → signed 517; spot at delivery 455 |
| `MIN_PRICE_FEE_BPS = 150` | `marketing-contracts.ts:139` | `signForwardContract` line 668 (`Math.min(premium+service, price × 150/10000)`) → `postLedgerEntry` "Min-price floor fee" | 400 bu @ 467 → fee 2,802c |
| basis lock fee (`CONTRACT_FEE_BANDS.basisLock`, 0–2c, midpoint 1c) | `calibrated-finance.ts:45` | `signForwardContract` line 760-775 | 400 bu → 400c |
| HTA lock fee (`CONTRACT_FEE_BANDS.htaLock`, 2–4c, midpoint 3c) | `calibrated-finance.ts:42` | `priceHtaContract` line 909-940 | 400 bu → 1,200c |
| `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` | `marketing-contracts.ts:136` | `settleDueForwardContracts` line 1472-1480 | see [07-shortfall.md](07-shortfall.md) |

Both fees are real ledger postings, not display-only:

- Min-price signing (`FWD-0-120-0004`): `marketing` debit 2,802 / `cash` credit 2,802; cash delta −2,802.
- Basis lock (`FWD-0-120-0003`): `professional_fees` debit 400 / `cash` credit 400; cash delta −400.
- HTA lock (`FWD-0-120-0002`, day 130): `professional_fees` debit 1,200 / `cash` credit 1,200; cash delta −1,200. A second `price_hta` is rejected ("HTA contract is already priced").

The forward premium is not a separate cash fee: it is baked into the contract price at signing (`round(spot × 1.045)`) and realized as `crop_sales` cash at delivery (400 × 517 = 206,800c). That is consistent with the design ("forward offers lock price with premiums").

## Findings

### F-04 (Medium) — the published minimum-price fee band is always capped away

`contractFeeBandMenu()` (`marketing-contracts.ts:56`) publishes `minimum_price_premium = 22.5c/bu` and `minimum_price_service = 4c/bu` (sum 26.5c/bu). The actual charge is `min(26.5, price × MIN_PRICE_FEE_BPS / 10_000)` (line 668). For a 467c/bu floor that cap is 7.005c/bu, so the agent is charged 2,802c (400 × 7.005) rather than the 10,600c implied by the menu. The menu is therefore misleading for every grain quote below ~1,767c/bu.

**Fix:** publish the effective capped cents-per-bu in `contractFeeBandMenu` (or add a `capBps`/`effectiveFees` field to `sign_marketing_contract` and `get_contract_terms`) so the number the agent plans with is the number it pays.

### F-08 (Low) — `forwardSettlementReceipt` omits signing-time fees

`forwardSettlementReceipt` (`marketing-contracts.ts:118`) reports `grossCents`, `dryingFeeCents`, `penaltyCents`, `netCents` and the *menu* as `feeBands`, but never includes the basis/HTA/min-price fee actually charged at signing. A reader computing contract P&L from `receipt.netCents` overstates it by those fees.

**Fix:** add charged `feeCents` (and per-band charged amounts) to `ForwardSettlementReceipt` and populate it from the persisted contract/ledger.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **pass on charging**; the published fee band overstates the actual minimum-price fee (F-04), and receipts omit it (F-08).
