# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

**Section-3 stages covered:** 9 (duties and interactions with herds/crops/machines/stakeholders), 7 (safety/PPE/biosecurity effectiveness).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Skill/specialty at diagnostic | `herd-health-programme.ts#runHealthDiagnostic` L209–368 — state-derived skill from `routineOperatorSkill`, `CERT_REQUIRED` for vaccinate/preg_check; `registry/herd-health.ts` L91–108 ignores caller `operatorSkill` | source-verified |
| Real health programme effect | `runHealthDiagnostic` writes `healthProgramme.tasks[].status/result`, SCC/mastitis+treatment, vaccination through `livestock-disease.ts#vaccinateHerd`, vet/cash ledger L362+; `recordCareTask` (`care.ts` L515–592) applies `healthDelta` and diagnostics | source-verified |
| BCS scoring | `livestock-depth.ts#bodyConditionScore`/`#bcsTrend`/`#nextBcsHistory`; `care.ts#recordStateDiagnostics` L255–289 writes `bcs` diagnostic from `conditionScoreHistory`; `herd-work.ts#runWeighSession` seeds BCS history | source-verified |
| FEC drench effect | `registry-livestock-parasites.ts#fec_test` L35–104 writes `parasiteProgramme.fecEpg`; `#drench` L106–189 writes treatment + `healthPct + efficacy*2` + `drenchPlanId` but **leaves `fecEpg` unchanged**; `herd-work.ts#runDrenchDecision` L476–575 writes treatment + resistance accumulator, not `fecEpg` | source-verified |
| Footbath/shear relief | `livestock-husbandry.ts#recordFootbath` L153, `#footbathOrdinalFor` L125, `#shearReliefActive` L1800, `#shearingYield` L1816; lameness notice L537–550 and nightly strike/heat effects L848–904, L232 | source-verified |
| Quarantine/movement | `livestock-disease.ts#advanceHerdDisease` stamps quarantine; `livestock-movements.ts#appendHerdMovement` L (HERD_MOVEMENT_CAP 256), `#issueMovementCertificate`, `IGNORED_MOVEMENT_CLEAR_FLAGS` L91; `livestock-sale-gate.ts#QUARANTINE_BLOCK` L535–550; `care.ts#recordStateDiagnostics` writes `quarantine` diagnostic L283–289 | source-verified |
| Deadstock disposal/biosecurity | `care.ts#careTaskClaimedThisTick`/`#recordDisposalCareTask` L746–751; `animal-care.ts#husbandry_task` dispose L677–724 (render/compost with fresh-pile gate); `livestock-husbandry.ts#disposalCompoundCharge` L1631–1645 + `#DISPOSAL_COMPOUND_PATHOGEN` L1526 with concrete outbreak posting L1691–1770 | source-verified |
| Skill into outcomes | `workerSkillFactor` consumed only by `planChore` work quality + harvest/milking settlement; not by `runHealthDiagnostic`, `runDrenchDecision`, BCS/footbath/shear/disposal | source-verified |
| Sale-gate parity | `livestock-sale-gate.ts` — standstill/control-zone/quarantine/withdrawal/traceability/deadstock/certificate/immature-batch codes; `livestockSaleEnablingTool` map L134; all live/product/processor outlets funnel through it | source-verified |
| Caller-label resistance | `registry/herd-work.ts` ignores `skill`/`fecEpg`/`daysSinceFec`; `registry/herd-health.ts` ignores `operatorSkill`; `herd-work.ts#runWeighSession` refuses inventing weight; `registry-livestock-parasites.ts` uses state-derived `fecEpg` | source-verified |

## Trace

- **Public tool/action & schema:** `run_herd_diagnostic {herdId, kind, operatorId, allowEarly}`; `manage_herd_work {action:'drench'|'weigh'|'trim', sessionId, product, operatorId}`; `husbandry_task {task:'vaccinate'|'deworm'|'foot_trim'|'shear'|'inspect'|'vet'|'dispose', herdId, operatorId, method}`; `manage_livestock {action:'fec_test'|'drench'|'footbath'|'move'|'quarantine'...}`; `manage_livestock action:sell`, `send_to_processing`, `sell_product`.
- **Registration/availability:** `run_herd_diagnostic`/`manage_herd_work` in `LIVESTOCK_ONLY_TOOLS`, M/A/E, `available: state.livestock.length > 0` for diagnostic; `husbandry_task` in `animalCareToolEntries`.
- **Handler → engine mutation:** `runHealthDiagnostic` mutates `HerdState.healthProgramme`, `scc/mastitis/treatments`, `disease` via `vaccinateHerd`, and posts vet/cash; `runDrenchDecision` mutates `herdWork.sessions/drenchResistance/lastDrenchProduct` and appends a treatment; `recordCareTask` mutates `herd.care.recentTasks`, care age stamps and `healthPct`; `recordFootbath` stamps `parasiteProgramme.lastFootbathOrdinal/footbathRotationId`; `recordCareTask('dispose')` pairs death ordinals so the compounding clock stops.
- **Scheduler/Night caller:** `advanceHerdWorkNight` (`herd-work.ts`) warms the vaccine fridge; Night `advanceStandingDuties` stamps diagnostics; `advanceHerdForTick` derives clinical-sick/quarantine/prevalence; `care.ts#recordStateDiagnostics` runs nightly via tick helpers.
- **Persisted state/invariants:** `healthProgramme`, `care.diagnostics` (cap 12), `parasiteProgramme`, `disease.quarantined`, `movements` (cap 256), `treatments`, `drenchResistance`; validated by `invariants-livestock.ts`, `invariants-extra.ts`, `invariants-foundation.ts`.
- **Observation/alert:** `herdHealthAlerts`, `herdWorkAlerts`, `standingDutyAlerts`, `speciesChoreAlerts`, `biosecurity:standstill:<herd>` (`observe-alerts.ts` L3231), `get_herd_status` care ages/diagnostics, `CrewReadinessObservation`.
- **Ledger/NAV:** day paths post `veterinary/professional_fees/feed/losses`/cash; treatments carry withdrawal that gates sale; disposal compounding posts once-keyed losses; Night roster path posts no care supply cost (STK-01).
- **Exact symbols:** `runHealthDiagnostic`, `recordCareTask`, `recordStateDiagnostics`, `runDrenchDecision`, `drenchEfficacy`, `recordFootbath`, `shearReliefActive`, `disposalCompoundCharge`, `livestockSaleEnablingTool`, `workerSkillFactor`.
- **Evidence class:** source-verified (all rows).

## Assessment

**Partial.** BCS diagnostics, footbath/shear relief, quarantine, movement paperwork, deadstock disposal compounding and every sale outlet are real and state-derived. Two effectiveness gaps: **STK-01** (Night duties deliver health effects without supply cost) and **STK-03** (neither drench path reduces `fecEpg`, so the recorded parasite load and the drench-advised threshold persist despite treatment). **STK-04**: `workerSkillFactor` improves chore work quality and harvest/milking settlement but does not alter herd-health diagnostic or drench outcomes, so a high-skill stockperson has no health-outcome advantage beyond the 0.5 gate.

## Findings raised here

STK-01 (High), STK-03 (Medium), STK-04 (Low).
