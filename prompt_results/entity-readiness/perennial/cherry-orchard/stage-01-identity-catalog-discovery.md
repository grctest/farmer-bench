# Stage 01 — Identity, catalog exclusion and discovery

**Stage verdict:** complete (source-verified; runtime not probed).

## What was checked

1. **Profile present.** `PERENNIAL_PROFILES.cherry`
   (`src/farmbench/engine/perennial-blocks.ts`) is: label `Cherry orchard`,
   `chillHours: 1000`, `dormantStartDay: 355`, `dormantEndDay: 65`,
   `thinStartDay: 105`, `thinEndDay: 165`, `bearingAgeYears: 5`,
   `biennialStrength: 0.1`, `targetCropLoadPct: 68`,
   `establishmentCostCentsPerAcre: 2_000_000`,
   `pruneCostCentsPerAcre: 26_000`, `thinCostCentsPerAcre: 28_000`,
   `yieldLbPerAcreAtBearing: 10_000`, `priceCentsPerLb: 90`.
2. **Guards admit it.** `PerennialCropId = keyof typeof PERENNIAL_PROFILES`;
   `isPerennialCropId('cherry')` is `Object.hasOwn(PERENNIAL_PROFILES, value)`;
   `TRAINING_SYSTEMS` holds `open_center`, `vertical_shoot`, `pergola`,
   `spur_pruned` and `isTrainingSystem` is a membership test.
3. **Discovery tool.** `get_perennial_profiles` (`perennialBlockToolEntries`,
   order 150.85, domain `field_work`, phase `*`, `readOnly: true`) maps every
   `PERENNIAL_PROFILES` entry, including `cherry`, with
   `bearingAgeYears`, `careWindows.dormantPrune` / `fruitThin`,
   `establishmentCostCentsPerAcre`, `yieldLbPerAcreAtBearing`,
   `priceCentsPerLb`, `realizableValueCentsPerAcre`,
   `noMonetizationPath: true` (`bearingAgeYears > 1`), `inHorizonSaleOutlet: null`,
   `yearsToBearing`, and the full `trainingSystems` factor table.
4. **No annual-catalog leak.** `src/farmbench/catalog/schemas.ts#CROP_IDS` is
   the closed 17-id tuple (`corn` … `sunflower_flowers`); `cherry` and the other
   orchard ids are absent. No `catalog/data/crops/*.json` row names an orchard
   crop. `isCatalogCropId('cherry')` is false, and the planting path
   (`src/farmbench/tools/registry-work-order-planting.ts`) resolves crops from
   `context.catalog.crops.crops` and returns `UNKNOWN_CROP` for a non-catalog id.
5. **Catalog/state-derived facts.** The display facts come from the
   code-level profile and persisted block — never from caller args. The
   establish handler validates `cropId`/`trainingSystem` against the published
   sets before accepting them, and `get_perennial_profiles` takes no economic
   argument.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Profile table | `PERENNIAL_PROFILES` | cherry = 1000 chill, 355–65, 105–165, 5 yr, 2,000,000¢/ac, 10,000 lb/ac @ 90¢ | source-verified |
| Identity predicate | `isPerennialCropId` | `Object.hasOwn(PERENNIAL_PROFILES, value)` | source-verified |
| Training predicate | `isTrainingSystem` | membership over `TRAINING_SYSTEMS` | source-verified |
| Catalog identity | `catalog/schemas.ts#CROP_IDS` | closed tuple; `cherry` absent; `isCatalogCropId` false | source-verified |
| Planting guard | `registry-work-order-planting.ts` | catalog lookup → `UNKNOWN_CROP` | source-verified |
| Discovery tool | `get_perennial_profiles` | order 150.85, `field_work`, `*`, readOnly; returns `noMonetizationPath`, `inHorizonSaleOutlet`, `yearsToBearing` | source-verified |
| Registry registration | `perennialBlockToolEntries` | one entry per name; registry asserts name uniqueness | source-verified |

## Notes

- `get_perennial_profiles` reports `yearsToBearing: profile.bearingAgeYears`
  (5) at establishment, and `noMonetizationPath: true` because
  `bearingAgeYears > 1`; this is honest for cherry.
- `perennial:cherry:payback` hint is separately emitted by
  `perennialPaybackAlerts` (see stage 10).
- No finding on this stage.
