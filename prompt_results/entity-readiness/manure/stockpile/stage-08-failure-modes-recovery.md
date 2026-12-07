# Stage 8 - Failure modes and recovery

## Verdict: partially functional

Most failure paths return specific, non-destructive codes and recover cleanly.
The exceptions are the compost unsupported-species loss (mass and cash consumed
with an `OK`), the same-day nutrient mint, and the absent spreader-capacity /
spreading-cost model.

## Evidence matrix

| Failure | Trigger | Rejection / effect | Non-destructive? | Recoverable? | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Overflow | facility full | one-time 8,000 ¢ fine + notice; excess removed from pool | yes (state valid) | haul/apply frees headroom | `manure-storage.ts:577-624` | source-verified |
| Insufficient stored mass | `kg > levelKg` | `INSUFFICIENT_INVENTORY` | yes | haul less | `manure-storage.ts:762-767` | source-verified |
| Haul cap | 24 hauls/year | `RECORD_CAP_EXCEEDED` | yes | next year | `manure-storage.ts:774-777` | source-verified |
| Turn too soon | < 7 days | `PREREQUISITE` | yes | wait | `manure-storage.ts:941-945` | source-verified |
| Apply uncured | `!cured` | `NOT_READY` | yes | turn/cure | `manure-storage.ts:988` | source-verified |
| Setback breach | distance short | allowed, efficacy *0.5, violation | yes | choose another field | `manure-application.ts:690-702` | source-verified |
| Winter ban | liquid CFO winter | allowed, efficacy *0.5, violation | yes | variance from state | `manure-application.ts:270-280` | source-verified |
| Spreader capacity | n/a | **not modelled** | n/a | n/a | `registry/manure.ts:735` | source-verified |
| Forged nutrient value | caller `manureKg` | validated against herd pool; nutrients recomputed from profile | yes | resend valid | `registry/manure.ts:236-258,416-433` | source-verified |
| Unsupported feedstock | sheep windrow | `OK`, cash charged, windrow removed, no nutrients | **no** | none | `manure-storage.ts:1035-1108`; `manure-application.ts:449-453` | source-verified |

## Trace

- Caller-forged nutrient values cannot enter: `applyManure` recomputes N/P/K from the species profile and validates the record's unit identities before committing; `animalUnitCapacity` and `emergencyDnrVariance` are ignored-and-echoed.
- "Insufficient spreader capacity" is not a modelled failure: there is no machine, labour or rate gate on `apply_manure`, so the failure cannot occur and also cannot be tested.
- The unsupported-species path is the only silent loss: it returns `OK` with `nutrients` omitted while cash was already posted and the windrow is deleted.
