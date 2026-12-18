# Stage 4 — Drying decision

**Question:** call `estimateDrying` and `grainGradeAfterDrying`; do they change the lot's state, grade and eventual price?

## What the source shows

- **`estimateDrying`** (`src/farmbench/engine/drying.ts` L460–509) is pure: it returns dry-matter-preserving output bushels, shrink, points removed, drying cents, hours and fuel gallons. It is reachable before a sale through `manage_storage action=estimate` (`tools/registry/storage.ts#estimateStorage`, call at L2209), and is also the preflight inside `dry_batch` (L1310) and the Night dryer controller (`engine/automation-effects.ts`).
- **`grainGradeAfterDrying`** (`src/farmbench/engine/crop-quality.ts` L2812–2830) only moves a lot whose grade is exactly `high moisture` (US No. 1 inside the published safe band when supplied, else US No. 2 ≤15%, US No. 3 ≤18%). It is imported by `drying.ts` and called from `dryGrainLot` (L858) and the aeration path (L2210); the storage `dry_batch` handler (L1320, L1594) and the Night dryer (`automation-effects.ts` L697, L753) apply it to the persisted lot.
- **`dryGrainLot`** (`drying.ts` L788–970) is the mutation authority: it conserves dry matter, re-prices the lot at its pre-dry unit price, updates moisture, regrades, clears the wet clock and records `dryingFeePaidCents`. The `dry_batch` handler persists the result (`storage.ts` L1440–1442) and posts the commercial fee (`storage` debit) and fuel (`fuel_expense` debit) against cash behind once keys.
- Grade reaches price through `src/farmbench/engine/drying.ts#effectiveGradeForLot` → `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)`), and the book value caps the payable price.

## Fixed-seed probe

Seed `1`, 1,000 bu corn at 20%, value 500 c/bu, `high moisture`:

- `manage_storage action=dry_batch, targetMoisturePct: 15` → `OK`, `costCents: 6,000`, `fuelCostCents: 51,165`, lot became `941 bu @ 15%`, grade **US No. 2**, `valueCents: 470,500`, `dryingFeePaidCents: 6,000`.
- Later `settle_elevator` paid at `451 c/bu` (US No. 2) instead of the wet-sale `405 c/bu` (12% high-moisture haircut).
- `manage_storage action=estimate` for the same lot returned `dryingCostCents: 6,000`, `fuelGallons: 100`, `driedBushels: 941.176`, `shrinkBushels: 58.824` **and no fuel-cent field** (checked with `'fuelCostCents' in data` → `false`).

## Verdict

**Works, with two decision-quality gaps.**

1. The estimate omits the fuel cost, which was 51,165 of the 57,165 cents actually charged (89%). An agent comparing "dry then sell" against "sell wet" from the estimate sees 6,000 c against the 57,165 c the dryer will actually charge, and will over-dry.
2. `dry_batch` defaults its target to `safe_storage_moisture_pct.min` (13% for corn), which is below the 15% elevator gate. On the probe, drying to 15% beat the wet sale by 29,563 c (net +367,226 vs +337,663); drying to 13% beat it by only 1,138 c (net +338,801). The extra fuel and lost bushels bought **no grade step at all**: `grainGradeAfterDrying` returned US No. 2 even at 13%, because the US No. 1 safe-band branch only runs when a safe maximum is supplied and the call sites supply one only for sorghum (`tools/registry/storage.ts` L1320–1326, `engine/drying.ts` L858–864). The default is not the economically relevant target for a sale.

## Fix

- In `estimateStorage`, add `fuelCostCents: dryerFuelCostCents(estimate.fuelGallons)` and `totalCostCents`, and label the estimate as `settlementInput: false` for everything except the dry-matter math.
- Default `dry_batch`'s target to the lot's elevator drying gate when the intent is a sale (or require an explicit target) instead of the storage-safe minimum.
- Publish a `dry_vs_wet` decision row (net after shrink + fee + fuel on both routes) from the same authorities.

## Evidence

Source-verified: `engine/drying.ts#estimateDrying`, `#dryGrainLot`, `engine/crop-quality.ts#grainGradeAfterDrying`, `tools/registry/storage.ts` L1151–1450, L2209–2337, `engine/automation-effects.ts#settleNightDriedLot`.
Runtime-probed: seed-1 `dry_batch` and `estimate` on the 1,000 bu / 20% corn lot.
