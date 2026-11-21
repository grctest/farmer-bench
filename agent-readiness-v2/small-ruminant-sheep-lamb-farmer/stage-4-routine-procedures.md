# Stage 4 — Routine procedures: dehorn, castrate, tag, hoof trim, dental

## Intended behavior (design docs)

Routine husbandry is a set of **paid, skill-gated herd actions with bounded records
and seeded complications**: `ROUTINE_PROCEDURES` defines dehorn, castrate, tag_id,
hoof_trim and dental; `applyRoutineProcedure` gates on operator skill and cash,
posts the cost, rolls a `husbandry.routine` complication and appends a capped record
(`lat.md/livestock-systems.md#Routine procedures`). The `manage_livestock` action
table is supposed to dispatch these.

## What works now

- Dispatch is real: `manage_livestock` routes
  `dehorn|castrate|tag_id|hoof_trim|dental` through the husbandry handler table in
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` →
  `routineProcedureHusbandry` → `applyRoutineProcedure`
  (`src/farmbench/engine/routine-husbandry.ts:80-158`).
- The engine does real work: skill check (`routine-husbandry.ts:93`), record-cap
  check (`MAX_PROCEDURES_PER_HERD = 20`, `routine-husbandry.ts:63,97`), cash check
  (`routine-husbandry.ts:100-106`), a seeded complication on the `husbandry.routine`
  stream (`routine-husbandry.ts:107-114`), a bounded `HusbandryProcedureRecord`
  (`routine-husbandry.ts:115-121`), a balanced `veterinary`/`cash` posting
  (`routine-husbandry.ts:122-130`) and a `healthPct`/welfare delta
  (`routine-husbandry.ts:131-144`). Veterinary fee postings now derive cash from the
  freshly posted ledger (v1 F1 of `implementation-status.md`), so the next tick's
  cash/ledger invariant holds.

**Fixed-seed probe (seed 1), 20 sheep, day 2:** `manage_livestock {action:'tag_id'}`
→ `OK costCents 11400`; `{action:'hoof_trim'}` → `OK costCents 26600`; both with
`complication:false` and real `herd.procedures` records. All five procedures dispatch.

## What is broken or missing now

1. **Costs are per head and dwarf wool revenue (F12, S3).** Cost is
   `procedure.costCents * Math.max(1, herd.head)`
   (`src/farmbench/engine/routine-husbandry.ts:102`), so the five procedures on a
   19–20 head flock cost roughly $1,000+ while one real annual clip sells for ~$170
   (stage 7). The docs call them "paid skill-gated herd actions" without disclosing
   the per-head multiplier; no `headCount`/partial-flock scope exists.
2. **The skill gate is effectively inert for the owner (F12).**
   `routineProcedureHusbandry` uses `skill = numberArg(input, 'skill', worker?.skill ?? 1)`
   (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1226`), so an
   owner-run farm has skill 1 and every published floor (0.3–0.7 in
   `routine-husbandry.ts:16-57`) passes. The provider fallback schema has no `skill`
   key, so a native caller cannot deliberately set it either; the documented
   operator-skill gate never fires in a normal season.
3. **No species gate (F12).** `applyRoutineProcedure` never checks `herd.speciesId`;
   `dehorn` succeeds on sheep (probe uses `tag_id`/`hoof_trim`; v1 confirmed
   `dehorn`), which is a realism/calibration flaw.
4. **Parallel cheaper hoof-care path.** `husbandry_task foot_trim` has a flat
   `CARE_TASK_SPECS.foot_trim.costCents` (`src/farmbench/engine/care.ts:71-76`) versus
   `1400¢ × head` via the routine path. Both are advertised and neither result
   explains the difference, so a cash-optimising agent abandons the documented tree.
5. **Complications are invisible until after payment.** The roll happens after the
   cash gate and is returned only in `data.complication`; no pre-action risk
   disclosure appears in the tool description or observation.

## Exact fixes

- Publish `costBasis` in `ROUTINE_PROCEDURES` and add a `headCount`/animal scope on
  routine procedures, or make `costCents` a true flat per-herd fee and rebalance the
  table so five procedures do not cost ~6× one wool clip
  (`src/farmbench/engine/routine-husbandry.ts:16-57,102`).
- Export the owner's real husbandry skill into the handler and add `skill`/`operatorId`
  to the `manage_livestock` fallback schema so `SKILL_TOO_LOW` is reachable
  (`registry-livestock-husbandry.ts:1226`,
  `src/farmbench/tools/input-schema-fallbacks.ts:24`).
- Add an `allowedSpecies` policy to `ROUTINE_PROCEDURES` and return `WRONG_SPECIES`
  (`routine-husbandry.ts:16-57`).
- Reconcile `husbandry_task foot_trim` with `manage_livestock hoof_trim` so one is a
  delegation wrapper of the other rather than two price regimes.
- Include expected complication rate in the tool description and pre-action
  observation, and surface realised complications in `get_herd_status`.
