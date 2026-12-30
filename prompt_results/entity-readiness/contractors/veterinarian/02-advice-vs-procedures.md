# Stage 2 — What it actually does versus what it only records

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

A paid vet consultation produces only an advisory suggestion on the
`consult.reliability` stream and never mutates herd health. The real health
change requires a separately booked procedure (`call_vet`, pregnancy check,
assisted birth, euthanasia, routine procedure, care task or diagnostic). Two
findings touch this boundary: the reportable-disease guard path is an
unregistered code (`VETR-01`) and `husbandry_task action=vet` is an unscriped
parallel "vet visit" (`VETR-05`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Advice only | `manage_consultation action=request` (also alias `request_consultation`) | `consultationToolEntries` (order 92.6), `consultationAliasToolEntries` (92.61); phase `M/A/E`; no prerequisite | `requestConsultation` writes a `ConsultationRecord`; `advanceConsultationNight` resolves it | `extendedSystems.consultations.requests[].suggestion`, `.confidence`, `.conflictNoted`, `.briefQuality`; no `state.livestock` write in either function | `consultationAlerts` (pending → ready); `CONSULT_REPLY_READY` notice | `postLedgerEntry` debits `professional_fees` 25,000 × standing; nothing on reply | `consultation.ts#requestConsultation`, `#advanceConsultationNight`, `#consultationAlerts` | source-verified |
| Real vet visit | `manage_livestock action=call_vet` (`herdId`, optional `herd_id`) and `issue_vet_script` (`herdId`, `kind`: `vet_visit` / `euthanasia`) | `manageLivestock` → `manageLivestockHusbandry` → `HUSBANDRY_ACTION_HANDLERS.call_vet`; `issue_vet_script` in `animalCareEntries` (order 92.9); available with livestock | `issue_vet_script` charges 8,000¢ and appends a script; `callVetLivestock` requires `vetScriptFor(...,'vet_visit')`, then clears disease and adds +10 health | `extendedSystems.vetScripts` (7-day validity, cap 24, invariant-checked); `herd.disease` removed; `herd.healthPct` clamped to 100 | `VET_SCRIPT_REQUIRED` on missing script; `VALIDATION_ERROR` on a healthy herd; `OK` data contains `feeCents`/`clearedDisease` | `postLedgerEntry` debits `veterinary`, credits `cash` (8,000 × vet-standing multiplier); `adjustReputation(COUNTERPARTY.vet, +1)` | `engine/livestock/call-vet.ts#callVetLivestock`; `engine/livestock-husbandry.ts#vetScriptFor`, `#VET_VISIT_FEE_CENTS`; `tools/registry/animal-care.ts#issue_vet_script`; `tools/livestock/registry-livestock-husbandry.ts#HUSBANDRY_ACTION_HANDLERS` | source-verified |
| Real vet visit guard | `manage_livestock action=call_vet` on a reportable pathogen | Same handler; reportable check runs before fee and mutation | `callVetLivestock` returns `REPORTABLE_DISEASE_HOLD` with `enablingTool: manage_livestock action=report_disease` | No state change; invariant cluster unchanged | No `CONSULT_REPLY_READY` or advice created | No ledger posting | `engine/livestock/call-vet.ts#callVetLivestock`; `engine/livestock-reportable.ts#isReportablePathogen` | source-verified; **VETR-01** (code not registered) |
| Pregnancy check | `manage_livestock action=pregnancy_check` | Husbandry handler table | `pregnancyCheckLivestock` records a `preg_check` outcome and charges 1,500¢ | `healthProgramme.tasks[kind='preg_check']`, `care.diagnostics` history; bounded | Result `bred`, `daysBred`, `pregCheckRecordId` | debit `veterinary`, credit `cash` 1,500¢ | `tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock` | source-verified |
| Assisted birth | `manage_livestock action=assist_birth` (`method` = `jack` default / `vet` / `section`) | Husbandry handler table | `assistBirthLivestock` adds the calf or loses it, updates dam health, records a birth/death movement | `herd.breeding`, `daysSinceBirth`, colostrum reserve, individuals/cohorts | `DYSTOCIA_LOSS` or `OK`; calving-risk alert from observation | Charges 3,000¢ (`jack`) / 12,000¢ (`vet`) / 35,000¢ (`section`) to `veterinary`, credits `cash` | `tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`; `engine/livestock-ration.ts#ASSIST_FEES_CENTS` | source-verified |
| Euthanasia | `euthanize_livestock` (`herdId`, `headCount`/`count`, `reason`; optional animal scope) | `animalCareEntries` order 93; available with livestock | Requires a `kind:'euthanasia'` script, removes head, records write-off and a `dispose` care task | `herd.head` reduced, write-off ledger entries, movement `death`, care record | `VET_SCRIPT_REQUIRED` if no script; `INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR` guards | 15,000¢ vet fee + 2,500¢/head disposal, standing-scaled, to `veterinary`; `+1` vet standing | `tools/registry/animal-care.ts#euthanize_livestock`; `engine/livestock-value.ts` write-off; `engine/livestock-movements.ts#appendHerdMovement` | source-verified |
| Procedure vs advice isolation | Both paths above | No shared handler beyond state | `advanceConsultationNight` never reads/writes `herd.disease` or `herd.healthPct`; procedure handlers never create `ConsultationRecord` | `ConsultationRecord` arrays and `livestock` are separate state slices | Advice names a next action; procedures produce herd state | Consultation fee uses `professional_fees`; procedures use `veterinary` | `consultation.ts#advanceConsultationNight`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |

## Trace

1. **Consultation only records advice.** `requestConsultation` stores
   `specialistId`, `topic`, `brief`, `briefQuality`, `arrivalYearIndex/day`,
   `conflictOfInterest`, and takes the fee. `advanceConsultationNight`
   recomputes `confidence` and `suggestion` and adds a `CONSULT_REPLY_READY`
   notice. It does not touch `state.livestock`. There is no path from a
   consultation into `clearHerdDisease` or any health raise.
2. **The real health change is a procedure.** `callVetLivestock` in
   `engine/livestock/call-vet.ts` requires a persisted `vet_visit` script,
   rejects a full-health/no-disease herd and reportable pathogens, charges the
   published fee, then sets `healthPct = min(100, healthPct + 10)` and applies
   `clearHerdDisease` (which removes the `disease` object, including its
   `quarantined` flag). It is wired to `manage_livestock action=call_vet`.
3. **Other procedures are distinct.** pregnancy check, assisted birth and
   euthanasia have their own handlers; routine procedures are in
   `engine/routine-husbandry.ts`; care tasks are in `engine/care.ts`;
   diagnostics are in `engine/herd-health-programme.ts`.
4. **No silent substitution.** No procedure writes a `ConsultationRecord`,
   and no consultation writes herd state. The failure modes are in the two
   findings, not a cross-wired shortcut.

## Findings touching this stage

- **VETR-01 (High)** — `REPORTABLE_DISEASE_HOLD` unregistered → harness fault.
- **VETR-05 (Medium)** — `husbandry_task action=vet` is an unscriped vet-like
  care action that does not clear disease.
