# Stage 1 — Tool exposure

**Claim under test:** the observe tool is registered, routed, and callable from a fixed-seed run.

**Source-verified.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 301, `get_observation`) → `src/farmbench/tools/registry.ts` line 80 import / line 125 spread into `TOOL_REGISTRY`; dispatcher path is `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolCore` (`lat.md/tools.md#Tool registry`, `#Dispatcher sessions`). Deadlines are a field of the observation (`src/farmbench/engine/observe.ts#Observation.deadlines`, line 2178).

**Runtime-probed.** Direct `buildObservation(state, {seed:'1'})` at day 1 returned 6 deadlines: `lease_rent:lease-rent-home_place_40-0-1`, `filing:insurance_sales_closing`, `lender:review:0`, `filing:property_tax_installment_1`, `labour_filing:minimum_wage_report:0`, `insurance:rma:dec10_cutoff`. No dispatcher round was executed.

**Verdict:** PASS (source-verified); dispatcher call NOT PROBED.
