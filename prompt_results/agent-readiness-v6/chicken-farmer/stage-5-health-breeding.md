# Stage 5 - Health and breeding

**Verdict: Partially functional**

Treatment, vaccination, disease reporting, standstills, movement certificates, health programmes and parasite controls all exist and persist state, and the shared sale gate enforces withdrawal/quarantine/standstill at every outlet I traced. Two defects matter for a poultry flock: deworming through `husbandry_task` records no treatment or withdrawal (CHK-10), and four species-relevant parasite actions are reachable only through the permissive `manage_livestock` dispatch because they are absent from the advertised action enum (CHK-14). Layers and broilers correctly do not breed by gestation; the hatchery is the reproduction path.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `treat` records a treatment with a withdrawal clock, enforces dose/route precision, and blocks sale until withdrawal clears | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed` |
| `call_vet` is a paid vet call that clears disease through a script and moves vet standing | source-verified | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`; handler table `registry-livestock-husbandry.ts` (line 1597) |
| `report_disease` orders a calibrated standstill; HPAI requires a live outbreak or approved evidence and cannot be declared on a healthy herd | source-verified | `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill` |
| `movement` mints a certificate from persisted history and refuses under standstill/withdrawal; avian-ban evasion is priced and can expose a contacted flock | source-verified | `#movementFollowup`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| `standstill_status` reads the persisted standstill order | source-verified | `#standstillFollowup`; `src/farmbench/engine/livestock-reportable.ts#standstillStatus` |
| `husbandry_task vaccinate` rolls vaccine efficacy from the persisted fridge excursion count and writes a vaccination only when the roll is below efficacy | source-verified | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (lines 620-648); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` |
| `husbandry_task deworm` records a `deworm` care task and health credit but no `recordTreatment` call | source-verified (defect) | `animal-care.ts` (lines 91-96 `CARE_TASK_SPECS.deworm`, husbandry invoke); the only `recordTreatment` calls are parasites, herd work, health programme, nutrition, routine husbandry and dairy mastitis |
| `manage_livestock drench` records a 48-tick withdrawal; herd-work drench records 56 ticks | source-verified | `src/farmbench/tools/livestock/registry-livestock-parasites.ts` (line 155); `src/farmbench/engine/herd-work.ts` (line 540) |
| `fec_test`, `drench`, `fly_control`, `housing_check`, `programme_status` dispatch through `manage_livestock` but are absent from the advertised enum and tool description | source-verified | `registry-livestock-parasites.ts#handleParasiteActions` called from `registry-livestock-husbandry.ts` (line 94); `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts`, line 3597) |
| `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` are registered, herd-gated, and publish due work/coverage | source-verified | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` |
| Layers/broilers cannot breed by gestation; `breed` returns a validation reason naming the hatchery | source-verified | `registry-livestock-husbandry.ts#breedLivestock` (lines 232-246); `breedingSpeciesForHerd` returns null for layer/broiler |
| The shared sale gate covers clinical sickness, arrival standstill, quarantine, material-vector episodes, control zones, withdrawal, deadstock, certificate and broiler maturity | source-verified | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Every outlet traced (live sell, cull, auction, process, processor delivery, product sale) calls the gate or the shared lot gate | source-verified | `registry-livestock.ts#sellLivestock`; `animal-care.ts#cull_livestock`/`process_livestock`; `registry-livestock-depth.ts` auction; `markets.ts#send_to_processing`/`sell_product` |

## Trace

| Route | Handler / engine mutation | Persisted state | Observation / ledger |
|---|---|---|---|
| `manage_livestock action=treat` | `treatLivestock` -> `assessTreatmentPrecision` -> `recordTreatment`; may clear mastitis at a curing dose; per-animal withdrawal stamps | `treatments`, `treatmentPrecision`, `individuals[].withdrawalUntil*` | Withdrawal readout in `get_herd_status`; sale gate blocks |
| `manage_livestock action=call_vet` | `callVetLivestock`: posts fee, clears disease via script, moves standing | `treatments`, `disease`, `vetScripts`, standing | Ledger veterinary/cash |
| `manage_livestock action=report_disease` | `reportDiseaseFollowup` -> `orderStandstill`; writes disease record, standstill days, control-zone miles for HPAI | `HerdState.disease` | `STANDSTILL_ORDER` notice; gate blocks |
| `manage_livestock action=standstill_status` | `standstillStatus(herd)` read-only | none | Response only |
| `manage_livestock action=movement` | `movementFollowup` -> `issueMovementCertificate`; appends a transfer movement with certificate id; evasion posts a fine and a violation | `movements`, `evasionMarker`, `extendedSystems.livestockEvasionFines` | Ledger fine; contacted herd may gain a disease record |
| `husbandry_task task=vaccinate` | Cold-chain roll, `vaccinateHerd` on success, care record, crew-hour gate | `vaccinations`, `care` | Health credit; no cash beyond the 5,000c task cost |
| `husbandry_task task=deworm` | `recordCareTask` only (1,500c, +1 health) | `care.recentTasks` | **No withdrawal** |
| `manage_livestock action=fec_test/drench/fly_control/housing_check/programme_status` | `handleParasiteActions`: FEC records EPG and a plan; drench records a 48-tick treatment and resistance accumulator; fly control stamps a 90-day window; housing check stamps a date | `parasiteProgramme` | Drench withdrawal shows in the sale gate |
| `schedule_health_programme` | `scheduleHealthProgramme` adds/reschedules a bounded task (max 12) | `healthProgramme.tasks` | Due alerts via `observe.ts` |
| `run_herd_diagnostic` | `runHealthDiagnostic`: skill, due, cash gates; seeded noisy result; vaccinate route calls `vaccinateHerd`; mastitis/SCC writes a treatment | `healthProgramme` results, `treatments` | Ledger veterinary/cash; `get_herd_health_status` |
| `manage_poultry action=set_eggs` (reproduction) | Hatchery path (see stage 3) | `poultryCycle.batches` | Hatch notices |

## Sale-outlet parity check

| Outlet | Gate applied | Notes |
|---|---|---|
| `manage_livestock action=sell` | `liveHeadSaleGateBlock` -> `livestockSaleGate` + lot hold + apiary hold | Broiler maturity enforced |
| `cull_livestock` | `liveHeadSaleGateBlock` | Same gate |
| `manage_livestock action=auction` | `livestockSaleGate(allowImmatureLiveSale: true)` + lot hold | Maturity intentionally bypassed |
| `process_livestock` | `livestockSaleGate` | No lot food-safety check (output is a new lot) |
| `send_to_processing` | `livestockSaleGate` | Processor acceptance/welfare/slots on top |
| `sell_product` (eggs, spent-hens, meat-chicken) | `livestockProductGateBlock` -> gate per lineage herd; lot withdrawal; residue; product-specific milk/honey/egg gates | Egg contamination refused by `lotFoodSafetyBlock` |

Recovery codes are specific and non-destructive: `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_ACTIVE`/`WITHDRAWAL_BLOCKED`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH`, `CLINICAL_SICK`, `DEADSTOCK_NOT_SALEABLE`, each paired with an enabling tool by `livestockSaleEnablingTool`.

## Findings touching this stage

- **CHK-10 (Medium)** - `husbandry_task deworm` bypasses withdrawal.
- **CHK-14 (Low)** - parasite actions are unadvertised and the advertised enum is dead.
- **CHK-05 (High, evidence)** - no fixed-seed poultry health/breeding margin was run.
