# Stage 3: Application

Trace soil_test, order_input, fertilise_field and apply_lime through inventory reservation, machine/operator activation, cash posting and nutrient-basis conversion.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`soil_test` and `fertilise_field`/`apply_lime` in field-work.ts (`field_work/*` and M/A/E), `order_input` in inputs.ts (inputs/M/A/E).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | field-work.ts#fieldWorkToolEntries; inputs.ts#inputsToolEntries | source-verified | Pass |
| Reachable | M/A/E phase, active domain | source-verified | Pass |
| Executed | registry-work-orders.ts#authoritativeCreditedNRecommendation:1113 | source-verified | Pass |
| Effective | fertilizer.ts#fertilizerNutrientApplication:32 → crop-operations.ts:259 | source-verified | Pass |
| Observable | observe.ts#get_fertilizer_applications | source-verified | Pass |
| Settled/durable | crop-operations.ts#applyFieldOperationCompletion | source-verified | Pass |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `soil_test` (`*`), `order_input` (M/A/E), `fertilise_field` (M/A/E), `apply_lime` (M/A/E)
- **Registration and availability predicate:** One entry each; mutators require M/A/E phase and active domain.
- **Handler / dispatcher validation & normalization:** Dispatcher validates then the fertilizer work-order builder consumes the credited recommendation.
- **Engine mutation:** `fertilizerNutrientApplication` converts product lb/ac to nutrient units; soil pools updated via `applyNutrients`.
- **Scheduler / Night caller:** Work-order completion posts applications and cash in the scheduler system set.
- **Persisted state and invariants:** Inventory and application records persisted and validated.
- **Observation / alert / recovery:** Application history read tool exposes product/rate/acres.
- **Ledger / NAV settlement:** Input cost posts once at order completion.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
