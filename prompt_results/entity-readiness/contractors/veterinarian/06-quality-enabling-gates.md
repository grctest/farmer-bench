# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The script gate, species/skill gates, healthy-herd refusal and paid care
costs are real. Two defects sit on the quality side: `husbandry_task action=vet`
is an unscriped second "vet visit" (`VETR-05`), and two legitimate diagnostic
refusals (`CERT_REQUIRED`, `TASK_NOT_DUE`) are unregistered result codes
(`VETR-02`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Brief minimum | `manage_consultation action=request` | phase `M/A/E` | trims the brief; < 12 characters → `VALIDATION_ERROR` before any write | No record/cash | n/a | none | `consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Topic scope | same | same | `health` is the only topic allowed for `vet`; out-of-scope → `VALIDATION_ERROR` with `field: 'topic'` | No record | n/a | none | `consultation.ts#SPECIALIST_TOPICS`, `#requestConsultation` | source-verified |
| Livestock prerequisite | same | same | `topic === 'health'` and no livestock → `VALIDATION_ERROR` with `reason: 'health consult requires livestock'` | No record | n/a | none | `consultation.ts#requestConsultation` | source-verified |
| Vet script gate | `issue_vet_script` → `manage_livestock action=call_vet` / `euthanize_livestock` | `issue_vet_script` in `animalCareEntries` order 92.9, `manage_livestock` order 81; both `available: livestock.length > 0` | `vetScriptFor(state, herdId, kind)` requires a live script (7 days, 24 retained); missing → `VET_SCRIPT_REQUIRED` with `enablingTool: issue_vet_script`; script costs 8,000¢ | `extendedSystems.vetScripts`; invariant validates id, kind, dates and cap | `VET_SCRIPT_REQUIRED` data contains the enabling tool | `issue_vet_script` debits `veterinary`; `call_vet`/`euthanasia` debit `veterinary` | `engine/livestock-husbandry.ts#vetScriptFor`, `#issueVetScriptForState`, `#VET_VISIT_FEE_CENTS`; `tools/registry/animal-care.ts#issue_vet_script` | source-verified |
| Healthy-herd refusal | `manage_livestock action=call_vet` | same handler | `(healthPct ?? 100) >= 100 && disease === undefined` → `VALIDATION_ERROR` with `reason: 'herd is already at full health'` | No state/cash change | Refusal data only | none | `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Reportable-disease guard | `manage_livestock action=call_vet` | same handler | `isReportablePathogen(herd.disease.pathogen)` → `REPORTABLE_DISEASE_HOLD` with `enablingTool: manage_livestock action=report_disease` | No state/cash change | Intended refusal is lost at dispatch | none | `engine/livestock/call-vet.ts#callVetLivestock`; `engine/livestock-reportable.ts#isReportablePathogen` | source-verified; **VETR-01** |
| Restricted treatment gate | `manage_livestock action=treat` (and herd-work drench) | Husbandry handler | `assessTreatmentPrecision` requires a live `vet_visit` script for restricted products; otherwise `VET_SCRIPT_REQUIRED` | Treatment not recorded | `complianceCode: VET_SCRIPT_REQUIRED` | none | `engine/livestock-husbandry.ts#assessTreatmentPrecision`; `tools/livestock/registry-livestock-husbandry.ts#treatLivestock` | source-verified |
| Care-task cost and qualification | `husbandry_task` (`task`: feed/water/…/vet/dispose/…) | `animalCareEntries` order 90; `available: livestock.length > 0`; `prerequisite: livestock` | `CARE_TASK_SPECS[task]` gives cost, hours and `healthDelta`; crew hours checked against `phaseCapacity`; one per task per phase; worker skill/specialty checked for hired hands; `vet` costs 15,000¢ and adds +5 health | `herd.care.recentTasks` capped at 20; health clamp 0..100 | `careStatus` and care alerts | `postLedgerEntry` debits the task account (`veterinary` for `vaccinate`/`deworm`/`foot_trim`/`vet`), credits `cash` | `engine/care.ts#CARE_TASK_SPECS`, `#CARE_EXPENSE_ACCOUNTS`, `#recordCareTask`; `tools/registry/animal-care.ts#animalCareEntries` | source-verified; **VETR-05** for `vet` semantics |
| Routine procedure gate | `manage_livestock action=dehorn` / `castrate` / `tag_id` / `hoof_trim` / `dental` / `pen_cleaning` | `HUSBANDRY_ACTION_HANDLERS` | `applyRoutineProcedure` checks `procedureAllowsSpecies`, `operatorSkill >= minSkill`, and `routineProcedureQualified` for `dehorn`/`castrate` (owner or a `livestock_safety`/`stockperson` hand) | `herd.procedures` capped at 20; complication adds 14-day withdrawal; `healthPct` delta | `OPERATOR_NOT_QUALIFIED` names `manage_workforce`; `SKILL_TOO_LOW` names `train_worker` | `veterinary` debit × head, `cash` credit; complication adds another 50% charge | `engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#applyRoutineProcedure`, `#routineProcedureQualified`; `tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` | source-verified |
| Preventive diagnostic gate | `run_herd_diagnostic` (`kind`: vaccinate/preg_check/lameness_score/fec/scc) | `herdHealthToolEntries` order 94.2; `available: livestock.length > 0`; `prerequisite: livestock` | `runHealthDiagnostic` checks `operatorSkill >= minSkill`; `vaccinate`/`preg_check` need the `vet_assistant` credential for a named worker; task must be scheduled and due unless `allowEarly`; charges `HEALTH_TASKS[kind].costCents` | `herd.healthProgramme.tasks` cap 12; `result`, `scc`, `vaccineEffective`; care task stamp | `HEALTH_DIAGNOSTIC` notice; `get_herd_health_status`; overdue alerts | `veterinary` debit, `cash` credit; costs 2,500/1,800/900/1,200/800¢ | `engine/herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic`; `tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified; **VETR-02** for unregistered codes |

## Trace

1. **Cheap, immediate gates.** MIN brief length, topic scope and livestock
   presence reject before any state mutation in `requestConsultation`.
2. **Script-mediated actions.** `issue_vet_script` is the only writer of
   `extendedSystems.vetScripts`; `vetScriptFor` is the single read authority.
   `call_vet` and `euthanize_livestock` cannot proceed without a matching
   kind. Restricted treatment uses the same authority.
3. **Routine procedures.** `ROUTINE_PROCEDURES` prices dehorn 2,200¢, castrate
   1,800¢, tag_id 600¢, hoof_trim 1,400¢, dental 900¢ and pen_cleaning
   1,200¢, per head for the invasive actions. They are not free; they also
   create a complication roll and possible withdrawal.
4. **Preventive diagnostics.** Scheduling is free; running is paid and
   skill/cert gated. Their cost table matches the prompt's 2,500/1,800/900/
   1,200/800¢ list.
5. **Open problems.** (a) `husbandry_task action=vet` charges 15,000¢ for +5
   health with no script and no disease clear — an unscriped side door to a
   "vet visit" that does not meet the published `call_vet` contract
   (VETR-05). (b) `CERT_REQUIRED` and `TASK_NOT_DUE` returned by
   `runHealthDiagnostic` become `HARNESS_ERROR` at dispatch (VETR-02).

## Findings touching this stage

- **VETR-01 (High)**, **VETR-02 (High)**, **VETR-05 (Medium)**.
