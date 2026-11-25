# Stage 3 — RFV test

The agent needs a paid lab test to change the realized hay price, not merely decorate a flat quote. **This is fixed in current source: the test result is written onto the inventory lot and `sell_forage` scales cash by RFV. The remaining issue is that the book-value and sale-price bases differ.**

## What works

- `manage_forage action=test` calls `testForageLot` with a delayed noisy result (`src/farmbench/tools/registry-work-order-forage.ts:68-78`); the nightly resolver draws RFV on the `forage` stream (`src/farmbench/engine/forage.ts:357-364`) from the lot's `qualityPct` plus bounded noise.
- The resolver now writes `testedRfv: rfv` **and** revalued `valueCents` onto the matching `state.inventory` lot (`forage.ts:365-388`, especially `:376-385`) with an explicit comment that publishing the field is what lets sale paths scale realized price by RFV.
- `sell_forage` reads `(lot as { testedRfv?: number }).testedRfv ?? 100` and computes `pricePerKg = max(1, round(catalogPrice × clamp(rfv/100, 0.6, 1.2)))` (`src/farmbench/tools/registry/markets.ts:496-500`), so the tested value reaches the cash leg via `sellSpotLot` (`:501-511`). [[lat.md/crops#Crops and soil#Forage enterprise]]
- Caller-supplied prices are not read anywhere in the handler; the quote comes from the catalog product price (`:490-494`).

## What is broken or missing for an AI agent

- **F-01 — two different price bases.** `baleForage` sets `valueCentsPerKg = max(6, round(18 × qualityFactor × moistureFactor × salvageFactor))` (`forage.ts:428-437`), and the lab step revalues book value from *that* figure (`:371-380`). `sell_forage` instead starts from the flat catalog `base_price` and applies only the RFV factor (`markets.ts:490-500`). A rain-damaged/salvage lot can therefore settle at full catalog × RFV while its book value remains quality-discounted.
- **F-01 — the test result is not echoed in the sale result.** `sell_forage` returns `priceCentsPerKg` and `revenueCents` (`markets.ts:512-522`) but not `testedRfv`, `rfvFactor`, `bookValueCents` or `cashRevenueCents`, so an agent cannot prove the premium landed or reconcile book to cash.
- No tool previews the RFV-adjusted quote before the test resolves, so the agent cannot compare a tested vs untested strategy without committing inventory.

## How to fix

1. Use one authoritative basis: either pass the revalued `lot.valueCents` per kg into `sell_forage`, or apply the same quality/moisture/salvage factors to the catalog sale quote so cash and book share a basis.
2. Emit `testedRfv`, `rfvFactor`, `valueCentsPerKg`, `bookValueCents` and `cashRevenueCents` in the sale result and assert reconciliation in a seeded test.
3. Add a dry-run quote preview to the observation forage slice (stage 1) so the agent can compare tested vs untested value before selling.

## Evidence

Source-verified: `registry-work-order-forage.ts:68-78`; `forage.ts:357-388,428-437`; `markets.ts:490-522`; `src/farmbench/catalog/products.ts` hay base price. [[lat.md/validity#Validity#Calibration and performance]] No fixed-seed probe result is available (F-07).
