# Findings and fixes - routine-procedures farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 1, Low 2**.

Prior-review note: RP-01 is confirmed resolved - `procedureAdjustedSaleCents` is live in sale pricing (`src/farmbench/tools/livestock/registry-livestock.ts:2618-2620`, `:2797-2799`), `SKILL_TOO_LOW` names the registered `train_worker` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1420-1440`; `src/farmbench/tools/registry/labor-training.ts:26`), and a caller `skill` argument is echoed as ignored (`:1413-1416`). Not re-reported.

---

## Medium

### RP-02 - A complication's follow-up deadline is written but never read or alerted

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` writes `followUpDueDay: clock.day + COMPLICATION_WITHDRAWAL_DAYS` (`routine-husbandry.ts:296`); the field is declared at `:20`. No other file reads it.
- Why: after a seeded complication the agent gets a 14-day withdrawal and a health hit, but nothing surfaces when the follow-up is due - no alert, no status field, no enabling tool - so the "complication recovery" loop is one-sided. The field is also a bare day of year with no year index, so a complication after day 351 produces a due day that wraps into the next year and can never be interpreted correctly.
- Exact fix: publish `followUpDueDay` (with `followUpDueYearIndex`) in `get_herd_status` and raise a herd alert naming the next tool (`manage_livestock action=treat` or `call_vet`) when it is due; or drop the field if no follow-up action is intended. Compute it with the absolute ordinal and convert back to (year, day).
- Positive regression: a complication on day 355 shows a due follow-up in the next year and an alert on day 4 of the next season.
- Negative regression: a clean procedure writes no follow-up and raises no alert.

---

## Low

### RP-03 - Species refusal uses different codes in the handler and the engine

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1384-1396` (`WRONG_SPECIES` for swine on dehorn/hoof_trim/dental) vs `src/farmbench/engine/routine-husbandry.ts:236-237` (`SPECIES_NOT_ALLOWED` from `procedureAllowsSpecies`).
- Why: the handler duplicates a subset of the engine's species table with a different code, so the same invalid request returns `WRONG_SPECIES` or `SPECIES_NOT_ALLOWED` depending on which gate fires first; a caller retrying on one code may mis-handle the other. The handler set can also drift from `ROUTINE_PROCEDURES`.
- Exact fix: delete the handler's swine pre-check and let `procedureAllowsSpecies` be the single authority, returning one code with `allowedSpecies` in the data.
- Positive regression: dehorning a swine herd returns one code listing the allowed species.
- Negative regression: a valid species still proceeds.

### RP-04 - The `pen_cleaning` procedure has no public action while an alert advertises it

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES.pen_cleaning` (`routine-husbandry.ts:93-101`) and its branch (`:226-231`, `:355-360`); missing from `HUSBANDRY_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1585-1600`); advertised at `src/farmbench/engine/species-husbandry.ts:680-686` (`enablingTool: 'manage_livestock action=pen_cleaning'`).
- Why: the alert tells the agent to call an action that returns `VALIDATION_ERROR`, so a documented recovery path is dead; the engine support and care-task claim exist without a caller. `remediate_pen` (`src/farmbench/tools/livestock/registry-livestock.ts:3356-3420`) is the working equivalent.
- Exact fix: either add `pen_cleaning: routineProcedureHusbandry` to the handler map (and keep the per-tick care claim) or change the alert's enabling tool to `manage_livestock action=remediate_pen`.
- Positive regression: the alert's named action either succeeds or is replaced by one that does.
- Negative regression: a clean pen raises no alert and no procedure can be claimed twice in one tick.
