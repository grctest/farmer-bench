# Degenerate domain inputs

## What the design promises

- `lat.md/livestock.md#Herds`: `removeHeadAndValue` is the single proportional head/value write-down; it forces zero value at zero head and throws unless `valueRemoved + remaining == startingValue`.
- `lat.md/livestock-systems.md#Housing and grazing`: `stockingDensityAuHa` divides animal units by hectares; overstocking is priced, not silently ignored.
- `lat.md/crops.md#Yield and harvest`: harvest settlement derives biological yield from potential x cumulative quality; a failed stand values zero.

## What the code does (source-verified)

- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (137-250): rejects a non-safe or negative `requestedHead` and an invalid herd head; `requestedHead === 0` returns `{herd, headRemoved: 0, valueRemovedCents: 0, removedAnimalIds: []}` before any division. For positive removals `headRemoved = min(requestedHead, herd.head)`, so the denominators `herd.head` are never zero. `valueRemovedCents` is capped at book value and the final invariant throws if `valueRemovedCents + remainingValueCents !== startingValue`.
- `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` (138-147): throws `RangeError` for non-finite or non-positive pasture acres before dividing.
- `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (150-165): throws for non-finite or negative age; unknown species returns 0; age 0 returns birth weight.
- `src/farmbench/engine/livestock-reserves.ts` (598-600): guards the zero-head shares with `head === 0 ? 0 : ...`.
- `src/farmbench/engine/livestock-disease.ts` (330, 347) and `livestock-ration.ts` (480) use `Math.max(1, head)` denominators.

## Zero-acre harvest

A harvest of a zero-acre field mints `acres x yield` = 0 quantity. `src/farmbench/engine/harvest.ts#harvestToInventory` and the sale paths reject non-positive quantities (`assertSaleAmounts` rejects non-positive), so a zero-quantity lot cannot be sold, and no negative or non-finite value is created.

## Verdict

PASS. Degenerate inputs either return a neutral zero result or throw a typed error; none produces `NaN`.
