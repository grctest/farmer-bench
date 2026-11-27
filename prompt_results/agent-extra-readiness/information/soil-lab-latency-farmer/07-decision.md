# Stage 7 — Decision

## Question

Does the nitrate credit change a real `fertilise_field` nitrogen rate?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:15-17` frames soil testing as turning information into targeted inputs; `lat.md/nutrient-herd-detail.md#Recommendations:13-17` describes the MRTN band that the credit adjusts. `lat.md/tool-domains.md#Schema fallbacks:31-41` requires the dispatch schema to agree with the handler argument surface.

## What works

- The credit-adjusted recommendation is computed after availability and reaches a real tool consumer: `get_corn_mrtn_n_rate_band` subtracts `nitrateCreditLbAc` from the min/max (`observe.ts:680-687`), and `P1` observed base 135 → 107.900062875 with `lbPerAcre:27.0999`.
- The adjusted rate can be applied to a real work order. `P4` (seed 1, mirror): after buying `fertilizer-n` and waiting for availability, `fertilise_field({fieldId:'F-001', productId:'fertilizer-n', rate_lb_ac:103.3834066875})` returned `ok:true` and created `WO-001 operation:'fertilize' status:'active' rate:103.3834066875`, down from the unadjusted base 135. `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:383-466`) accepts that rate and reserves inventory.
- The credit therefore is decision-relevant — but only through an advisory tool whose number the agent must copy into a separate mutation.

## What is broken or missing for an AI agent

- **`fertilise_field` never reads a soil-test credit.** `createFertilizerWorkOrder` uses only `rateLbPerAcre`/`rate_lb_ac` or a planned zone prescription (`:422-466`); there is no `soilTestNitrateCredit` edge in its live-caller chain. An agent that fertilises without first calling `get_corn_mrtn_n_rate_band` gets no credit at all, even though the early submission path already added N to soil (Stage 5).
- **The dispatch schema and handler disagree on the rate key.** `src/farmbench/tools/registry.ts#TOOL_ARG_ALIASES:263-267` and the generated schema accept `rate_lb_ac` or `rateLbPerAc`; the handler reads `rateLbPerAcre` or `rate_lb_ac`. `P3`: `rate_lb_ac` works; `rateLbPerAc` passes validation but the handler sees no rate (`VALIDATION_ERROR 'rate must be finite and positive…'`); `rateLbPerAcre` is handler-valid but rejected by the schema (`must have required property 'rate_lb_ac'…`). A native tool caller following the published camelCase schema is silently unable to set the rate.
- **Precision-grid prescriptions are P/K only.** `precisionGridPrescription` builds prescriptions with `nutrients:['phosphorus','potassium']` (`field-work.ts:1343`), so the grid soil test never generates an N prescription that `fertilise_field` could consume automatically.

## Fix

1. Add a `creditSource:'soil_test'` option (or auto-apply the latest available, unexpired credit) to `createFertilizerWorkOrder` so a fertilise decision can consume the credit without a manual copy from the advisory tool.
2. Align the schema and handler: make `rateLbPerAc` and `rateLbPerAcre` both valid schema keys and have the handler read both (plus `rate_lb_ac`) before falling back to a prescription; add a seed-1 probe for each key form to `tests/`.
3. Optionally include `nitrogen` in `precisionGridPrescription` nutrients so grid tests can emit a credit-aware N prescription.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band:565-715`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:383-466`; `src/farmbench/tools/registry.ts#TOOL_ARG_ALIASES:263-267`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:247`; `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1317-1365`; `P1`, `P3`, `P4` fields `band.minimumRateLbNPerAcre`, `fert.code`, `workOrders`.
