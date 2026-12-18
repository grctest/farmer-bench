# Stage 5 - Health and biosecurity: best and worst

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Best practice is a clean coop, fresh bedding, a vet call when sick and full
withdrawal compliance; worst is stale bedding, ignored illness and a biosecurity
breach. `recordTreatment` must persist a treatment and
`withdrawalTicksRemaining` must block egg/spent-hen sales while active.
`advanceHerdDisease` must progress disease and `herdWelfare` reflect condition
and health. The defining catastrophe is HPAI: depopulation, a 6.2-mile control
zone, an indemnity computed from source truth, a depopulated herd that cannot
lay or be sold, and a reachable, ledger-settled `callVetLivestock`.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock action=treat` (product, doseMlPerHead, route, withdrawalTicks, animalIds), `action=call_vet`, `action=report_disease`, `action=standstill_status`, `action=depopulate`, `action=manage_feed_safety`, `manage_predation`; `perform_species_chore` (litter/bedding); `dispose_contaminated_eggs`. |
| Registration / availability | `manage_livestock` requires a herd; `minerals`/`treat` dispatch through `manageLivestockHusbandry`; `call_vet` is in the husbandry action table (line 1597). |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` (`treat` at 1105, `call_vet` -> `callVetLivestock`); `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`; `registry-livestock-followups.ts#reportDiseaseFollowup` (401), `#depopulateFollowup` (552), `#standstillFollowup` (537). |
| Engine mutation | `recordTreatment` appends a `TreatmentRecord`; `treat` also stamps per-animal `withdrawalUntilDay/YearIndex` and writes `treatmentPrecision`. Disease: `advanceHerdDisease` at Night ages `daysRemaining`, grows prevalence, and rolls new infections; a natural poultry HPAI draw is enabled in the tick (`poultryHpaiDrawEnabled: true`, 0.001/yr). `report_disease` rewrites `herd.disease` via `orderStandstill`. `depopulate` removes head/value and posts indemnity. |
| Scheduler / Night caller | `advanceHerdForTick` Night calls `advanceHerdDisease`, `deriveClinicalSick` and `settleMortality`; `advanceHerdDetail` at Night runs pen SEIR; `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts`) runs predation/incidents. |
| Persisted state / invariants | `herd.treatments`, `treatmentPrecision`, `individuals[].withdrawalUntil*`, `herd.disease{pathogen,severity,daysRemaining,quarantined,controlZoneMiles,withinHerdPrevalencePct}`, `clinicalSick`; `assertLivestock`, `assertVaccinationRecords`, `assertHerdDepth`. |
| Observation | `get_herd_status` / `herdDecisionProjection` (welfare, withdrawal, mineral, ration), `herdWithdrawalClocks` + `withdrawalCauseView`; `HERD_INFECTION`, `HERD_PREVALENCE`, `STANDSTILL_ORDER`, `DEPOPULATION_ORDER`, `HERD_ATTRITION` notices; `poultryAlerts`. |
| Ledger / NAV | Treatment cost posts to `veterinary`/`cash`; vet fee 8,000 c posts `veterinary`/`cash`; depopulation writes off herd value (`losses`/`livestock`) and posts 50% indemnity (`cash` debit, `gov_payments` credit, `DEPOPULATION_INDEMNITY_RATE` 0.5). |
| Exact source symbols | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `#deriveClinicalSick`, `#isClinicallySick`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#POULTRY_HPAI_ANNUAL_RISK`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#depopulationPlan`, `#insideControlZone`, `#REPORTABLE_STANDSTILL_DAYS`, `#DEPOPULATION_INDEMNITY_RATE`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare`; `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`. |
| Evidence class | source-verified. |

## Verified mechanics

- Withdrawal is one chain: a treatment is persisted, `withdrawalTicksRemaining`
  is `max(0, start + withdrawal - tick)`, `saleGateForHerd` blocks the herd, and
  both the live-head gate and the egg product gate call the same
  `livestockSaleGate`. `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE` are specific
  codes with the blocking treatment id and cause view.
- Disease progresses and HPAI can occur naturally at 0.001/yr on its own
  `poultry_hpai` stream; a hit sets severity 0.6, 14 days, quarantine.
- `callVetLivestock` is reachable, requires a vet script, posts an 8,000 c fee
  through the ledger, clears the disease and raises health by 10, and moves vet
  standing.
- `depopulationPlan` derives the removed value from the herd and computes the
  50% indemnity from that value (not a caller label). `orderStandstill` persists
  `controlZoneMiles: 6.2` for a poultry HPAI order, and the sale gate blocks
  poultry inside it.
- `herdWelfare` is one derived index (space, housing, health, bedding, SCC,
  care, procedure, facility) consumed by premium, processor acceptance and
  violations.

## Defects

- The control zone is stored only on `herd.disease`; depopulating the herd (the
  calibrated HPAI response) removes it, so the 6.2-mile zone ends early and
  egg lots collected from the infected flock have no live-herd gate at all
  (**LH-03**).
- `report_disease high_path_ai` accepts *any* existing disease record as
  evidence, not an HPAI record (**LH-05**).
- Indemnity is paid for any notifiable standstill; `poultryHpai.indemnityApplies`
  has no reader; non-HPAI reports have no evidence precondition (**LH-06**).
- The natural HPAI draw does not itself trigger depopulation or a zone; those
  require the agent to report. That is a design choice but means "HPAI triggers
  depopulation" is only true after an explicit report.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | `treat`, `call_vet`, `report_disease`, `depopulate`, `standstill_status` on the live tool. |
| Reachable | pass | herd-scoped; no hidden state. |
| Executed | pass (source) | handlers persist treatments and disease orders. |
| Effective | partial | withdrawal blocks every outlet; disease is real; but the control zone is not durable after depopulation and HPAI evidence is loose. |
| Observable / recoverable | pass | withdrawal countdown, cause view, standstill status, code + enabling tool. |
| Settled / durable | partial | balanced postings; the zone does not survive herd removal (LH-03). |
| Repeatable / economical | partial | indemnity is 50% of book value; it is above salvage for the opening herd, so depopulate-vs-sell is economically skewed. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-03 (High)**, **LH-05 (Medium)**, **LH-06 (Medium)**, **LH-02 (High)**.

## Runtime status

Not re-probed.
