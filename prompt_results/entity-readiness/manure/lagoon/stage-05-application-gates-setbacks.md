# Stage 5 - Application gates and setbacks (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

`apply_manure` enforces the calibrated setback, winter and incorporation gates
and changes soil nutrients; the compost outlet reuses the helpers but not all
guards (LAG-05).

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Setback table 30/30/90 m | `MANURE_SETBACK_M` - `engine/manure-application.ts:560-564` | source-verified |
| Feet table 200/50/800 ft | `MANURE_SETBACK_FT` `:573-579`; `manureSetbackMetres` `:603-629` | source-verified |
| Setback check | `manureSetbackCheck` `:646-703` | source-verified |
| Winter split rule | `manureWinterSpreadAssessment` `:205-281`; `MANURE_WINTER_RULES` `:142-160` | source-verified |
| State variance | `manureVarianceActive` `:183-193` | source-verified |
| Apply handler | `applyManure` - `tools/registry/manure.ts:212-747` | source-verified |
| Soil write | `applyNutrients` - `engine/soil.ts:683-692` | source-verified |
| Compost apply | `applyFinishedCompost` - `engine/manure-storage.ts:976-1111` | source-verified |

## Trace

- `apply_manure` derives AU from `manureManagementStatus` (`manure.ts:324-330`),
  ignores caller AU, applies the split winter rule for liquid CFO manure above
  500 AU, records violations for winter/frozen/rain/setback/incorporation
  breaches, scales nutrients by `efficacyFactor`, writes field soil, and draws
  the herd pool and storage once.
- Setback breach and unknown distances both cut efficacy and record
  `manure_runoff` (`:570-591`).
- The compost path only penalises an actual breach (`manure-storage.ts:1028-1034`)
  and uses `manureStorageAnimalUnits` (`:1044`) for winter applicability.

## Defects evidenced here

- LAG-05: compost outlet is more permissive for missing state distances and
  uses a different AU authority than `apply_manure`.
