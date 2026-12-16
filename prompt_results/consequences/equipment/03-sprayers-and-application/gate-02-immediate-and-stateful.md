# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `spray_field` / `create_spray_work_order` |
| Handler | `registry-work-orders.ts#createSprayWorkOrder` |
| Engine mutation | `crop-operations.ts#applySprayWorkOrder` applies efficacy, crop damage, carryover, resistance; `sprayer-hygiene.ts#recordSprayResidue` writes the machine residue mode; `#recordContamination` writes per-machine/per-field debits on an unclean override |
| Persisted state | residue product/mode/day, contamination maps, field herbicide carryover/resistance, crop stand quality, product inventory |
| Observation | contamination and efficacy values in product-manage reads; drift complaint notice |
| Recovery | cleanout, legal rinsate, recalibration |
| Buyer/disposal gate | refusal reads the persisted debits |
| Ledger/NAV | product and waste costs post |
| Exact source symbol | `crop-operations.ts#applySprayWorkOrder`; `sprayer-hygiene.ts#recordSprayResidue` |
| Evidence class | source-verified |

**Verdict: PASS.**
