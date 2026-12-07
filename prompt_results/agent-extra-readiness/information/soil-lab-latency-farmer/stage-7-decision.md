# Stage 7 - Decision

Does the credit change a real `fertilise_field` nitrogen rate?

**Verdict: Partially functional - advisory, not applied.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:571-584`); MRTN band (`observe.ts:686`) |
| Reachable | yes | work-order registry |
| Executed | yes | `createFertilizerWorkOrder` reads the latest available test (`registry-work-orders.ts:1440-1452`) |
| Effective | **partial** | only pushes a warning when the requested rate is below the credited rate (`registry-work-orders.ts:1494-1498`); it does not override |
| Observable | yes | `corn_underfed:rate_..._below_credited_rate_...` warning; `appliedNitrateCreditKgHa` on the test (`field-work.ts:1328`) |
| Settled/durable | rate chosen by caller | work order stores the caller rate |
| Repeatable | yes | deterministic |

## Trace

- `get_corn_mrtn_n_rate_band` subtracts `nitrateCreditLbAc` from the MRTN band and lists `adjustmentsApplied: ['soil_test_nitrate']` (`observe.ts:772-819`).
- `createFertilizerWorkOrder` computes `decayedNitrateCreditLbPerAcre` and `authoritativeCreditedNRecommendation`, then only warns (`registry-work-orders.ts:1449-1498`).
- Docs: `lat.md/precision-agronomy.md:25` states the work order "warns when a requested N rate falls below it, but does not override that rate; the agent remains responsible for general rate selection."
- Evidence class: source-verified.

## What is limited

The credit never sets or caps the applied rate; an agent that ignores the warning applies the full rate and loses the credit's economic value. This is advisory-only by design, which the lens treats as a finding (SL-1).
