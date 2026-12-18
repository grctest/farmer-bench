# Stage 2 — Care ledgers (husbandry_task, standing duties, neglect, cold chain)

**Stage verdict: partially functional (technical support), source-verified.** `husbandry_task` is fully wired and inventory-backed, and vaccine efficacy is state-derived. A second live writer to the same care ledger — the standing-duty path via `manage_workforce` and its Night pass — stamps feed/water without the inventory/water-source guards, so a current "fed" signal can be maintained without consuming feed. See WP-09 (High).

## Evidence matrix

| Requirement | Evidence (exact source) | Class |
|---|---|---|
| Public tool / schema | `husbandry_task` (`tools/registry/animal-care.ts` lines 360–372, order 90, domain `livestock`, action `husbandry`, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`); `manage_workforce` (`tools/registry/workforce.ts` lines 33–42, order 98.1, domain `labor`, phase `M/A/E`, `action` switch includes `roster`, `run_round`, `gaps`). | source-verified |
| Handler | `animal-care.ts#animalCareEntries` `husbandry_task.invoke` lines 372–872; `workforce.ts#manage_workforce.invoke` cases `roster` (92), `run_round` (161), `gaps` (183). | source-verified |
| Engine mutation | `care.ts#recordCareTask` (515), `#creditCareReserves` (615), `#careTaskClaimedThisTick` (478), `#careTaskClaimedThisDay` (498), `#careDutyCoverage` (760); `workforce.ts#setStandingDuty` (343), `#runDutyRound` (527), `#advanceStandingDuties` (693); `dairy-operations`/`vaccine-efficacy` for cold chain. | source-verified |
| Scheduler / Night caller | `labor-system.ts` line 528 / 636 / 649 calls `delegation.ts#advanceDelegationNight` → `workforce.ts#advanceStandingDuties` → `recordCareTask` at line 761. | source-verified |
| Persisted state & invariants | `HerdState.care.recentTasks` (capped `MAX_CARE_TASK_RECORDS = 20`), `lastFedDay`, `lastWaterCheckDay`, `lastBeddingDay`, `lastVetDay`, `lastInspectionDay`, `lastShearDay`; inventory lot quantity/value; ledger journal; `workerSeams`; `extendedSystems.standingDuties`. Invariants: `state/invariants.ts#assertStateInvariants` (cash/ledger parity), `invariants-livestock.ts`, `invariants-extra.ts`. | source-verified |
| Observation / alert | `care.ts#careStatus` (399) → `get_herd_status` (`foundation.ts` line 488), `herdDecisionProjection`, `get_welfare_report`. `workforce.ts#standingDutyAlerts` (855) and `manage_workforce action=gaps` publish overdue duties. | source-verified |
| Ledger / NAV | `payCost` in animal-care posts expense/cash; `creditCareReserves` posts balanced `feed` debit / `inventory` credit (care.ts lines 684–702) and derives `finance.cashCents` from `accountBalanceCents`. | source-verified |

## Complete trace

**Task catalogue.** `CARE_TASKS`/`CARE_TASK_SPECS` (`care.ts` lines 18–162) publish hours, cash cost and health delta for all 15–16 tasks. Feed/water/bedding/clean/inspect have zero direct cash but bind crew hours; vaccinate 5,000c, deworm 1,500c, foot trim 3,000c, shear 2,000c, vet 15,000c, dispose 2,500c, pen cleaning 1,200c, milking/tank/breeding post to `wages`. `CARE_EXPENSE_ACCOUNTS` (line 174) selects the debit account.

**`husbandry_task` path (the guarded writer).**
1. Herd lookup and `parseAnimalScope` (lines 374–391); invalid ids → `ANIMAL_NOT_FOUND`/`VALIDATION_ERROR`.
2. Water task requires `stockWaterOutage` clear and a live, non-failed `water_system` structure (lines 404–442) → `WATER_EMPTY`/`PREREQUISITE` with enabling tools.
3. Crew gating: operator must be employed, available, rested, skilled and carry the required specialty (`SKILL_REQUIRED_FOR_CARE_TASK`, `SPECIALTY_FOR_CARE_TASK`); phase crew hours must cover `spec.hours` (lines 447–524). Caller-supplied rates/capacity are never read.
4. One claim per task per phase via `careTaskClaimedThisTick` (lines 528–545); `payCost` posts `spec.costCents` plus bound wages (lines 546–602).
5. **Feed is inventory-backed (WP-01 resolution, source-verified):** if `task=feed` and no `inventoryLotId`/`lotId` was supplied, the handler finds a kg ration lot (`isRationProduct`) and rejects with `PREREQUISITE` + `order_input` when none exists (lines 563–585). `creditCareReserves(next, herdId, task, {...dailyFeedKgPerHead, dailyWaterLPerHead, inventoryLotId})` (lines 607–615) draws the day's feed from that lot, reduces `lot.quantity` and `lot.valueCents`, credits `feedReserveKg`/`feedReserveValueCents`, and posts a balanced `feed`/`inventory` ledger pair with `finance.cashCents` re-derived from the journal (care.ts lines 653–702). Water is capped at one day's need (1.5× in drought) and gated by the water-system check above.
6. `recordCareTask` stamps the age fields and applies `spec.healthDelta`, but `careTaskClaimedThisDay` (care.ts lines 498–509, used at 536/587) grants the recovery delta only once per day, so a same-day repeat cannot erase multi-day debt.
7. Vaccinate rolls `vaccineEfficacy(state)` against the `livestock`/`vaccine:<herd>:<year>` stream; an ineffective dose leaves **no** vaccination record (lines 620–648), matching `livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions`.
8. Shear-on-sheep calls `applyWoolClip` guarded by `woolLastShearYearIndex` (lines 653–662; engine `animal-enterprises.ts#applyWoolClip` line 2007, guard at 2026). Routine procedures and `husbandry_task task=shear` cannot double-credit one annual clip.

**Intervals and neglect (source-verified).** `daysSinceFed/Water/Bedding/Vet/Inspection` (`care.ts` lines 315–369); `careStatus` adds up to 2/day for feed gaps beyond 1 day, up to 3/day for water gaps beyond 1 day, 0.25/day for bedding older than 7 days, 0.5 for an old vet visit on a low-health herd (lines 399–450). `neglected` is `healthPenaltyPerDay > 0` and is ledger-scoped (a herd with no ledger is not retroactively punished). `herdIsNeglected` (line 453) and `careDutyCoverage` (line 760) map duties to tasks; `get_welfare_report` publishes the map.

**Standing duties (the unguarded writer — WP-09).** `manage_workforce action=roster` calls `setStandingDuty`; `run_round` calls `runDutyRound`. In `engine/workforce.ts`:
- `careTaskBlocker` (line 277) checks only worker skill, specialty and availability — **no feed lot, reserve or water-system check**.
- `runDutyRound` (line 527) calls `pay(state, ..., spec.costCents, ...)` and then `recordCareTask(next, duty.herdId, duty.task, clock)` at line 560. `pay` (line 320) posts cost/cash only when `costCents > 0`, so feed/water/bedding (0c) post nothing.
- Night `advanceStandingDuties` (line 693, reached via `advanceDelegationNight` → `labor-system.ts` line 528) repeats `recordCareTask` at line 761 after a seeded attendance roll.
- **Neither path calls `care.ts#creditCareReserves`.** Therefore a standing `feed` duty stamps `lastFedDay` (making `careStatus.neglected` false and raising `careScore` in `herdWelfare`) while `feedReserveKg` stays 0 and no `feed`/`inventory` ledger pair is posted; a standing `water` duty fills no real water seam and bypasses the `stockWaterOutage`/`water_system` guard used by `husbandry_task`. A third writer, `tools/registry/labor.ts#feeding_assist` (lines 173–185), stamps `feed` care before checking for a lot and silently skips the credit when none exists (care.ts line 664). These are live, state-changing paths with the same observable welfare signal as the guarded one.

**Economic consequence (source-derived).** Because `welfarePremiumMultiplier` prices the `careScore` component of the same `herdWelfare` score, the standing-duty path can sustain the premium's care input without buying ration inventory. The premium itself is still capped at +8%; this is an input-cost evasion, not a minting of cash. Ranked High (economically exploitable / materially misleading welfare signal).

## Stage findings

- **WP-09 (High)** — standing-care duty writer bypasses inventory/water guards. Fix and regressions in `findings-and-fixes.md`.
- WP-01 (Critical) remains resolved **for the `husbandry_task` path only**; see "Resolved since prior audit" in `findings-and-fixes.md`.
- WP-08 (Low) partly belongs here: `careStatus` charges 0.25/day stale-bedding for all herds, but `herdWelfare#beddingScore` downgrades only litter species.
