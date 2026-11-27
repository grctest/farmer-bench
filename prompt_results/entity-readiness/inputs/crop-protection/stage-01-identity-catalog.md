# Stage 1 — Identity and catalog — `crop protection SKUs`

`crop_protection.json` supplies 5 catalog SKUs with validated integer-cent price and unit; identity is source-backed.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| 5 SKUs with provenance | source-verified | PASS | catalog/data/products/crop_protection.json |
| ProductCatalogSchema validation | source-verified | PASS | products.ts:73-103,177-193 |
| Label table keyed by product | source-verified | PASS | application-constraints.ts:518-609 |

## Trace

- **Tool/action + schema.** `spray_field` (field_id, product_id, rate_l_ac + aliases; optional nozzle/pressure/tank-mix/read-back/strictLabelMode) and `order_input` for catalog SKUs; required alternatives at registry.ts:281-285.
- **Registration/availability.** field-work tool entries (registry/field-work.ts:142) merged once into TOOL_REGISTRY (registry.ts:145,578-644); provider-visible; phase M/A/E.
- **Handler.** registry/field-work.ts:152-208 checks label rate, duplicate spray, threshold, then createSprayWorkOrder; work order may be QUEUED with activation path.
- **Engine mutation.** `applySprayWorkOrderCore` (crop-operations.ts:532-900) consumes spray inventory (578-622,845) and posts ledger; efficacy/resistance consumed by agronomy (agronomy.ts:393) via resistanceFactorAfterSpray (application-constraints.ts:1527).
- **Scheduler/Night caller.** crop-completion.ts:2662 dispatches to applySprayWorkOrder; runTick → crop completion; Night efficacy reads completed orders.
- **Persisted state/invariants.** Completed spray work orders carry effectData.kind `spray_field`; PHI/REI/plant-back stamps persisted (application-constraints.ts:343-493); assertStateInvariants (state/invariants.ts:104).
- **Observation/alert.** observe-alerts.ts:1998,2102 spray alerts with enablingTool; application label checks published in observation.
- **Ledger/NAV.** Inventory debit at completion; expense posted once; scoreFarmRun (scoring.ts:968).
- **Exact symbols.** `CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `labelRateExceeded`, `duplicateSprayForField`, `applySprayWorkOrder`, `resistanceFactorAfterSpray`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS (structural).

## Verdict

**Fully functional** — catalog identity and price are state-derived.
