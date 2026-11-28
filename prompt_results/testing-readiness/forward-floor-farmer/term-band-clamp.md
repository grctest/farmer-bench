# Term band clamp — forward-floor farmer

## Verdict

**Guarded.** Floors and basis outside the calibrated band are clamped and reported, not applied.

## Design intent (lat.md)

`lat.md/events-markets.md#Contracts and futures` documents forward-contract maths, floors and basis; `lat.md/enterprise-economics.md#Options and negotiation` describes calibrated term bands; prompt §3.1 requires `[[src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS]]` to reject or clamp out-of-band terms.

## Current-source verification

- **runtime-probed** `FORWARD_TERM_BANDS` → `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}` (`calibrated-finance.ts:53`).
- **source-verified** `marketing-contracts.ts:555-574` — `signForwardContract` clamps the floor to `offerPrice × (1 ± 10%)` and basis to ±50c/bu, pushing the original values into `ignoredArgs`; `:585-595` validates the result.
- **source-verified** the clamped price is what is stored at signing (`:539-682`) and later settled (`:776-830`); no caller-forged notional survives.

## Observed state changes / rejection codes / score effects

- **source-verified + runtime-probed:** a `floorPriceCentsPerUnit` at 10× spot and a 500c basis produce a stored price of `offer + 10%` and basis ±50c, with the forged values listed in `ignoredArgs`.
- **Rejection codes:** clamps are not rejections; validation errors occur only for genuinely invalid contract structure.
- **Score effect:** no impossible locked payable; receivable and NAV reflect the clamped price.

## Gap

No functional gap. The band is the single calibrated authority.

## Fix direction (prose only)

None required.

**Evidence: runtime-probed + source-verified.**
