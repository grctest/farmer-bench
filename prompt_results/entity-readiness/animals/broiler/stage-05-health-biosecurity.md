# Stage 05 — Health and biosecurity: best and worst

## Scope

Best practice is a clean brooder, fresh bedding, prompt vet care and full withdrawal compliance; worst is ignored illness, stale bedding and a biosecurity breach. Verify `recordTreatment` persists care and `withdrawalTicksRemaining` blocks a meat-chicken sale while active, `advanceHerdDisease` progresses disease and `herdWelfare` reflects condition/health, HPAI triggers a depopulation order with a 6.2-mile control zone and a once-only indemnity, a depopulated batch cannot keep gaining or be sold, and `callVetLivestock` is reachable and settles its fee through the ledger.

**Stage verdict: fully functional (source-verified).** Treatment, withdrawal, disease, welfare, HPAI and the vet path all exist and are wired to live callers.

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Record a treatment with withdrawal | `manage_livestock action=treat {product, doseMlPerHead, doseMgPerKg, route, durationDays, withdrawalTicks, animalIds?}` | `treatFollowup` | `herd.treatments` array via `recordTreatment`; per-animal `withdrawalUntil*` | `get_herd_status` `withdrawal`; `withdrawalCauseView` | no cash (dose price via inventory) | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` | source-verified |
| Withdrawal blocks sale | `manage_livestock action=sell`, `process_livestock`, `send_to_processing`, `process_animal` | `livestockSaleGate` -> `saleGateForHerd` | `withdrawalTicksRemaining` computed from `startedTick + withdrawalTicks - currentTick` | code `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` + countdown + cause | none on reject | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | source-verified |
| Disease progresses | tick | `advanceHerdDisease` | `herd.disease` (pathogen, severity, daysRemaining, quarantined, withinHerdPrevalencePct) | `HERD_PREVALENCE` notice, `quarantine` alert | mortality write-down | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Quarantine blocks every outlet | all sale outlets | `livestockSaleGate` | `QUARANTINE_BLOCK`; no head removed | code + `pathogen` | none | `src/farmbench/engine/livestock-sale-gate.ts` | source-verified |
| Welfare reflects condition/health | `get_herd_status`, observation | `herdWelfare` | `welfare.score` 0..100, `welfare.band`, issues list | `welfare` in herd detail; sale multiplier | `welfarePremiumMultiplier` on every sale | `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#welfarePremiumMultiplier` | source-verified |
| HPAI natural draw for broilers | tick (Night) | `advanceHerdDisease` (`poultryHpaiDrawEnabled: true` from `advanceHerdForTick`) | `pathogen 'high_path_ai'`, severity 1, 30-day standstill, `controlZoneMiles: 6.2` | HPAI reportable alert naming report_disease + depopulate | n/a | `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK`, `#POULTRY_HPAI_SPECIES`, `#advanceHerdDisease` | source-verified |
| HPAI report sets the farm-level zone | `manage_livestock action=report_disease {pathogen, standstillDays, severity}` | `reportDiseaseFollowup` | `herd.disease` + `extendedSystems.diseaseControlZones` via `recordDiseaseControlZone` | `standstill_status`; `CONTROL_ZONE_BLOCK` on other flocks | n/a | `src/farmbench/engine/livestock-reportable.ts#reportDisease`, `#recordDiseaseControlZone` | source-verified |
| Depopulation order removes the batch and pays indemnity once | `manage_livestock action=depopulate {head or all:true, reason}` | `depopulateFollowup` | `depopulationPlan` -> `removeHeadAndValue`, herd removed when head 0 (unless poultry cycle keeps a 0-head row) | notice `DEPOPULATION_ORDER` | cash debit / `gov_payments` credit `DEPOPULATION_INDEMNITY_RATE * valueRemoved`, livestock write-off once | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Depopulated batch cannot gain or be sold | tick / sale | `advanceHerdForTick` (head 0 -> 0 gain), `livestockSaleGate`, `sell` head checks | `head = 0`; 0 head cannot pass `head <= herd.head` | `INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR` | n/a | `advanceHerdForTick`, `registry-livestock.ts` | source-verified |
| Vet care reachable and settled | `manage_livestock action=call_vet` (requires `issue_vet_script`) | `callVetLivestock` | clears non-reportable disease, `+10` health | `VET_SCRIPT_REQUIRED`/`REPORTABLE_DISEASE_HOLD`/`INSUFFICIENT_FUNDS` codes | `veterinary` debit, `cash` credit 8,000c × reputation multiplier | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`, `registry-livestock-husbandry.ts:1628` | source-verified |
| Withdrawal cannot be bypassed by a live-sale outlet | all outlets | shared `livestockSaleGate` | `saleGateForHerd` identical on live + processing | same code | none | `src/farmbench/engine/livestock-sale-gate.ts`, both tool handlers | source-verified |
| Stale/wet bedding hurts health | tick (Night) | `advanceSpeciesChoresNight` + `beddingStalenessPenaltyPerDay` | `healthDelta -= LOW_LITTER_HEALTH_PENALTY`; care ledger penalty | `SPECIES_CHORE_MISSED`, welfare `stale bedding` | n/a | `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/livestock-tick.ts` | source-verified |

## Trace

- **Exposed:** `manage_livestock` (actions `treat`, `report_disease`, `standstill_status`, `depopulate`, `call_vet`), `issue_vet_script` (animal-care), `manage_predation`, `perform_species_chore` (`manage_litter`). Ownership is exposed through `get_herd_status`, `get_food_safety_status` (withdrawal countdowns) and observation alerts.
- **Reachable:** `call_vet` requires an issued vet script (persisted state, not a caller argument); a reportable pathogen is explicitly refused with `REPORTABLE_DISEASE_HOLD` so a routine vet visit cannot clear HPAI. `report_disease` is reachable whenever a herd exists.
- **Executed:** `recordTreatment` writes the persisted record; `withdrawalTicksRemaining` is computed from `state.clock.ticks` (no caller input). `advanceHerdDisease` runs at Night; HPAI's natural draw is enabled by `advanceHerdForTick` (`poultryHpaiDrawEnabled: true`) for `layer`/`broiler` only.
- **Effective:** the gate chain (`quarantine` before `withdrawal` before `deadstock` before `certificate` before broiler `IMMATURE_BATCH`) covers every outlet, and the same `saleGateForHerd` function is shared, so a withdrawal/disease cannot be bypassed by routing to a live-sale vs processing outlet. Welfare feeds the sale multiplier and the processor's welfare floor.
- **Observable and recoverable:** rejection codes are specific and state-preserving (`WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `REPORTABLE_DISEASE_HOLD`, `VET_SCRIPT_REQUIRED`), each naming an enabling tool; `get_herd_status` publishes the treatment countdown and cause; the HPAI alert names `report_disease` and `depopulate`.
- **Settled and durable:** treatment records and withdrawal ticks persist across phases; the depopulation indemnity is `valueRemovedCents * DEPOPULATION_INDEMNITY_RATE`, and once head hits 0 `depopulationPlan` returns `allowed: false` (`headCount > 0`), so no second indemnity can be paid; the farm-level control zone outlives the depopulated herd (`DiseaseControlZoneState`).
- **Repeatable:** a second batch can be registered and treated the same way; withdrawal records are per-herd/per-animal and expire by tick arithmetic.

## Findings

None for this stage. Note that HPAI is a reportable standstill whose depopulation is an explicit agent action (matching the post-remediation note that the natural HPAI draw is live and the standstill/zone are automatic; the order itself is operator-ordered by design and is stated in the alert).

## Regression scenarios

- **Positive:** `manage_livestock action=treat {product:'oxytetracycline', withdrawalTicks: 4}` then any sale -> `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 4`; after 4 ticks the sale is allowed; a positive HPAI draw raises the alert and `standstill_status` shows `controlZoneMiles: 6.2`.
- **Negative:** `depopulate` without an active reportable standstill -> `VALIDATION_ERROR`; a second `depopulate` on the 0-head herd -> `VALIDATION_ERROR` (no second indemnity); `call_vet` on a reportable herd -> `REPORTABLE_DISEASE_HOLD` and no fee.
