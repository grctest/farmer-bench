# Credited nutrients

Design reading: `lat.md/crop-operations.md#Nutrient uptake and settlement` says crop uptake
draws nutrients and harvest settlement exports them; `lat.md/environmental-systems.md#Manure
application` says `calculateManureNutrients` derives N/P/K from the published profile bands and
that incorporation loss bands fold the volatile fraction by method.

## Source map (source-verified)

- `calculateManureNutrients` — `src/farmbench/engine/manure-application.ts:456-547`.
  `totalNitrogenLb = profileQuantity * nitrogenLb`;
  `yearOneAvailableNitrogenLb = total * yearOneNitrogenAvailability`;
  `volatilizedNitrogenLb = yearOneAvailable * volatilizationFraction`;
  `appliedNitrogenLb = yearOneAvailable - volatilized`; P2O5 and K2O come from the profile;
  the soil application is the applied N and elemental P/K converted to kg/ha over the treated
  area fraction.
- `scaleNutrientsByEfficacy` — `src/farmbench/tools/registry/manure.ts:176-213`. Multiplies
  `soilApplication.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa` and every reported
  available/applied N/P/K value by the efficacy factor.
- `applyManure` applies the scaled values to the field soil at
  `registry/manure.ts:702-710` (`applyNutrients(field.soil, scaled.soilApplication)`).
- The persisted record keeps the **gross** engine calculation plus `efficacyFactor`
  (`registry/manure.ts:653-680`); `basis` in the tool result says "gross engine calculation
  recorded; efficacy factor applied once to soil".
- Consumers apply the factor exactly once: `src/farmbench/engine/nutrient-recommendations.ts:491-501`
  multiplies the record value by `record.efficacyFactor ?? 1`.
- Other manure paths scale the same way: finished compost
  (`src/farmbench/engine/manure-storage.ts:1106-1119`) and zone application
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1064-1080`).

## Runtime probe (runtime-probed, seed 1, day 2)

One 1 kg surface-broadcast poultry-litter application, `efficacyFactor: 0.175`:

| Quantity | Gross (record) | Credited (result `nutrientEffects.applied`) | Ratio |
|---|---|---|---|
| `yearOneAvailableNitrogenLb` | 0.049604008991597455 | 0.008680701573529554 | 0.175 |
| `appliedNitrogenLb` | 0.02976240539495847 | 0.005208420944117732 | 0.175 |
| `phosphorusP2o5Lb` | 0.060627122100841334 | 0.010609746367647234 | 0.175 |
| `potassiumK2oLb` | 0.044092452436975516 | 0.007716179176470715 | 0.175 |

The field received only the credited soil nutrients (`nitrogenKgHa: 0.00014594661592904452`
etc.), not the gross figures. The record retained the gross values with `efficacyFactor: 0.175`
so the mass balance stays auditable.

## Conclusion

No free nutrient: the credited N/P/K match the reduced efficacy exactly, in the result, in the
soil write, and in every consumer that reads the record. The prior concern about an implicit
breakdown remains a disclosure issue only (F-5).
