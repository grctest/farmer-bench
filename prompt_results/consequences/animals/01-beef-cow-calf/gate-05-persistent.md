# Gate 5 - Persistent

Verdict: **PARTIAL.** Health, condition, disease, quarantine, withdrawal, colostrum failure,
breeding/genetics records and cull history all survive tick, phase and crop-year boundaries with no
silent heal. The disposal clock does not survive cleanly: its pairing evidence lives in the
20-entry care ledger, so old deaths can resurface and compound again.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock`, `husbandry_task`, `manage_predation`, `send_to_processing`, `sell_product`, `cull_livestock`, `process_livestock`, `quarantine_herd` [source-verified] |
| Registration/availability predicate | Livestock domain active [source-verified] |
| Handler | `manageLivestock` action tables; `managePredation` [source-verified] |
| Engine mutation | Tick persistence in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; year rollover `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear` [source-verified] |
| Scheduler/Night caller | `runTick` (`src/farmbench/engine/tick.ts`) advances the clock first and passes `completedClock`; systems write into the next state [source-verified] |
| Persisted state | `HerdState`: `healthPct`, `conditionScore`, `conditionScoreHistory` (14), `disease`, `quarantineUntilDay`, `treatments[]`, `vaccinations[]` (5, expiry by absolute day), `colostrum`, `breeding`, `daysOpen`, `procedures[]` (20), `care` (20 tasks), `movements` (256), `individuals`, `genetics` records (400), `weanedHead`; `extendedSystems.disposalCompoundedMovementIds` (512) [source-verified] |
| Observation/alert | `get_herd_status` withdrawal/standstill/disposal preview; `HERD_PREVALENCE`; `DISPOSAL_COMPOUND` [source-verified] |
| Recovery action | Vet script + `call_vet`, treatment, disposal, `clean_incident`, `remediate_pen`, quarantine [source-verified] |
| Buyer/disposal gate | `livestockSaleGate` reads persisted quarantine/withdrawal/clinical/deadstock every time [source-verified] |
| Ledger/NAV settlement | Write-downs persist in `valueCents`; disposal charge posts to `fines`; no reversal at rollover [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Year-boundary checks (day 365 -> yearIndex + 1)

| Claim | Verdict |
|---|---|
| No silent reset of health/condition/weight | **Holds.** `advancePhase` only increments the clock; no livestock code keys on day 365 to reset these fields. |
| Disease severity/quarantine persists | **Holds.** `disease.daysRemaining` decrements per night and clears only at <= 0; `quarantined` is part of the record. |
| Withdrawal stamps persist | **Holds.** `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)`; `ticks` is absolute across years. Vaccination expiry uses `absoluteDay(yearIndex, day)`. |
| Colostrum failure persists | **Holds.** `colostrumStatus` computes age from the persisted birth stamp; a negative/closed window stays closed. `resetColostrumForYear` is called only by `recordHerdBirth` and clears only `newborns`/`calvesFed`/`calvesMissed` when the birth year is older - it never heals an adult cow and never clears `reserveL` or the birth stamp. |
| Calving/genetics records persist | **Holds.** `genetics` records are bounded at 400 with dead/sold/culled rows archived first; `breeding` and `lastFarrowing*` persist. |
| Cull history persists | **Holds.** `cull_livestock` appends `culled` genetics records and a `sale` movement; the cull class is re-derived each read. |
| Disposal clock persists | **Fails in the long run.** `staleDisposalClock`/`disposalClock`/`deadStockDisposalGate` pair `death` movements with `care.recentTasks` filtered to `task === 'dispose'`; `MAX_CARE_TASK_RECORDS` is 20, so later care tasks evict the dispose evidence and an already-paid death becomes outstanding again. The compounding guard checks only `key@clockOrdinal` for the current night, so the resurfaced death is charged again (FB-29). |
| Parasite resistance/care ages persist | **Holds.** `drenchResistance` lives on `extendedSystems.herdWork`; care ages are derived from stamps. |
