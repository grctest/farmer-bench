# Findings and fixes

Counts: Critical 0, High 0, Medium 0 open, Low 0.

## Carried-forward item now verified resolved

- **F25-01 (prior Medium):** the note claimed `specialtyContractDeadlines` has no caller and that `namedDeadlines` scans only `state.market.contracts`, so signed specialty deliveries never appear. Current source:
  - `specialtyContractDeadlines` no longer exists anywhere in `src/` (grep across the workspace finds it only in prompt/prior-report text) - the dead helper was removed.
  - `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:577-593`) now iterates `signedSpecialtyContractsFor(state)?.contracts`, skips non-signed, already-settled or undated contracts, and pushes `specialty:delivery:<id>` with enabling tool `settle_specialty_contract`.
  - `src/farmbench/engine/observe-views.ts:4468` consumes `namedDeadlines` in the observation.
  - **Evidence:** source-verified. **Regression:** sign a specialty contract with a delivery day -> the observation deadline list contains `specialty:delivery:<contractId>`; after settlement it disappears.

## New findings

None. The stages inspected (contracting, seed/refuge, production, harvest identity, settlement, deadline observation) enforce state-derived gates and echo caller economic labels as ignored; no defect was established in this pass.
