# Stage 9 — Stockperson duties and interactions with herds/crops/machines

**Verdict:** Partially functional. Herd-health modules do mutate real state (BCS history, FEC/drench, vaccination, hoof/shear relief, quarantine, movement, deadstock, sale gates) and NAV reads herd health; but the core health tools do not bind a worker/specialty, FEC inputs are caller-controlled, and due-work alerts lack enabling tools.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `track_condition`, `manage_herd_work`, `run_herd_diagnostic`, `schedule_health_programme`, `perform_species_chore`, `manage_livestock_husbandry` registered once | `registry/animal-care.ts:571`; `registry/herd-work.ts:78`; `registry/herd-health.ts:18`; `registry/species-husbandry.ts` | source-verified |
| Reachable | Pass | Health/drench/species tools gated on active `livestock` domain and positive cash | `registry/herd-health.ts:28,58`; `species-husbandry.ts:187-189`; `registry.ts:485-516` | source-verified |
| Executed | Pass | Handlers call real engine mutations; `runDrenchDecision` sets treatment, resistance and session completion | `registry/herd-work.ts:97-190`; `herd-work.ts:311-400` | source-verified |
| Effective | Fail | Drench consumes caller `fecEpg`/`daysSinceFec` over persisted diagnostic; species chores and herd-work sessions have no worker/specialty binding | `registry/herd-work.ts:147-162`; `herd-work.ts:342-348`; `species-husbandry.ts:169-186` (SP-04, SP-12) | source-verified |
| Observable + recoverable | Partial | `get_herd_health_status`, `get_welfare_report`, `herdHealthAlerts` exist, but due alerts carry no enabling tool | `registry/herd-health.ts:107-136`; `herd-health-programme.ts:377-389`; `observe-views.ts:2164-2174` (SP-06) | source-verified |
| Settled + durable | Pass | Diagnostics/vet fees post to ledger; treatment withdrawal gates all sale outlets; herd value feeds NAV | `herd-health-programme.ts:271-282`; `livestock-sale-gate.ts:281`; `zone-observability.ts:304-343` | source-verified |
| Repeatable + economical | Partial | Second cycles gated by intervals/caps; economic impact not runtime-probed | `herd-health-programme.ts:167-181`; `herd-work.ts:327` | source-verified |

## Full trace

**Public tool / action + exact schema.** `track_condition` (`herdId`, `mode`) at `registry/animal-care.ts:571-624`; `manage_herd_work` (`action='schedule'|'weigh'|'trim'|'drench'|'status'`, `herdId`, `sessionId`, `kind`, `product`, `fecEpg`, `daysSinceFec`) at `registry/herd-work.ts:78-192` (fallback keys include `fecEpg`, `daysSinceFec`, `sessionId`, `product`); `run_herd_diagnostic` (`herdId`, `kind`, `operatorId`, `allowEarly`, caller `operatorSkill` ignored) at `registry/herd-health.ts:49-105`; `schedule_health_programme` at `:18-48`; `perform_species_chore` (`herdId`, `choreId`) at `registry/species-husbandry.ts:51`; routine procedures via `manage_livestock_husbandry` (`tools/livestock/registry-livestock-husbandry.ts:1511-1515`).

**Registration / availability predicate.** Each group spread once (`registry.ts:122,181,165,81`); `LIVESTOCK_ONLY_TOOLS` includes `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_herd_work` (`registry.ts:485-495`) and `availableToolsForState` requires `hasDomain(state,'livestock')` (`:514`); `track_condition` uses an `available` predicate on herd presence (`registry/animal-care.ts:577`).

**Handler.** `run_herd_diagnostic` derives `operatorSkill = routineOperatorSkill(state, operatorId)` (`registry/herd-health.ts:67-68`, `routine-husbandry.ts:103-113`), marks caller `operatorSkill` in `ignoredArgs` (`:69-70`), and calls `runHealthDiagnostic` (`:73-81`). `manage_herd_work(action='drench')` derives FEC defaults from `derivedFec` but lets caller `fecEpg`/`daysSinceFec` override (`registry/herd-work.ts:147-153`).

