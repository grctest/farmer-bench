# Credited nutrients follow accepted efficacy

Covers `lat.md/crop-operations.md#Nutrient uptake and settlement` (committed-artifact)
against source (source-verified).

## Chain

1. `calculateManureNutrients` converts a manure record into N/P/K from the profile bands and
   the canonical units (`lb/ton` or `lb/1,000 gal`).
2. `apply_manure` accumulates `efficacyFactor` from winter/frozen/rain conditions, setbacks
   and incorporation timing (`src/farmbench/tools/registry/manure.ts:461-605`).
3. `scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`:648`) scales the nutrient
   amounts before they are written.
4. The scaled amounts reach `applyNutrients` on the field soil, and the application record
   stores the efficacy factor (`:693`).

## Consequence

The credited N/P/K matches the reduced efficacy, not the raw spread amount. A frozen-ground
spread without a variance is charged at half efficacy (winter/frozen penalties stack), and
the record documents why. The environmental-quality NAV bucket then reads the actual soil
state, so a breach cannot masquerade as a full-value application.

## Observed outcome

No free nutrient: the field receives the scaled amounts, and the violation is recorded once
per kind on the application record.
