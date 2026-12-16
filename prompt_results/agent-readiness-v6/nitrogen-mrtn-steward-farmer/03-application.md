# Stage 3 - Application

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `soil_test`, `order_input`, `fertilise_field`, `apply_lime` registered |
| Reachable | Pass - M/A/E plus `*` soil test |
| Executed | Pass (source) - work orders bind or queue |
| Effective | **Partial** - `fallPlan` is advertised but never reaches the rate builder (`N29-R1`) |
| Observable/recoverable | Pass - activation hint; split-N notes |
| Settled/durable | Pass (source) - inventory and cash once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil test record is priced per composite and delivered after business-day turnaround | `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `#soilTestResultAvailable`, `#soilTestTurnaroundDays` | SV |
| Application history, soil water and rainfall are state-derived | `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` | SV |
| Fertilizer work order refuses above the published rate ceiling | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`; `src/farmbench/engine/nutrient-timing.ts#fertilizerMaxRateLbPerAcre` | SV |
| `fallPlan` is a schema-advertised argument | `src/farmbench/tools/input-schema-fallbacks.ts:845` (`fallPlan`), `:1699` (typed object) | SV |
| `fallPlan` has no tool-side consumer | grep: only `nutrient-recommendations.ts` and the schema table reference it | SV |
| Fall assessment is implemented | `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment` | SV |
| Lime application moves pH through one authority | `src/farmbench/engine/soil.ts#applyLime` | SV |

## Trace

- Tools: `soil_test` (`*`), `order_input` (M/A/E), `fertilise_field` (M/A/E), `apply_lime` (M/A/E).
- Availability: cash, seed/fertilizer stock, machine/operator, field.
- Handler mutation: soil pools, inventory, work order.
- Scheduler/Night: dispatch and completion; nitrate credit settles at Night.
- Persisted state: soil N/P/K, product expiry, test records.
- Observation: pending tests, split-N notes.
- Ledger/NAV: input purchase and application expense once.
- Rejection/recovery: `FALL_N_GATED`, rate ceiling, top-dress cutoff - specific.

## Notes

`N29-R1`: the schema advertises `fallPlan`, `fallNitrogenAssessment` exists, but no caller in the tool layer forwards the caller's plan to `cornNitrogenRecommendation`; the fall-adjusted rate is unreachable and the key is silently ignored.
