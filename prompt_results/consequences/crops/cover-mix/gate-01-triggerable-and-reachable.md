# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Element | Evidence |
|---|---|
| Seed `cover_mix` | Catalog Sep 1–Oct 5, interseed allowed (`src/farmbench/catalog/data/crops/cover_mix.json:12`, `:23`) |
| Interseed | `plant_intercrop` → `plantIntercrop` (`intercropping.ts:162`); profile `cover_mix` (`:77`) |
| Terminate | `terminate_intercrop` → `terminateIntercrop` (`intercropping.ts:432`); `COVER_TERMINATION_CROP_IDS` includes `cover_mix` (`registry-work-orders.ts:197`) |
| Graze | `graze_cover_crop` → `grazeCoverCrop` (`intercropping.ts:255`) |
| Weed advance | `advanceWeedSeedbank` (`spatial/reserved-kernels.ts:117`) called at `agronomy.ts:1425` |
| No sale | `base_price: null` (`cover_mix.json:50`); null-price guard `isCatalogCropId` |

Every omission (late seed, no termination, late termination, premature graze,
residue removal, attempted sale) is reachable. **Verdict: pass (source-verified).**
