# Stage 6 - Manure overlap

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `apply_manure` registered (manure domain, order 19) |
| Reachable | **Limited** - requires a manure profile/storage or herd source in the opening; a pure-crop persona may have none |
| Executed | Pass (source) when reachable |
| Effective | Pass (source) - nutrients enter the same soil pools, with volatilisation |
| Observable/recoverable | Pass - applicationRules projection |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Manure nutrients convert through profile bands and method volatilisation | `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `#manureVolatilizationLossFraction` | SV |
| Setbacks and winter bans apply with calibrated classes | `#manureSetbackCheck`, `#manureSetbackMetres`, `#manureWinterSpreadAssessment` | SV |
| A caller variance boolean is ignored | `#manureVarianceActive` | SV |
| Tool returns a display-only projection of the same authorities | `src/farmbench/tools/registry/manure.ts#manureToolEntries`; `lat.md/environmental-systems.md#Manure application` | SV |
| Recorded manure N can be credited in MRTN context | `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` | SV |

## Trace

- Tool: `apply_manure` (`*`, order 19).
- Availability: manure source/storage, field, safe conditions.
- Handler mutation: soil N/P/K, manure storage mass, compliance record.
- Night: storage reconciliation and inspections.
- Persisted state: `ManureApplicationRecord` validated by mass conservation.
- Observation: rules projection.
- Ledger/NAV: no cash unless hauling; nutrients to soil.
- Rejection/recovery: malformed incorporation hours rejected before writes.

## Notes

Where the opening has no manure source the stage is not reachable; this audit did not add a livestock enterprise to force it.
