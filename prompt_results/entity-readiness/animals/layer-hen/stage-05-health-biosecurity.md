# Stage 5 - Health and biosecurity: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` treat/vaccinate actions; `call_vet` via `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | source-verified | pass |
| Reachable | `callVetLivestock` is registered by `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | source-verified | pass |
| Executed | `src/farmbench/engine/livestock-health.ts#recordTreatment` persists a course; `withdrawalTicksRemaining` gates sales | source-verified | pass |
| Effective | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` advances infection; HPAI draw is enabled for layers at `POULTRY_HPAI_ANNUAL_RISK` 0.001/yr in `realism_v1` (`poultryHpaiDrawEnabled: true` from `advanceHerdForTick`) | source-verified | pass |
| Observable | `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` publishes a state-owned flag; `CLINICAL_SICK_CODE` names the refusal | source-verified | pass |
| Settled | Vet fee posts from the freshly posted ledger; depopulation indemnity is state-derived | historical (prompt note) / not re-probed | unproven |
| Repeatable | Control-zone block persists until standstill ends | source-verified (sale-gate codes) | pass |

**Trace.** `treat` -> `recordTreatment` -> withdrawal stamp -> `livestockSaleGate` (`WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `STANDSTILL_BLOCK`, `CLINICAL_SICK`) -> every outlet. `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` and `livestockSaleEnablingTool` name the remedy.

**Verdict.** Partial: the gates are live at source; the HPAI depopulation/indemnity path was verified only through its enabling code and prompt notes, not executed.
