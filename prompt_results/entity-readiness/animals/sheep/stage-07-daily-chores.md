# Stage 7 - Daily management chores (best and worst)

**Status: Partially functional (source-verified).** Sheep-relevant care tasks,
routine procedures and parasite work are wired through the live tick and paid
handlers. The advertised `manage_livestock action=shear` has no handler, and the
`famacha_score` alias is a faecal egg count rather than anaemia scoring.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Sheep care tasks exist | `husbandry_task` | `care.ts#CARE_TASK_SPECS` (`feed/water/bedding/clean/deworm/foot_trim/shear/inspect/vet/dispose`; `shear` 1.5 h, 2,000 c) | `herd.care` | care status | ledger via `recordCareTask` | source-verified |
| Sheep routine procedures | `manage_livestock action:castrate/tag_id/hoof_trim/dental` | `routine-husbandry.ts#ROUTINE_PROCEDURES.allowedSpecies` includes `sheep`; `#applyRoutineProcedure` | `herd.procedures` | procedure records | cost + welfare | source-verified |
| Daily tick runs care/parasite/welfare | Night | `livestock.ts#createLivestockSystem` -> `livestock-tick.ts#advanceHerdForTick` -> `livestock-husbandry.ts#herdDiscipline`; `livestock-detail-tick.ts#advanceHerdDetail` | herd state | notices | health/mortality | source-verified |
| One chore per phase/day | `husbandry_task`, chores | `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`; `herd-work.ts#recordDirectHerdChore` with `HERD_CHORE_PHASE_CAP` and overtime pricing | `herd.care`, extended systems | chore count in result | ledger (overtime) | source-verified |
| FAMACHA alias | `manage_livestock action:famacha_score` | `registry-livestock.ts` `SHEEP_ACTION_ALIASES` -> `fec_test`; `registry-livestock-parasites.ts#handleParasiteActions` charges 2,500 c and records `fecEpg` | `herd.parasiteProgramme` | result `fecEpg`, `drenchAdvised` | veterinary debit | source-verified |
| Scrapie tag alias | `manage_livestock action:scrapie_tag` | alias -> `tag_id`; `finishResult` persists `animalTag` | `herd.animalTag` | result | routine procedure cost | source-verified |
| Predation/barn chores | `manage_predation`, `assign_guardian` | `predation.ts#predationRisk`, `#checkBarnHygiene`, `#installPredatorControl`; `registry/predation.ts` | predation seam | alerts | kill/injury ledger | source-verified |
| `shear` action dispatch | `manage_livestock action:shear` | scope parsed in `registry-livestock.ts:385`, but no handler claims `shear`; falls through to `VALIDATION_ERROR {action:'shear'}` | none | generic error | none | source-verified |
| Wool collect | `manage_livestock action:collect product:wool` | `DAILY_COLLECT_PRODUCTS.sheep=['wool']`, but no writer adds wool `productUnits` (daily units are 0 and `applyWoolClip` only consumes) | `productUnitsByProductId.wool` | zero-unit result | none | source-verified |

## Trace

Daily care is the direct-charge path: each task has published hours, cost and
health delta; the first chores in a phase are free capacity and extra chores pay a
loaded-wage overtime posting. Parasite work (FEC, drench, footbath, fly control,
housing check) mutates `herd.parasiteProgramme` and feeds the nightly discipline
penalties. The `shear` care task and the dedicated `shear_wool` tool both delegate
to one clip authority; the `action=shear` spelling is a leftover scope branch.

## Findings

- **SHP-16 (Low):** `manage_livestock action=shear` is dead: `registry-livestock.ts`
  parses cohort scope for `shear` but no handler implements it, so the call ends in
  a generic `VALIDATION_ERROR` with no enabling tool. Fix: either route it to the
  shared clip authority (`livestock-husbandry.ts#applyWoolClip`) or delete the
  branch and return `VALIDATION_ERROR` naming `shear_wool`/`husbandry_task shear`.
  Positive: the error names a working tool. Negative: non-sheep herds still refuse.
- **SHP-17 (Low):** `collect product:wool` is advertised but can only collect zero
  units, because nothing accrues wool into `productUnitsByProductId` (the daily
  output is a projection and the clip only consumes). Fix: either remove `wool`
  from `DAILY_COLLECT_PRODUCTS.sheep` with a redirect to `shear_wool`, or accrue the
  annual clip into units and keep the one-clip gate. Positive: an agent asking for
  wool is told to shear. Negative: egg/milk collect unchanged.
- **SHP-18 (Low):** `famacha_score` is documented as "FAMACHA" but implements a
  paid FEC test (EPG) with no anaemia/eye-score or packed-cell-volume model. The
  drench decision uses `fecEpg >= 200`. Fix: rename the alias or add a FAMACHA
  score field feeding drench priority. Positive: the result names both the EPG and
  a FAMACHA band. Negative: non-sheep herds still get `VALIDATION_ERROR`.
