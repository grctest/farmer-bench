# Stage 6 — Documents and gates

Does a missing filed document or failed `cleanoutComplete` / identity gate block the contract sale through the dispatcher, naming the enabling tool?

**Verdict: advisory-only.** A missing filed document does block with an enabling tool, and missing variety does block, but every document is self-certified by `file_specialty_document`, the florist cleanout gate is waived, and the lot is never checked for cooler holding at settlement.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Cases `C_missing_document`, `L_no_docs_self_certify`, `D_missing_variety`, `K_lot_not_in_cooler`, `A_honest`.

Observed results:

- `C_missing_document` (3 of 4 docs filed): `MISSING_DOCUMENT`, `missing: ['cool_holding_log']`, `enablingTool: 'file_specialty_document'`, cash delta **0**, lot quantity 100 unchanged.
- `L_no_docs_self_certify`: all four docs filed with no sampling/grading/cool-holding state; settlement `OK`, payable **66,800c**, `identityGates.allMet: true`, but `cleanoutEvidence: 'no_evidence'`.
- `D_missing_variety`: `IDENTITY_GATES_FAILED`, `failed: ['approvedSku']`, `enablingTool: 'sample_lot'`, cash delta **0**, lot unchanged.
- `K_lot_not_in_cooler`: lot had no `storageStructureId`; settlement still `OK` for **6,680c** because `flowerCoolingGate(state)` checks only that some serviceable cooler exists. `saleConditionProvenance` echoed lot setpoints instead of verifying a hold.

## Source inspected

- `src/farmbench/tools/registry/markets-specialty.ts#file_specialty_document`
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (document check inside `if (contractId.length > 0)`)
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
- `src/farmbench/engine/specialty-contracts.ts#cleanoutEvidenceStatus`
- `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`
- `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (state-level only)
- `src/farmbench/engine/infrastructure-assets.ts#flowerLotCoolingGate` (not called from settlement)
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (florist documents have no `cleanout_log`)

## Findings

- **F-05 (advisory-only)**: `grade_certificate`, `delivery_slot` and `cool_holding_log` are not consumed by `specialtyIdentityGates`; only `variety_record` activates a gate. `cleanoutEvidence` is computed and displayed but never affects florist eligibility because the florist document list omits `cleanout_log`.
- **F-07 (advisory-only)**: the settlement cooling check uses `flowerCoolingGate(state)` (any cooler) rather than `flowerLotCoolingGate(state, lot)`; a lot outside a cooler still settles.
- **F-01 (mint defect)**: with no `contractId`, the document check is skipped entirely and the full premium is paid.
