# Findings and fixes - routine-procedures farmer

Ranked. Evidence classes: source-verified (S), committed-artifact (C), runtime-probed (R), historical (H). None are runtime-probed.

## RP-02 - Complication follow-up date is write-only

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` (writes `followUpDueDay` at line 296); `src/farmbench/engine/state/herd-state.ts#HusbandryProcedureRecord`.
- Why: a grep of `src` for `followUpDueDay` returns only the declaration and the write. No observation, alert, handler or Night pass reads it, so the agent is never told a follow-up is due and cannot recover the lost welfare/health expected after a complication.
- Exact fix: in `src/farmbench/engine/observe.ts#buildObservation` (or the husbandry alert builder), add a slice that maps unexpired procedure records with `followUpDueDay <= clock.day` to an alert `{ code: 'PROCEDURE_FOLLOWUP_DUE', enablingTool: 'manage_livestock', procedureId, herdId }`; clear it when a later treatment record for the same procedure exists.
- Positive regression: force a complication on a seeded procedure, advance to `followUpDueDay`, assert one high-severity alert naming `manage_livestock`, then treat and assert it clears.
- Negative regression: a clean procedure record must produce no follow-up alert at any day.

## RP-04 - Published `pen_cleaning` procedure has no tool handler

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (`pen_cleaning`, lines 93-101) versus `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#HUSBANDRY_ACTION_HANDLERS` (lines 1562-1583, no `pen_cleaning`).
- Why: `isRoutineProcedure('pen_cleaning')` is true and `applyRoutineProcedure` has a care-task branch for it (`routine-husbandry.ts:227-232,357-359`), but the action table never routes to that handler, so `manage_livestock action=pen_cleaning` falls through to `null` and cannot execute. This is a helper with no live caller, i.e. not an implemented loop.
- Exact fix: add `pen_cleaning: routineProcedureHusbandry` to `HUSBANDRY_ACTION_HANDLERS`, or remove `pen_cleaning` from `ROUTINE_PROCEDURES` and its unreachable care branch if it is intentionally retired.
- Positive regression: dispatch `manage_livestock action=pen_cleaning` on a feedlot herd and assert `OK`, a care task recorded, and cash posted once; a second same-tick call returns `PRECONDITION_FAILED`.
- Negative regression: `pen_cleaning` on a non-feedlot species returns `SPECIES_NOT_ALLOWED` and posts no cash.

## RP-03 - Handler and engine disagree on species rejection codes and ID casing

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` (lines 1369-1379) versus `src/farmbench/engine/routine-husbandry.ts#procedureAllowsSpecies` (lines 108-115, checked at 233-235); ID prefixes at `routine-husbandry.ts:285` (`proc-...`) and `:289` (`PROC-...`).
- Why: for swine `dehorn`/`hoof_trim`/`dental` the handler returns `WRONG_SPECIES` before the engine can return `SPECIES_NOT_ALLOWED`, so identical invalid input yields different codes depending on which layer is reached. The complication treatment id and the procedure record id share the same suffix and differ only by case, so any case-insensitive ID consumer sees a collision. The species set is also duplicated between layers.
- Exact fix: delete the local `speciesDeniedForSwine` pre-check and let `procedureAllowsSpecies` be the single authority (map its code to `WRONG_SPECIES` in one place if that code is preferred); give the treatment id a distinct prefix such as `PROC-TX-...`.
- Positive regression: swine `dehorn` returns exactly one documented code and posts no cash; procedure and treatment IDs for one complication are distinct under case-insensitive comparison.
- Negative regression: a species allowed by the table (e.g. `castrate` on swine) still succeeds and posts cost once.
