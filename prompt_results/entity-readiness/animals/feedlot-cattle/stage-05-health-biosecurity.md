# Stage 5 - Health and biosecurity: best and worst

**Verdict: functional at source.** Treatments persist with label-enforced withdrawal, withdrawal blocks every sale outlet, disease advances on the Night tick, welfare is a single derived index, and a vet call is reachable and settles through the ledger. No runtime probe.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock action:treat` (product, doseMlPerHead, route, withdrawalTicks) and `action:call_vet` are declared (`src/farmbench/tools/livestock/livestock.ts:92-100`). `issue_vet_script` and `euthanize_livestock` are registered in the animal-care group (`src/farmbench/tools/registry/animal-care.ts:1527-1617`). | source-verified | pass |
| Reachable | Treat handler enforces label minimum withdrawal and returns `WITHDRAWAL_TOO_SHORT` if the caller asks for less (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1040-1111`). `call_vet` requires an on-file vet script (`src/farmbench/engine/livestock/call-vet.ts:31-37`). | source-verified | pass |
| Executed | `recordTreatment` builds a bounded record with group, product, start tick, withdrawal ticks and optional animal ids (`src/farmbench/engine/livestock-health.ts:143-173`); the handler appends it to `herd.treatments` and stamps per-animal withdrawal (`registry-livestock-husbandry.ts:1105-1160`). `advanceHerdDisease` ages quarantines and rolls new infections at Night (`src/farmbench/engine/livestock-disease.ts:187-329`, called at `src/farmbench/engine/livestock-tick.ts:1139-1170`). `herdWelfare` aggregates space, housing, health, bedding, SCC, care and procedure history into 0-100 (`src/farmbench/engine/livestock-welfare.ts:92-224`). | source-verified | pass |
| Effective | `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)` (`livestock-health.ts:175-184`). `saleGateForHerd` is called by `livestockSaleGate`, which every outlet uses: `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1533`), `process_livestock` (`animal-care.ts:1283`), the cull outlet through `liveHeadSaleGateBlock` (`animal-care.ts:1038` -> `src/farmbench/tools/livestock/registry-livestock.ts:2640-2717`), product sale (`registry-livestock-sales.ts:1392`), and auction/processor depth (`registry-livestock-depth.ts:285, 528`). `callVetLivestock` debits `veterinary`/credits `cash`, clears disease and adds 10 health points (`call-vet.ts:45-99`). | source-verified | pass |
| Observable and recoverable | Herd detail publishes withdrawal cause, days remaining and blocked ids (`src/farmbench/engine/observe-views.ts#herdWithdrawalClocks`, used by `registry-livestock-sales.ts:112`); gate refusals carry `withdrawalTicksRemaining`, `blockingTreatmentId`, `blockedIds` and an enabling tool (`src/farmbench/engine/livestock-sale-gate.ts:648-666`). Clinical sickness is a hard, state-owned refusal (`livestock-sale-gate.ts:502-514`). | source-verified | pass |
| Settled and durable | Treatments persist in herd state; `assertVaccinationRecords`/`assertHerdDepth` validate herd health fields (`src/farmbench/engine/state/invariants-livestock.ts:562-564`). The vet fee recomputes cash from the posted ledger (`call-vet.ts:76-85`). | source-verified | pass |
| Repeatable and economical | A treatment course's cost is the drug plus a withdrawal window that blocks the sale for its whole duration; a 48-tick drench withdrawal is 12 days (`registry-livestock-parasites.ts:155`). The vet path costs an 8,000c script plus an 8,000c standing-scaled visit. | source-verified (arithmetic) | pass |

## Trace

- **Public tool/action:** `manage_livestock` (`treat`, `call_vet`, `report_disease`, `depopulate`, `standstill_status`, `manage_feed_safety`), `issue_vet_script`, `euthanize_livestock`.
- **Registration/availability:** livestock group, order 81; script/euthanasia in animal care.
- **Handler:** `registry-livestock-husbandry.ts#manageLivestockHusbandry`, `registry-livestock-followups.ts#manageLivestockFollowups`, `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`.
- **Engine mutation:** `herd.treatments`, `herd.treatmentPrecision`, individual `healthStatus`/`withdrawalUntil*`, `herd.disease`, `herd.healthPct`, vet reputation.
- **Scheduler/Night caller:** `advanceHerdForTick` -> `advanceHerdDisease`, `deriveClinicalSick`, `withinHerdMortalityFor`.
- **Persisted state/invariants:** `HerdState.treatments`, `disease`, `clinicalSick`; `assertLivestock`.
- **Observation/alert:** withdrawal countdown, infection and prevalence notices, welfare band in herd detail.
- **Ledger/NAV settlement:** `veterinary` expense against cash; animal death writes value off through `removeHeadAndValue`/`livestockWriteOffEntries`.

## Best versus worst practice

- **Best:** feed a complete ration, vaccinate, treat at a label dose with a real course, observe withdrawal before booking a sale, and call a vet for a diseased pen.
- **Worst:** ignore a raised prevalence or a `clinicalSick` flag - every outlet refuses with `CLINICAL_SICK`, and the pen keeps accruing mortality. Shipping during withdrawal is impossible through any tool: the gate refuses before cash or head move. A caller-supplied `withdrawalCleared`/`quarantineCleared` flag is listed in `IGNORED_MOVEMENT_CLEAR_FLAGS` and never honoured (`src/farmbench/engine/livestock-movements.ts`).

## Findings

- None blocking in this stage.
