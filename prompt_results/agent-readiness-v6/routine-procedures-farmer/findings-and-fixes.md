# Findings and fixes - routine-procedures farmer

Ranked. Evidence classes: source-verified (S), committed-artifact (C), runtime-probed (R), historical (H). None are runtime-probed.

## RP-02 - Complication follow-up date is write-only

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` (writes `followUpDueDay` at line 296); `src/farmbench/engine/state/herd-state.ts#HusbandryProcedureRecord`.
- Re-verified: `grep followUpDueDay src` returns exactly 2 hits, both in `engine/routine-husbandry.ts` (declaration line 20, write line 296); no reader in observation, alerts, handlers or Night passes (source-verified).
- Why: a grep of `src` for `followUpDueDay` returns only the declaration and the write. No observation, alert, handler or Night pass reads it, so the agent is never told a follow-up is due and cannot recover the lost welfare/health expected after a complication.
- Exact fix: in `src/farmbench/engine/observe.ts#buildObservation` (or the husbandry alert builder), add a slice that maps unexpired procedure records with `followUpDueDay <= clock.day` to an alert `{ code: 'PROCEDURE_FOLLOWUP_DUE', enablingTool: 'manage_livestock', procedureId, herdId }`; clear it when a later treatment record for the same procedure exists.
- Positive regression: force a complication on a seeded procedure, advance to `followUpDueDay`, assert one high-severity alert naming `manage_livestock`, then treat and assert it clears.
- Negative regression: a clean procedure record must produce no follow-up alert at any day.

## RP-04 (Medium, scope corrected) - Published `pen_cleaning` procedure has no `manage_livestock` handler

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (`pen_cleaning`, lines 93-101) versus `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#HUSBANDRY_ACTION_HANDLERS` (lines 1562-1583, no `pen_cleaning`).
- Why: `isRoutineProcedure('pen_cleaning')` is true and `applyRoutineProcedure` has a care-task branch for it (`routine-husbandry.ts:227-232,357-359`), but the action table never routes to that handler, so `manage_livestock action=pen_cleaning` falls through to `null` and cannot execute. This is a helper with no live caller, i.e. not an implemented loop.
- Correction (enhancement pass): the "cannot execute" consequence holds only for `manage_livestock`. The same care task is reachable through `husbandry_task task=pen_cleaning` (`src/farmbench/tools/registry/animal-care.ts:344` with `CARE_TASKS` at `src/farmbench/engine/care.ts:22-39`, recorded at `animal-care.ts:579`), so the welfare/health outcome is not dead overall. What is still broken is the advertised recovery path: `speciesChoreAlerts` emits `enablingTool: 'manage_livestock action=pen_cleaning'` for overdue feedlot pens (`src/farmbench/engine/species-husbandry.ts:679-686`, surfaced at `src/farmbench/engine/observe-views.ts:3405`), and that action returns `VALIDATION_ERROR` (`src/farmbench/tools/livestock/registry-livestock.ts:418`). Severity stays Medium because the alert directs the agent to a dead end even though a workaround exists.
- Exact fix: add `pen_cleaning: routineProcedureHusbandry` to `HUSBANDRY_ACTION_HANDLERS`, or remove `pen_cleaning` from `ROUTINE_PROCEDURES` and its unreachable care branch if it is intentionally retired; either way change the species alert's `enablingTool` to a reference that validates (e.g. `husbandry_task task=pen_cleaning`), ideally through `validateRegisteredToolReference` as `observe.ts:496-513` does for the feed-hazard alert.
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

## New findings (enhancement pass)

## NEW-01 - Procedure recency window is year-blind, so stale records keep scoring

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore` (line 191: `day - record.day <= 365`), consumed by `src/farmbench/engine/livestock-welfare.ts#welfareIndex` (line 198) and `#procedureSaleMultiplier` (line 238); record shape at `src/farmbench/engine/state/herd-state.ts#HusbandryProcedureRecord` (lines 113-119 carries both `yearIndex` and `day`).
- Why: `clock.day` is day-of-year 1..365 and rolls back to 1 when `yearIndex` increments (`src/farmbench/engine/clock.ts#advancePhase`, lines 122-131). The filter subtracts day-of-year values only, ignoring `record.yearIndex`. A procedure on day 10 of year 0 viewed on day 350 of year 1 computes `340 <= 365` and still counts as "recent" although it is 705 days old; a record from a prior year can also produce a negative difference and count as recent indefinitely. Clean and complicated records therefore keep feeding welfare and the sale multiplier long after the published 365-day window, and the same arithmetic is used for both the welfare score and realized sale price. This only manifests across a year boundary, so a single 365-day season is unaffected, but the second-cycle/durability gate and multi-year runs are not.
- Exact fix: compute recency from an absolute day, e.g. pass `clock` (or `yearIndex` + `day`) into `husbandryProcedureScore` and compare `(yearIndex - record.yearIndex) * 365 + (day - record.day) <= 365` (or reuse the tick-based absolute day helper used elsewhere); update both callers in `livestock-welfare.ts`. Do the same year-aware comparison for `followUpDueDay` when RP-02 gets a reader, since that field is also stored as a bare day-of-year.
- Positive regression: plant a clean record at year 0 day 10, advance to year 1 day 350, assert the score no longer includes it and the sale multiplier equals the no-history baseline; a record 10 days old at the same date is included.
- Negative regression: within one year the score is unchanged versus today for the same record set (day 100 record viewed day 200 keeps its exact contribution).

## Enhancement pass summary

- RP-02: confirmed (no reader for `followUpDueDay`; still Medium).
- RP-03: confirmed (duplicated swine gate, `WRONG_SPECIES` vs `SPECIES_NOT_ALLOWED`, case-only ID prefix difference; still Low).
- RP-04: corrected (still Medium) - the dead `manage_livestock` action and dead-end alert are confirmed, but `husbandry_task task=pen_cleaning` is a live workaround, so "cannot execute" was too broad.
- Invalidated: none.
- New: NEW-01 (year-blind procedure recency window, Medium).
- Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new.
