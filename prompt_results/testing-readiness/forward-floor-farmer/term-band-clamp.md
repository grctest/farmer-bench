# Term band clamp — forward-floor farmer

## Verdict

**Guarded.** Floor and basis terms are clamped to a published calibrated band before any payable price is derived.

## Design intent (lat.md)

- `lat.md/events-markets.md#Contracts and futures` (`:17-23`) says leverage, carry and settlement are published constants and that a losing hedge posts a balanced entry.
- `lat.md/marketing-channels.md#Forward contracts and collections` (`:29-33`) says `[[src/farmbench/engine/marketing-contracts.ts#signForwardContract]]` "clamps caller floors and basis spreads to `[[src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS]]` and reports ignored arguments, so a caller cannot set an unbounded payable price".
- `lat.md/enterprise-economics.md#Options and negotiation` (`:43-49`) reinforces that caller marks never enter settlement.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/calibrated-finance.ts:53-56` — `FORWARD_TERM_BANDS = {floorBandBps:1000, basisMaxAbsCentsPerBu:50}`. **Runtime-probed:** importing the module returned exactly that object.
- `src/farmbench/engine/marketing-contracts.ts:555-566` — `min_price`: `halfWidthCents = round(offerPriceCents × 1000 / 10_000)` (10% band); `floorLow = max(1, offer − halfWidth)`, `floorHigh = offer + halfWidth`; caller floor is clamped with `Math.min(floorHigh, Math.max(floorLow, callerFloor))`.
- `src/farmbench/engine/marketing-contracts.ts:567-574` — `basis`: `boundedBasisCentsPerUnit = Math.min(50, Math.max(-50, callerBasis))`.
- `src/farmbench/engine/marketing-contracts.ts:585-595` — `priceCentsPerUnit` and notional `round(quantity × price)` must be positive safe integers, otherwise `VALIDATION_ERROR`.
- `src/farmbench/tools/registry/markets.ts:447-488` — the tool forwards `basisCentsPerUnit`/`floorPriceCentsPerUnit` (and aliases `basis`/`floor`) into the engine and returns its result unchanged, so the clamp is not bypassable at the tool boundary.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** an extreme `floorPriceCentsPerUnit` is silently replaced with `offer ± 10%` and the clamped term is recorded; an extreme basis becomes ±50c/bu. No contract is created at the forged price.
- **Rejection codes:** `VALIDATION_ERROR` for a non-positive/non-safe floor, non-integer basis, passed delivery slot, or unsafe notional; the clamp itself is not a rejection.
- **Score effect:** no impossible locked payable reaches receivables or NAV.

## Gap

No functional gap. Caveat: the floor band is relative to `forwardOfferPriceCents(spotPrice)` (`marketing-contracts.ts:539`); if the spot price is malformed, `marketPrice(...) || basePriceCentsPerUnit` (`marketing-contracts.ts:520-523`) falls back to the catalog base rather than the caller price.

## Fix direction (prose only)

None required. Optional: publish the clamped floor/basis and the band width in the signing result `data` alongside `ignoredArgs` so an agent can see the engine-derived term.
