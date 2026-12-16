# Stage 4 - Vaccination routing (diagnostic vs husbandry vs vet)

Verdict: **Partially functional** - the vet route bypasses the care ledger. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `run_herd_diagnostic kind=vaccinate`, `husbandry_task task=vaccinate`, `manage_livestock action=call_vet` are each registered once. |
| Reachable | pass | Herd required; the vet route additionally requires a vet script (`VET_SCRIPT_REQUIRED` names `issue_vet_script`). |
| Executed | pass | Vaccination records pathogen/efficacy through `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`; the vet route in `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` clears disease and raises health. |
| Effective | **partial** | `callVetLivestock` posts an 8,000-cent reputation-scaled fee, clears disease and adds +10 health, but never calls `src/farmbench/engine/care.ts#recordCareTask`. The care ledger (used by `careStatus`/`herdIsNeglected` and welfare scoring) therefore treats the vet-treated herd as unserved. |
| Observable / recoverable | pass | Reputation adjusts +1 on a settled visit; insufficient funds leaves state unchanged. |
| Settled / durable | pass | Ledger `veterinary` debit / cash credit; disease cleared. |
| Repeatable / economical | pass (technical) | Repeat visits allowed while health < 100 or disease present. |

## Trace

- Tools: `run_herd_diagnostic {kind:'vaccinate'}`, `husbandry_task {task:'vaccinate'}`, `manage_livestock {action:'call_vet'}`.
- Registration: `herdHealthToolEntries`, `animalCareToolEntries`, livestock husbandry.
- Handler: three distinct engine functions.
- Engine: `vaccinateHerd`, `recordCareTask`, `callVetLivestock`.
- Night caller: disease progression and care-age scoring.
- Persisted state: herd vaccination records, care ledger, disease state.
- Observation/alert: care ages and neglect flags.
- Ledger/NAV: veterinary cost.
- Exact symbols: `vaccinateHerd`, `recordCareTask`, `callVetLivestock`, `vetScriptFor`.

## Notes

PHH-11 in findings-and-fixes.md: fix `callVetLivestock` to stamp the `vet` care task (or document that the vet route is deliberately outside welfare scoring).
