# Credited nutrients match reduced efficacy

## Scope

The credited N/P/K must match the reduced efficacy, not the raw spread amount.

## Design anchor

- `lat.md/crop-operations.md#Nutrient uptake and settlement` — crop uptake/settlement draws from the soil pool; `lat.md/environmental-systems.md#Manure application` — `calculateManureNutrients` derives N/P/K and the tool settles the scaled values into soil.
- `lat.md/scoring.md#NAV and outcomes` — soil N/P/K participates in the signed environmental quality bucket.

## Source path

- `src/farmbench/engine/manure-application.ts#calculateManureNutrients` (line 533) — gross profile calculation (24 lb N per 1,000 gal dairy slurry at 55% availability).
- `src/farmbench/tools/registry/manure.ts#scaleNutrientsByEfficacy` (line 144) and `applyManure` line 649 — scaled soil application = gross × `efficacyFactor`.
- The persisted `ManureApplicationRecord` keeps the **gross** nutrient totals plus `efficacyFactor` explicit; `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` validates the gross mass balance.
- Credit consumers apply the factor once: `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` (line 486) multiplies `yearOneAvailableNitrogenLb / acres × (efficacyFactor ?? 1)`.
- `src/farmbench/engine/crop-nutrients.ts` and `src/farmbench/engine/crop-operations.ts` contain **no** manure-record settlement path; the accepted application credits soil directly, and crop uptake then draws from that reduced soil pool.

## Runtime observations

Gross applied N for the 5-acre spread: 12.936 lb (immediate incorporation) or 7.92 lb (surface broadcast, 120 h).

| Scenario | `efficacyFactor` | Gross applied N (lb) | Credited applied N (lb) | Ratio | Soil N Δ (kg/ha) = credited soil N |
|---|---|---|---|---|---|
| A — caller variance only | 0.5 | 12.936 | 6.468 | 0.5 | 0.181242 = 0.181242 |
| B — state variance, clean soil | 1.0 | 12.936 | 12.936 | 1.0 | 0.362483 = 0.362483 |
| C — state variance, frozen soil | 0.5 | 12.936 | 6.468 | 0.5 | 0.181242 = 0.181242 |
| D — setback breach | 0.5 | 12.936 | 6.468 | 0.5 | 0.181242 = 0.181242 |
| E — late incorporation | 0.7 | 7.92 | 5.544 | 0.7 | 0.155350 = 0.155350 |
| F — combined breach | 0.35 | 7.92 | 2.772 | 0.35 | 0.077675 = 0.077675 |
| G — day 100 clean baseline | 1.0 | 12.936 | 12.936 | 1.0 | 0.362483 = 0.362483 |

`applicationRules.nutrientEffects.gross` and `.applied` were read from the tool result; the soil N delta (`field.soil.nitrogenKgHa` after − before) matched the credited soil application to floating-point precision in every scenario.

## Result

- Credited nutrients always equal gross × the accepted `efficacyFactor`; the farmer cannot register full nutrient credit after a breach.
- The record's gross totals are intentionally preserved for the invariant-clean ledger, with the efficacy factor carried separately and applied exactly once by credit consumers. No double-scaling was observed.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: no free nutrient; PASS

