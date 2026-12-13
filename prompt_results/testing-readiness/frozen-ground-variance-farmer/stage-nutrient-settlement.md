# Stage: nutrient settlement under reduced efficacy

Design intent: `lat.md/crop-operations.md#Nutrient uptake and settlement` and
`lat.md/environmental-systems.md#Manure application` say applied nutrients derive from the
accepted application; a breach must not pay full value.

## Source chain (source-verified)

- `src/farmbench/tools/registry/manure.ts#scaleNutrientsByEfficacy` multiplies the soil
  application (`nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`) and the available-N/P/K
  readouts by `efficacyFactor`.
- The tool commits only the scaled nutrients to soil through
  `src/farmbench/engine/soil.ts#applyNutrients`, and keeps the **gross** values plus
  `efficacyFactor` on the persisted `ManureApplicationRecord` so the record's internal
  identities still hold.
- `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` enforces
  `applied = yearOne - volatilized` and per-acre x acres = total on the gross record.
- Downstream nitrogen credit: `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre`
  multiplies `yearOneAvailableNitrogenLb / acres` by `record.efficacyFactor ?? 1`, so the
  recommendation path applies the factor exactly once and cannot double-credit.
- The soil pool is the settlement authority; there is no second credit of the gross record to
  cash or yield.

## Observed state changes

- Field soil N/P/K increase by the scaled amounts only; organic matter rises by
  `manureKg/acres * 0.0001` capped at 8% (organic-matter leg is not efficacy-scaled).
- Herd manure pool and storage volume are debited by the raw kilograms.

## Rejection codes

`INSUFFICIENT_INVENTORY` when the herd pool cannot cover the requested kilograms (no state
change), `UNSUPPORTED` when no profile exists.

## Verdict

- Credited N/P/K match reduced efficacy, not the raw spread: **PASS** (source-verified; runtime
  **not re-probed**).
- One caveat: the organic-matter credit is not efficacy-scaled, which is physically defensible
  (carbon still arrives) and does not pay nutrient value.
