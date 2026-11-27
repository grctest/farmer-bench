# Findings and fixes — `crop protection SKUs`

## F-01 — Prompt cites a nonexistent symbol `applySpray` (Low)
Live symbols are `crop-operations.ts#applySprayWorkOrder:965` / `applySprayWorkOrderCore:532`; effects are consumed through completed work orders.
- **Fix.** Update the prompt/design docs to name `applySprayWorkOrder` and `resistanceFactorAfterSpray`.
- **Positive regression.** Documentation symbol lookup resolves to an exported symbol.
- **Negative regression.** No audit continues to cite a stale helper as the handler.

## F-02 — Strict-label mode is opt-in (Medium)
`strictLabelMode` hard-blocks pollinator/max-rate/uncertified-RUP/high-wind reasons only when passed (field-work.ts:145 description); standard mode still books the pass at a price.
- **Fix.** Publish which label reasons are price-only versus hard-blocked in `get_field_status`.
- **Positive regression.** Agent sees the exact violation set before booking.
- **Negative regression.** No silent pricing of a compliance-critical violation.

## F-03 — Economics not attributable (Low, evidence gap)
No source-only method isolates spray SKU profit for seed 1001.
- **Fix.** Add a counterfactual probe artifact with a fixed seed and explicit SKU attribution.
- **Positive regression.** Probe reports spray-attributable margin.
- **Negative regression.** No generic reference profitability is presented as entity profitability.

## Non-findings
Catalog identity, ordering, inventory debit, label/PHI/REI/buffer gates, duplicate detection, resistance effects, observation, ledger and invariants are source-live and consequential.
