# Stage 8 — Interaction with fields, herds, machines and staff

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

Vet consultations and procedures reach real herd state and never touch crop
fields or machinery. Staff qualification is derived from persisted workers,
not caller arguments. The primary gap is the unscriped `husbandry_task
action=vet` side door (`VETR-05`); the reportable-disease guard fault
(`VETR-01`) is also on this path.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Herd mutation from `call_vet` | `manage_livestock action=call_vet` (`herdId`) | Husbandry layer; requires livestock | `callVetLivestock` clears disease (`clearHerdDisease`) and adds +10 to `healthPct` (clamped 100) | `herd.disease` removed (including quarantine); `herd.healthPct`; invariant bounds 0..100 | `clearedDisease` in data; health in `get_herd_status`/observation | `veterinary` expense + `cash` credit; `+1` vet standing | `engine/livestock/call-vet.ts#callVetLivestock`; `engine/livestock-disease.ts#clearHerdDisease` | source-verified |
| Care tasks mutate herd | `husbandry_task` (`task`) | `animalCareEntries` order 90; livestock prerequisite | `recordCareTask` applies `healthDelta` once per day; feed/water care credits reserves | `herd.care.recentTasks` (cap 20), last-fed/water/bedding/vet stamps, health | `careStatus`; observation `herdCare`; care alerts | Task cost via `CARE_EXPENSE_ACCOUNTS`; optional crew wage | `engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask`; `tools/registry/animal-care.ts#animalCareEntries` | source-verified |
| Qualified staff for routine | `manage_livestock action=dehorn` / `castrate` / `tag_id` / `hoof_trim` / `dental` (`operatorId`) | Husbandry layer | `routineOperatorSkill` reads worker skill from state; `routineProcedureQualified` requires owner or a worker with `livestock_safety`/`stockperson`; caller-supplied `skill` is echoed in `ignoredArgs` | `herd.procedures` (cap 20), `procedureSequence`; complication withdrawal treatment | `OPERATOR_NOT_QUALIFIED`/`SKILL_TOO_LOW` refusal data | `veterinary` debit; complication adds 50% | `engine/routine-husbandry.ts#routineOperatorSkill`, `#routineProcedureQualified`, `#applyRoutineProcedure`; `tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` | source-verified |
| Qualified staff for diagnostics | `run_herd_diagnostic` (`operatorId`) | `herdHealthToolEntries` order 94.2 | `routineOperatorSkill` + `minSkill`; named worker must be rested and have `stockperson` specialty; `vaccinate`/`preg_check` need `vet_assistant` certification (checked in engine) | `herd.healthProgramme.tasks`; `result`; care stamp | `get_herd_health_status`; `HEALTH_DIAGNOSTIC` notice | `veterinary` debit | `engine/herd-health-programme.ts#runHealthDiagnostic`, `#VET_ASSISTANT_CERTIFICATION`; `tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified; **VETR-02** codes |
| Herd vs field separation | `manage_livestock`, `issue_vet_script`, `euthanize_livestock`, `run_herd_diagnostic`, `schedule_sync_protocol`, `transfer_embryo` | All `domain: 'livestock'`; `manage_livestock` requires herd | None of these handlers take a `fieldId`/crop plan; they only read/write herds, `premisesId` movements, scripts and health programmes | `state.livestock`, `state.extendedSystems.*`; `state.fields` untouched | n/a | Expense accounts `veterinary`/`professional_fees` | `tools/livestock/registry-livestock.ts`; `tools/registry/animal-care.ts`; `tools/registry/herd-health.ts` | source-verified |
| Standing / trust not caller-controlled | All vet procedures and consults | n/a | Every fee/confidence path calls `getReputationScore(state, COUNTERPARTY.vet)`; no handler reads a caller `reputation`/`standing` | `state.reputation.counterparties['vet']`; `assertStateInvariants` via reputation checks | `status` publishes `vetStanding`; other reads do not | Fee/confidence changes flow through the persisted score | `reputation.ts#COUNTERPARTY`, `#getReputationScore`, `#adjustReputation`; `consultation.ts#requestConsultation`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Sale/welfare interaction | `procedureAdjustedSaleCents` and `WELFARE_MINIMUM_STANDARD` | n/a | Sale prices multiply by welfare; `WELFARE_MINIMUM_STANDARD` is the processor floor; routine/vet procedures raise welfare/health, which feeds these gates | `welfareReport`, sale gate codes | `get_welfare_report`; alerts | Always apply to downstream sale settlement, not to vet fee posting | `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; `engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | source-verified |

## Trace

1. **Direct herd mutation.** `call_vet` mutates the herd object in place
   (`livestock[index] = { ...clearHerdDisease(herd), healthPct: ... }`) and
   returns the new state, which the dispatcher commits. No fields, machines or
   schedules are touched.
2. **Staff gates from state.** `routineOperatorSkill(state, operatorId)`
   resolves either the owner (`OWNER_ROUTINE_SKILL = 1`) or a persisted worker.
   `routineProcedureQualified` checks `livestock_safety` certification or
   `stockperson` specialty; `run_herd_diagnostic` checks worker availability
   and stockperson specialty. A caller cannot supply a skill value (`ignoredArgs`
   echoes it).
3. **Preventive and reproductive actions.** Health diagnostics, sync protocols
   and embryo transfer all operate on herd state and feed real herd lifecycle
   paths (vaccination record, timed-AI booking, `embryoDonorGenetics`). They
   do not require field work.
4. **Work orders.** None of the vet actions create a scheduler work order;
   they are synchronous paid mutations. The task brief allows either direct or
   work-order paths; the direct path is the implemented one.
5. **Standing.** The persisted score is the only input to fee and reply
   confidence multipliers; `COUNTERPARTY.vet` is seeded in
   `createReputationState` via `Object.values(COUNTERPARTY)`.

## Findings touching this stage

- **VETR-01 (High)** — `call_vet` reportable guard faults.
- **VETR-02 (High)** — diagnostic guard codes fault.
- **VETR-05 (Medium)** — `husbandry_task action=vet` bypasses the script gate.
