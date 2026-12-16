# Gate 10 - Repeatable and economical

Prompt `01-beef-cow-calf` | Evidence: **source-verified** design paths; **runtime-probed: none**.

Trace tuple:

- **Second cycle**: buy a new herd after cull/disposal - `buyLivestock` enforces
  `HERD_CAPACITY_CAPS` and books three days of feed/water reserve; `HerdState` ids come from
  persisted allocation; no id reuse for retired individual records
  (`src/farmbench/engine/livestock-cohorts.ts#nextGeneticsRecordSequence`).
- **Guard paths**: `livestockSaleGate` returns coded refusals instead of removing cash/head;
  `depopulation` requires an explicit count or `all: true`
  (`src/farmbench/engine/livestock-reportable.ts#depopulationPlan`).
- **Harness faults**: none established from source, but no run was executed in this audit, so
  repeatability is not demonstrated.
- **Technical vs economic**: technical support is separate from economic viability; the
  reference-year baseline is known to be marginal (CHANGELOG records profitability changes),
  and this audit claims no positive return.

Result: **NOT VERIFIED** - source paths look bounded and fail safely, but repeatability and
economics require a runtime run that was not authorized.
