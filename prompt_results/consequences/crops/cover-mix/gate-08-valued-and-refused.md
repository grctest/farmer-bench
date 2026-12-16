# Gate 8 — Valued and refused correctly (cover_mix)

Verdict: **Pass (source-derived; not re-probed).**

- `cover_mix` has `base_price: null` (`src/farmbench/catalog/data/crops/cover_mix.json`). `harvestToInventory` (`src/farmbench/engine/harvest.ts`) refuses cover-crop handling / crops with no sale price at the single lot-mint choke point.
- The sale path refuses it: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) reaches `unsellableCropRefusal` (144) for a null-price crop, so spot, contract, donation and forced sale all pay zero.
- The `isCatalogCropId` guard (`src/farmbench/catalog/schemas.ts:92`) keeps a caller-invented id out of catalog-validated paths.
- The only economics are `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts:1157`), the termination N credit (`coverCropNitrogenCredit`, `src/farmbench/engine/soil.ts:960`), the +2% quality credit and weed effects on the follower.
- No fallback factor applies because there is no contract mode for an unsellable crop.

Evidence: source-verified / committed-artifact.
