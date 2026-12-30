# Stage 12 — Preventive, diagnostic and reproductive economics

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

All the published preventive diagnostics, sync protocols and embryo transfer
are real paid engine actions with persisted outcomes and their own fees,
distinct from the 25,000¢ consultation and the 8,000¢ `call_vet` visit. Two
gaps: diagnostic guard codes are unregistered (`VETR-02`) and the documented
`cosynch` protocol name does not resolve (`VETR-06`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Diagnostic scheduling | `schedule_health_programme` (`herdId`, `kind`/`task`: vaccinate/preg_check/lameness_score/fec/scc) | `herdHealthToolEntries` order 94.1; `available: livestock.length > 0` | `scheduleHealthProgramme` adds/reschedules a bounded task; free | `herd.healthProgramme.tasks` cap 12; invariant checked; due dates from intervals | `herdHealthAlerts`; `get_herd_health_status` due list | No charge at scheduling | `engine/herd-health-programme.ts#HEALTH_TASKS`, `#scheduleHealthProgramme`; `tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified |
| Diagnostic run and pricing | `run_herd_diagnostic` (`kind`; optional `operatorId`, `allowEarly`) | order 94.2; livestock prerequisite | `runHealthDiagnostic` charges the published cost: vaccinate 2,500 / preg_check 1,800 / lameness_score 900 / fec 1,200 / scc 800; uses `uniform(seed, 'health.treatment', ...)`; vaccine goes through `vaccinateHerd`; SCC updates `scc`/`mastitis` | `healthProgramme.tasks[].result`; `scc`/`mastitis`; treatment withdrawal; care task stamp | `HEALTH_DIAGNOSTIC` notice; `get_herd_health_status` | `veterinary` debit, `cash` credit | `engine/herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic`, `#dueHealthTasks` | source-verified |
| Diagnostic guards | `run_herd_diagnostic` | same | `operatorSkill < minSkill` → `SKILL_TOO_LOW`; named worker without `vet_assistant` on vaccinate/preg_check → `CERT_REQUIRED`; early/unscheduled → `TASK_NOT_DUE`/`UNKNOWN_TASK` | No mutation on refusal | n/a | none | `engine/herd-health-programme.ts#runHealthDiagnostic`; `tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified; **VETR-02** |
| Sync protocols | `schedule_sync_protocol` (`herdId`, `protocolId`) | `advancedReproductionToolEntries` order 94.9; available on any farm | `scheduleSyncProtocol` books one protocol on a breedable, open, old-enough herd; charges the catalogue cost; `advanceReproductionNight` resolves timed AI | `herd.advancedReproduction`; `breeding.status` only when timed AI succeeds | `get_advanced_reproduction_status`; `advancedReproductionAlerts` | `veterinary` debit, `cash` credit | `engine/advanced-reproduction.ts#SYNC_PROTOCOLS`, `#scheduleSyncProtocol`, `#advanceReproductionNight`; `tools/registry/advanced-reproduction.ts` | source-verified |
| Sync pricing | same | same | presynch 26,000¢ / 14 days / efficacy 1.0; ovsynch 32,000 / 10 / 1.05; co_synch 38,000 / 7 / 1.1 | Persisted protocol record | status shows pending timed AI | Same ledger path | `engine/advanced-reproduction.ts#SYNC_PROTOCOLS` | source-verified; **VETR-06** naming |
| Embryo transfer | `transfer_embryo` (`donorHerdId`, `recipientHerdId`) | order 94.91 | `transferEmbryo` charges 250,000¢, rolls a 0.5 success draw, copies donor EPDs from the persisted genetics ledger, stamps `embryoDonorGenetics` on success; parturition forecast is `forecastOnly` | `herd.advancedReproduction`, `herd.embryoDonorGenetics` | status | `veterinary` debit, `cash` credit | `engine/advanced-reproduction.ts#EMBRYO_TRANSFER_COST_CENTS`, `#EMBRYO_TRANSFER_SUCCESS`, `#transferEmbryo` | source-verified |
| Pregnancy check duality | `manage_livestock action=pregnancy_check` (1,500¢) and `run_herd_diagnostic kind=preg_check` (1,800¢) | Husbandry handler vs diagnostic tool | `pregnancyCheckLivestock` returns a boolean `bred` and records a task/stamp; `runHealthDiagnostic` returns a 0..1 seed-derived `result` | Different persisted shapes (`healthProgramme` record vs task result) | Both visible in health reads | Both `veterinary` debits | `tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock`; `engine/herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic` | source-verified |
| Distinct from consultation / call_vet | All above | Separate tools | None of these reads a consultation; none uses the 8,000¢ `call_vet` fee or the 25,000¢ consult fee | Separate state slices | Separate readouts | Separate ledger amounts | `consultation.ts#SPECIALISTS`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |

## Trace

1. **Preventive loop.** Booking is free and bounded by `MAX_HEALTH_TASKS_PER_HERD
   = 12`. A due run charges one of the five published prices, records a noisy
   result and (for vaccination/SCC) applies real herd state. Overdue tasks
   surface through `herdHealthAlerts` with enabling tool `run_herd_diagnostic`.
2. **Sync loop.** `scheduleSyncProtocol` validates a breedable (non-feedlot)
   open herd, charges 26,000–38,000¢ to `veterinary`, stores the protocol, and
   Night resolves timed AI using `conceptionProbability` from weather/semen.
3. **Embryo transfer.** A 250,000¢ transfer with a 0.5 success draw, donor
   genetics stamped from the persisted ledger; the eventual birth reads
   `embryoDonorGenetics`. Not seedable by the caller.
4. **Distinct products.** None of these paths calls `requestConsultation` or
   `callVetLivestock`, and none produces a `ConsultationRecord` suggestion.
5. **Defects.** `CERT_REQUIRED` and `TASK_NOT_DUE` fault at dispatch
   (VETR-02). The documented protocol name `cosynch` is not the key
   (`co_synch`, VETR-06). The two pregnancy-check entry points (1,500¢ vs
   1,800¢) are both intentional tables but are not cross-referenced anywhere;
   agents need to choose.

## Findings touching this stage

- **VETR-02 (High)** — unregistered diagnostic guard codes.
- **VETR-06 (Low)** — `cosynch` vs `co_synch`.
