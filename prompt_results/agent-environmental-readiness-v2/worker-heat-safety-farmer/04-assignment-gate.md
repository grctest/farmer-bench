# Stage 4 — Assignment gate

`evaluateWorkSafety` refuses uncertified assignments and `recordSafetyIncident` books a real ledger/cash loss. **Works.** [source-verified] [runtime-probed]

- Gate `evaluateWorkSafety` returns `REGULATORY_BLOCK` / `LABEL_VIOLATION` / `OK`; spray needs `sprayer_applicator`, pesticide handling needs `wps_handler`, truck transport needs `cdl` when `cdlRequired`, equipment operation needs `equipment_training` — `src/farmbench/engine/safety.ts:71-116`.
- Live consumer: work-order activation refuses spray without `sprayer_applicator` (`src/farmbench/tools/registry-work-order-activation.ts:362-394`) and task assignment calls the same gate (`src/farmbench/engine/task-assignments.ts:310`).
- Runtime probe: `evaluateWorkSafety({task:'equipment_operation',certifications:[]}) → {code:'REGULATORY_BLOCK', reasons:['equipment_operation needs equipment-specific training']}`; with `['equipment_training'] → OK`. [runtime-probed]
- `recordSafetyIncident` increments `state.safety.incidents`, posts a `professional_fees` debit / `cash` credit of up to 5,000 cents bounded by available cash, and appends a `SAFETY_INCIDENT` notice — `src/farmbench/engine/safety.ts:156-214`. Live caller: bin-entry denial path in `src/farmbench/tools/registry/operations.ts:618-632`.
- Forged certification/PPE flags are not accepted: `resolveBinEntrySafety` ignores caller-attested oxygen/harness/observer values (`operations.ts:601`), and certification checks read persisted worker records. [source-verified]

Verdict: gate and loss posting are real, not advisory.