**Engine mutation.** `runHealthDiagnostic` (`herd-health-programme.ts:145`): skill gate `:161-163`, due gate `:167-181`, cash gate `:183-185`, seeded result `:186-197`, records `HealthTaskRecord`, SCC mastitis/treatment (`:213-238`), vaccination through `vaccinateHerd` (`:245-268`), vet ledger posting (`:271-282`). `runDrenchDecision` (`herd-work.ts:311`): session/species/completion/gate checks (`:320-338`), `drenchEfficacy` on caller inputs (`:342-348`), resistance accumulator (`:356-364`), `recordTreatment` with 56-tick withdrawal (`:367-375`). `bodyConditionScore`/`bcsTrend` feed `conditionScoreHistory` at Night via `livestock-tick-helpers.ts:288`; `track_condition` seeds the 14-entry buffer (`registry/animal-care.ts:609-620`). `shearReliefActive` and `disposalCompoundCharge` (`livestock-husbandry.ts:279,413,1282`) and `herdQuarantined`/`issueMovementCertificate` (`livestock-disease.ts:128`; `livestock-movements.ts:224`) provide the remaining duty effects. `performSpeciesChore` (`species-husbandry.ts:169`) mutates litter/egg/check stamps with no worker/skill gate (`:182-189`).

**Scheduler/Night caller.** `advanceHerdWorkNight` and `advanceSpeciesChoresNight` in `runNightDomainPasses` (`labor-system.ts:604-605`); `advanceStandingDuties` via `advanceDelegationNight` (`delegation.ts:241`); BCS history appended in the livestock tick (`livestock-tick-helpers.ts:288`).

**Persisted state + invariants.** `HealthTaskRecord` on `herd.healthProgramme`, `parasiteProgramme`, `drenchResistance`, `speciesDetail`, `conditionScoreHistory` on herd state (`state/herd-state.ts`, `state/foundation-seams.ts`); `assertPoultryState`/`assertPredationState`/general livestock invariants in `state/invariants-livestock.ts`; `assertStateInvariants` hub (`state/invariants.ts:89`).

**Observation / alert.** `get_herd_health_status` returns tasks/due/coverage (`registry/herd-health.ts:128-133`); `get_welfare_report` returns BCS trend (`registry/animal-care.ts:548-550`); `herdHealthAlerts`/`speciesChoreAlerts`/`herdWorkAlerts` feed observation (`observe-views.ts:2133,2139,2158`); `herdHealthAlerts` has no `enablingTool` (SP-06).

**Ledger / NAV settlement.** Vet account debit + cash credit (`herd-health-programme.ts:271-282`); treatment withdrawal and quarantine enforced by `livestock-sale-gate.ts:281` and `checkLivestockSaleAllowed` across outlets; NAV rescales herd value by head/health/condition (`zone-observability.ts:304-343`).

**Exact source symbols.** `herd-health-programme.ts#HEALTH_TASKS:22`, `#runHealthDiagnostic:145`, `#dueHealthTasks:357`, `#herdHealthAlerts:377`, `#healthProgrammeCoverage:392`; `herd-work.ts#runDrenchDecision:311`, `#scheduleHerdWorkDay:141`, `#runWeighSession:212`; `registry/herd-work.ts:147-162`; `species-husbandry.ts#performSpeciesChore:169`; `livestock-depth.ts#bodyConditionScore`, `#bcsTrend`; `livestock-husbandry.ts#shearReliefActive`, `#disposalCompoundCharge:1240`; `livestock-sale-gate.ts:281`; `zone-observability.ts#livestockNavValueCents:304`.

**Evidence class.** **source-verified**. No runtime probe: no claim is made that a given seed's FEC/drench improves NAV.

## Findings

`SP-04` (High), `SP-06` (Medium), `SP-12` (High), `SP-08` (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
