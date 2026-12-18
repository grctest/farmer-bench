# Stage 4 — Routine procedures

## Scope

Direct `manage_livestock` procedures (`dehorn`, `castrate`, `tag_id`, `hoof_trim`,
`dental`, `pen_cleaning`) versus mustered `manage_herd_work` days (`schedule`, `trim`,
`weigh`, `drench`). Checks operator skill derived from state, cash gates, seeded
complications, bounded records, recovery, and that neither path bypasses qualification or
duplicates a procedure.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / invariant | Evidence |
| --- | --- | --- | --- | --- |
| `manage_livestock action=dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning` | `HUSBANDRY_ACTION_HANDLERS` in `registry-livestock-husbandry.ts` | `routineProcedureHusbandry` → `applyRoutineProcedure` | `HerdState.procedures` (max 20), `procedureSequence`, optional treatment, health delta, ledger | source-verified: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1381-1466, 1586-1608`; `src/farmbench/engine/routine-husbandry.ts:220-368` |
| Procedure table | `ROUTINE_PROCEDURES` | castrate sheep allowed; tag_id sheep allowed; hoof_trim sheep allowed; dental sheep allowed; dehorn not allowed; pen_cleaning every housed species | species gate `procedureAllowsSpecies` → `SPECIES_NOT_ALLOWED` | source-verified: `engine/routine-husbandry.ts:46-122, 240-242` |
| Operator skill | `routineOperatorSkill(state, operatorId)` | Owner/empty = 1; hired hand = persisted `worker.skill`; caller `skill` is echoed as ignored | skill below `minSkill` → `SKILL_TOO_LOW` with `enablingTool: train_worker` | source-verified: `engine/routine-husbandry.ts:132-142`; `registry-livestock-husbandry.ts:1422-1449` |
| Qualification | `routineProcedureQualified` | `dehorn`/`castrate` need a `livestock_safety` certification or `stockperson` specialty for a hired hand | `OPERATOR_NOT_QUALIFIED` + `enablingTool: manage_workforce` | source-verified: `engine/routine-husbandry.ts:172-187, 246-251` |
| Duplicate guard | same procedure same day | `PRECONDITION_FAILED` before cash | procedure records | source-verified: `registry-livestock-husbandry.ts:1405-1421` |
| Complication | seeded `husbandry.routine` stream | `complication = draw < complicationRate`; posts 50% extra cost, records 14-day withdrawal treatment, −5 health | treatment + follow-up record | source-verified: `engine/routine-husbandry.ts:273-336` |
| `manage_herd_work action=schedule` (`kind` trim/weigh/drench, `day`) | `herdWorkToolEntries` order 116.1, phase `M/A/E`; mutating actions need a stock operator | `scheduleHerdWorkDay` | `extendedSystems.herdWork.sessions` (≤24 active), ledger labor/cash | source-verified: `src/farmbench/tools/registry/herd-work.ts:88-152`; `engine/herd-work.ts:274-348` |
| `action=trim|hoof_trim` | same | `runHoofTrimSession` | session complete, `care.foot_trim`, direct-chore count | source-verified: `engine/herd-work.ts:436-473` |
| `action=weigh` | same | `runWeighSession` | `avgWeightKg`, BCS history, direct-chore count | source-verified: `engine/herd-work.ts:351-433` |
| `action=drench` | same | `derivedFec` reads `parasiteProgramme` FEC or completed health-programme FEC; caller `fecEpg`/`daysSinceFec` echoed; `runDrenchDecision` | treatment withdrawal, resistance accumulator, last product | source-verified: `registry/herd-work.ts:25-76, 176-222`; `engine/herd-work.ts:476-590` |
| Completion gate | `herdWorkCompletionGate` | `NOT_YET_DUE`, `CAPACITY_EXCEEDED` (phase crew hours), `ALREADY_CONTAINED` | sessions + `HERD_WORK_KINDS.hours` | source-verified: `engine/herd-work.ts:232-245, 208-230` |

## Trace

1. **Exposed.** `manage_livestock` and `manage_herd_work` are single registrations.
   Procedure ids are not advertised in `MANAGE_LIVESTOCK_ACTIONS` or the tool
   description (see gap below).
2. **Reachable.** Cash gates post before work. Sheep are allowed for castrate, tag_id,
   hoof_trim, dental and pen_cleaning. Hired operators must be available and specialised.
3. **Executed.** `applyRoutineProcedure` posts a balanced veterinary/cash entry, rolls
   one seeded complication, appends one bounded record and writes the treatment.
   `manage_herd_work` binds a session and charges at scheduling.
4. **Effective.** Weight sessions update the herd average; drench records withdrawal and
   resistance; hoof trim stamps the care ledger.
5. **Observable.** Pen-cleaning overdue alerts come from `speciesChoreAlerts`
   (`pen_cleaning` procedureId). Herd-work due sessions raise `herdWorkAlerts`.
6. **Settled.** Balanced entries, `finance.cashCents` from the ledger, bounded records
   (`MAX_PROCEDURES_PER_HERD` 20, `MAX_HERD_SESSIONS` 24).
7. **Repeatable.** Same-day duplicates refused; next year/day works.

## Gaps recorded at this stage

- **Undiscoverable procedures.** `MANAGE_LIVESTOCK_ACTIONS` lists 31 actions and the tool
  description lists fewer; `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` and
  `fec_test`, `drench`, `housing_check`, `programme_status` dispatch but appear in
  neither. No observation or guide publishes `ROUTINE_PROCEDURES` either (no consumer
  outside the handler). `source-verified`: `registry-livestock.ts:3595-3630`;
  `tools/livestock/livestock.ts:92-101`; `grep ROUTINE_PROCEDURES src/farmbench/tools`.
- **Weigh falls back to the cull default.** `runWeighSession` computes
  `(herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species]) * (0.97..1.03)`, so a sheep
  flock weighed on the purchase day (before the Night tick persists the 25 kg curve
  weight) is stamped at ~80 kg. `source-verified`:
  `engine/herd-work.ts:379-384`; `engine/livestock-breeding.ts:113-121`;
  `engine/livestock-growth.ts:113-124`; `engine/livestock-tick.ts:1776-1790`.
- **Direct drench is looser than the mustered one.** `handleParasiteActions` accepts any
  product string (≤64 chars), does not check `TREATMENT_PRODUCT_RULES` species, and
  hard-codes a 48-tick withdrawal; `runDrenchDecision` validates the product, refuses
  `PRODUCT_SPECIES_MISMATCH`, and uses `rule.defaultWithdrawalTicks`. `source-verified`:
  `registry-livestock-parasites.ts:106-188`; `engine/herd-work.ts:496-547`.
- **Sheep are absent from the growth tables these procedures rely on** (`COHORT_DAILY_GAIN_KG`,
  `COHORT_MARKET_WEIGHT_KG`), so a weigh session cannot show real growth (SRL-01/SRL-07).

## Stage verdict

**Partially functional.** Procedure execution, state-derived skill, cash, complications and
bounded records are solid, and the mustered path ignores caller FEC/skill. The sheep branch
still fails on discoverability, the weigh default, and the two drench authorities.
