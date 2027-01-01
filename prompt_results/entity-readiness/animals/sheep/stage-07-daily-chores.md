# Stage 07 — Daily management chores: best and worst

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)** with low schema drift (SH-06, SH-07).

## What is expected

Best: daily feed/water checks, FAMACHA scoring/drenching, paddock moves, health observation, annual shearing, scrapie tagging. Worst: skipped drench, empty waterer, continuous grazing, missed clip. `ROUTINE_PROCEDURES`/`CARE_TASK_SPECS` include sheep tasks; a scheduler/Night caller runs them; binding qualified worker/contractor capacity; a blocked chore leaves a recoverable state; a chore cannot be claimed twice in a tick.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `husbandry_task` (feed/water/bedding/vaccinate/deworm/foot_trim/shear/vet/inspect/dispose); `manage_livestock` feed/water/fly_control/call_vet; `manage_herd_work` (hoof_trim/drench/weigh); `shear_wool`; `manage_predation` (guardian) | `animal-care.ts:370`; `registry-livestock-parasites.ts:251`; `crop-animal-expansion.ts:472`; `herd-work.ts` | source-verified |
| Exposed | `CARE_TASK_SPECS.shear = { hours: 1.5, costCents: 2000, healthDelta: 0 }`, feed/water/deworm/vet defined | `care.ts:103` | source-verified |
| Exposed | `ROUTINE_PROCEDURES` includes `tag_id`, `hoof_trim`, `dental`, `castrate`, `pen_cleaning` for `sheep` | `routine-husbandry.ts:60–110` | source-verified |
| Exposed | `SPECIES_CHORES` `hoof_check` and `parasite_check` mapped to `small_ruminant` (covers `sheep`) | `species-husbandry.ts:204–217,272` | source-verified |
| Reachable | Hired operator gated by `stockOperatorQualified`/`routineOperatorSkill`; owner path exempt | `routine-husbandry.ts` | source-verified |
| Reachable | Work-order capacity: `recordDirectHerdChore` counts direct actions against `HERD_CHORE_PHASE_CAP`; `herdWorkCompletionGate` checks due day + paid crew hours | `herd-work.ts`; `livestock-husbandry` chore bookkeeping | source-verified |
| Executed | `recordCareTask` writes a bounded `recentTasks` ledger, stamps per-task day/year (`lastShearYearIndex`, `lastWaterCheck*`, `lastVet*`) and applies health delta once per day | `care.ts` `recordCareTask` ~555–590 | source-verified |
| Executed | `careTaskClaimedThisTick` prevents double-claiming a chore in one tick; a `husbandry_task` retry reports already-claimed | `care.ts` | source-verified |
| Executed | `performSpeciesChore` charges the published cost and applies health delta; blocked when herd missing/invalid | `species-husbandry.ts#performSpeciesChore` | source-verified |
| Effective | Daily feed/water care credits reserves and records the duty; `get_herd_status` surfaces `careStatus` (`neglected`, health penalty) | `care.ts#careStatus` | source-verified |
| Effective | `herdWork` drench reuses `recordTreatment` and resistance accumulation; a ≥0.9 clean-out raises health and clears `fecEpg` | `herd-work.ts#runDrenchDecision` | source-verified |
| Observable | `buildObservation` exposes care ages/neglect (`get_herd_status`), due-task reasons and enabling tool | `observe.ts`; `care.ts#careStatus` | source-verified |
| Settled | Chore costs post to the ledger (`labor`/`professional_fees`/`veterinary` as appropriate); overtime is invoiced once | `care.ts`; `runtime` postings | source-verified |
| Durable | Care ledger bounded (`MAX_CARE_TASK_RECORDS`); procedure records bounded (`MAX_PROCEDURES_PER_HERD=20`); herd-work sessions bounded (`MAX_HERD_SESSIONS=24`) | `care.ts`; `routine-husbandry.ts`; `herd-work.ts` | source-verified |
| Repeatable | Daily/seasonal chain works across the year; previous-year shear no longer blocks this year's clip (see stage 08) | `care.ts`; `applyWoolClip` | source-verified |

## Best versus worst

- **Best:** daily `husbandry_task feed` and `water` (reserve credits), `fec_test`/`famacha_score` + `drench` when warranted, `rotate_pasture`/`graze_paddock` on the 21-day rest, `husbandry_task inspect`, annual `shear_wool`, `scrapie_tag`.
- **Worst:** no drench → `parasiteProgramme` burden persists and resistance grows; empty waterer → `waterReserveL=0` shortfall → `conditionDrift` and mortality; continuous grazing → `overgrazed` ceiling loss; missed clip → fleece grade falls to B/C after `SHEAR_RELIEF_DAYS` (120 d) and heat/flystrike pressure rises.

## Findings

- **SH-06 (Low):** `MANAGE_LIVESTOCK_ACTIONS` omits `shear` and `drench` although the dispatcher accepts them; `famacha_score` delegates to `fec_test` (FEC, not eyelid scoring).
- **SH-07 (Low):** `fec_test`/`famacha_score` and `tag_id`/`scrapie_tag` are not in `DIRECT_LIVESTOCK_CHORE_ACTIONS`, so they do not consume the per-herd phase chore allowance or invoice overtime.

## Required verification

A fixed-seed probe should confirm a second `shear`/`water` in the same tick is refused/credited once, that `HERD_CHORE_PHASE_CAP` overtime is invoiced for direct chores, and that `careStatus` reports neglect after a missed feed day.

## Post-remediation status (2026-12-30)

SH-06 and SH-07 are implemented and verified in `tests/unit/entity-readiness/animals-sheep.test.ts`: `MANAGE_LIVESTOCK_ACTIONS` now advertises the parasite actions it dispatches (`fec_test`, `drench`, `housing_check`, `programme_status`); `DIRECT_LIVESTOCK_CHORE_ACTIONS` includes the canonical sheep compliance actions and `chargeDirectChore` compares the resolved `canonicalAction`, so the ninth same-phase FEC test incurs overtime and a repeated `scrapie_tag` is refused and charged once. Verdict for this stage: **Fully functional (technical support)**.
