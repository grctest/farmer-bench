# Verification - routine-procedures farmer

## What was verified

- The five dispatched procedure actions exist in the handler table and route to `applyRoutineProcedure` (source-verified).
- Species gating, state-derived operator skill, ignored caller `skill`, cash check, integer per-head cost, seeded complication on `husbandry.routine`, bounded 20-record history and unique sequence (source-verified).
- Complication writes a shared treatment/withdrawal record and an extra balanced ledger entry (source-verified).
- Procedure history is consumed by welfare and sale pricing; `procedureAdjustedSaleCents` has live callers (source-verified).
- `followUpDueDay` has no reader (grep over `src`, 2 hits both in the writer file).
- `pen_cleaning` is in the engine table but absent from the handler table.

## What was not verified

- No runtime run, no dispatcher probe, no model provider. Weights, seeded outcomes and profitability are "not re-probed".
- The 365-day economic result for the persona is unknown.
- Exact provider-visible schema for every alias was checked at the fallback-key layer, not by executing `exportToolSchemas`.

## Queries and reads

- `grep followUpDueDay` over `src` -> 2 hits, both `engine/routine-husbandry.ts`.
- `grep procedureSaleMultiplier|procedureAdjustedSaleCents|husbandryProcedureScore` over `src/farmbench` -> live callers in `observe.ts`, `livestock-welfare.ts`, `livestock-sale-gate.ts`, `registry-livestock.ts`.
- `grep dehorn|castrate|tag_id|hoof_trim|dental` in `registry-livestock-husbandry.ts` -> handler table lines 1578-1582.
- Read `engine/routine-husbandry.ts` in full; `tools/livestock/registry-livestock-husbandry.ts` around 60-120, 1340-1442, 1555-1583; `tools/input-schema-fallbacks.ts` 520-1000.

## Evidence summary

- Source-verified: RP-02, RP-03, RP-04 and all stage-matrix pass rows.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon, `standard` herd detail assumed. Runtime marked **not re-probed**.

## Enhancement pass

Re-verified every finding and the stage claims against current source; runtime behavior not re-probed (no dispatcher probe authorized).

- Re-verified: RP-02 (`followUpDueDay` still has no reader), RP-03 (swine pre-check and case-only ID prefixes still present in `registry-livestock-husbandry.ts:1369-1380` and `routine-husbandry.ts:285,289`), RP-04 (`pen_cleaning` still absent from `HUSBANDRY_ACTION_HANDLERS` at `registry-livestock-husbandry.ts:1562-1583`), plus stage 2/3/4/5/6 claims (`routineOperatorSkill`, `ignoredArgs`, fallback `skill` filter at `input-schema-fallbacks.ts:989`, `procedureSaleMultiplier` callers, `procedureAdjustedSaleCents` use at `registry-livestock.ts:2569-2571,2741-2743`, `0.97 + score*0.06` at `livestock-welfare.ts:234-240`).
- Corrected: RP-04 scope - `pen_cleaning` is executable through `husbandry_task` (`animal-care.ts:344`), but the overdue-pen alert advertises the dead `manage_livestock action=pen_cleaning` (`species-husbandry.ts:679-686` -> `registry-livestock.ts:418` `VALIDATION_ERROR`).
- New: NEW-01 - `husbandryProcedureScore` filters by day-of-year only (`routine-husbandry.ts:191`), so records from prior years can count as "recent"; `clock.day` resets at year rollover (`clock.ts:122-131`).
- Could not be verified: seeded complication rates, profitability and any dispatcher outcome (runtime not re-probed).
- Queries/reads: `grep followUpDueDay`, `grep pen_cleaning`, `grep HUSBANDRY_ACTION_HANDLERS`, `grep procedureSaleMultiplier|procedureAdjustedSaleCents|husbandryProcedureScore`, `grep husbandryProcedureScore(`, `grep applyRoutineProcedure`, `grep penCleaningDueDays`, `grep CARE_TASKS`; read `engine/routine-husbandry.ts`, `engine/care.ts` (1-120, 330-529), `engine/clock.ts`, `engine/species-husbandry.ts` (630-729), `engine/observe.ts` (490-549), `engine/livestock-welfare.ts` (180-259), `engine/livestock-sale-gate.ts` (130-189), `tools/livestock/registry-livestock-husbandry.ts` (40-119, 660-789, 1340-1459, 1550-1583), `tools/livestock/registry-livestock.ts` (370-449), `tools/registry/animal-care.ts` (300-459, 460-679, 840-919), `tools/input-schema-fallbacks.ts` (970-1009), `engine/state/herd-state.ts` (100-139).
- Evidence classes: all enhancement claims source-verified; none committed-artifact, runtime-probed or historical.
