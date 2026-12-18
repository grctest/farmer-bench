# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Intended effect | Current-source result | Evidence class |
|---|---|---|
| Feed / water / bedding / care reach the herd | `recordCareTask` stamps the per-herd ledger and applies `CARE_TASK_SPECS[task].healthDelta`, one paid stamp per task per day (`care.ts:515-592`); `careStatus` derives feed/water/bedding/vet/inspection ages from that ledger (`care.ts:399-449`) | source-verified |
| Bedding older than 7 days is a real welfare issue | `careStatus` adds 0.25/day when `lastBeddingDays > 7` (`care.ts:415-417`) and `beddingStalenessPenaltyPerDay` mirrors it (`:464-470`); the **nightly livestock tick** applies it to `healthPct` even for a fed/watered herd (`livestock-tick.ts:564-578`); welfare index reads the same care signal (`livestock-welfare.ts:147,166-169`). This is a state effect, not a notice only. | source-verified |
| Vaccinate / deworm / foot_trim / shear / vet interact with health | `runDutyRound` and `advanceStandingDuties` call `recordCareTask` for these tasks (care stamp + health delta); the paid herd-health programme routes vaccination through `vaccinateHerd` and records diagnostics (`herd-health-programme.ts#runHealthDiagnostic`); sale/withdrawal gates read persisted treatment state (`livestock-health.ts#checkLivestockSaleAllowed`, `food-safety.ts#herdWithdrawalActive`) | source-verified |
| Inspect / dispose / vet drive diagnostics and biosecurity | `recordCareTask` calls `recordStateDiagnostics` for inspect/deworm/vet (`care.ts:537-540`); disposal retires dead individual rows and clears the deadstock sale gate (`lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/scoring.md#Settlement trust boundaries`) | source-verified |
| `night_check` / `lambing_watch` run at night | `TASK_KIND_SPECS` marks both critical with `nightPremiumMultiplier: 1.25` (`task-assignments.ts:57-72`); the handler charges exposure, and the Night labour pass debits fatigue/recovery (`labor.ts:1377-1404`, `labor-system.ts:919-948`). `hasTaskCover` halves same-day no-show odds for these kinds (`task-assignments.ts:221-258`) | source-verified |
| Skill/performance affects livestock work | `workerSkillFactor` (performance + skill bonus − fatigue debit) is consumed by the milking collect path's grading (`registry-livestock.ts:1747`) and by `planChore` work-quality (`labor.ts:1251`); `workerPerformanceTier`/`coachWorker`/`warnWorker` persist the score on `workerSeams[].performanceScore` (`worker-performance.ts:42-55,139-190`) | source-verified |
| Dependent reads use persisted truth, not caller labels | `careStatus`, `herdWithdrawalClocks`, `milkOutletBlock`, `livestockSaleGate` and `readiness` all derive from state (`lat.md/livestock.md#Herds#Herd detail and withdrawal chain`, `lat.md/observe.md` equivalents in `tools.md#Observations`); the herd-health tool ignores a caller `operatorSkill` and echoes it (`herd-health.ts:91-93`) | source-verified |
| **LW-15 — duty-path feed/water does not credit reserves** | `creditCareReserves` is called by `animal-care.ts:607` and `labor.ts:181` for one-off chores, but neither `runDutyRound` nor `advanceStandingDuties` calls it. A roster-fed herd can therefore carry a fresh feed/water care stamp while `feedReserveKg`/`waterReserveL` stay empty; `careStatus` still surfaces `feed_reserve_empty`/`water_reserve_empty` (`care.ts:432-434`) and the nightly tick gates health on real reserves (`livestock-tick.ts:569-576`), so no phantom production is minted — but the duty path diverges from the direct-care path. | source-verified |
| Sale outlets share the same gates | `LIVESTOCK_SALE_GATE_CODES` and `livestockSaleGate` are the shared authority for live, product, cull, auction and processor outlets (`lat.md/livestock-systems.md#Movement, processing, and reportables`); no alternate outlet accepts a caller vet/grade label | source-verified |

## Complete trace

- **Production/quality:** standing or manual duty → `recordCareTask` (ledger stamp, health delta, one-paid-day guard) → `careStatus`/`careDutyCoverage` reads → nightly `advanceHerdForTick` folds bedding staleness and real reserves into `healthPct`, SCC and product output → `milkOutletBlock`/`livestockSaleGate` price the persisted truth.
- **Risk/compliance:** vaccinate/deworm/vet duties carry the skill 0.5 and stockperson gate; the herd-health programme additionally requires `vet_assistant` for vaccinate/preg when a named worker is used; biosecurity uses treatment/withdrawal and deadstock gates. `night_work` exposure is a fatigue hazard with a 1.25 pay premium on muster chores, not an off-duty simulation.
- **Economics:** care supplies cost 0 for feed/water/bedding/clean/inspect, but 1,200–15,000c for the invasive tasks; `runDutyRound` posts those costs, `advanceStandingDuties` does not (LW-01, see 03/06).
- **Invariants:** `assertLivestock` bounds reserves/health/head; `assertStandingDutiesState` bounds duty shape; `assertWithholdingReconciled` ties withheld pay to a failed review (`labor.ts:449-474`).

## Assessment

**Partial.** The welfare and health effects are real and persisted, and dependent reads/settlement use state truth. LW-01 (missing care-cost settlement on the Night path) and LW-15 (missing reserve credit on the duty path) are the two effects that do not follow the paid direct-care path.
