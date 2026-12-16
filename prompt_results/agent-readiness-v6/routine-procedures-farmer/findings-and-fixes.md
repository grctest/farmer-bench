# Findings and fixes

## RP-02 — Medium — Complication follow-up deadline has no reader
- **Owner:** `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` (writes `followUpDueDay` at line 293; interface field at line 20).
- **Evidence (source-verified):** a repository-wide search for `followUpDueDay` finds only the interface declaration and the write. No observation alert, tool read or Night pass consumes it.
- **Impact:** the persona cannot discover when a complication review is due; the deadline is hidden state.
- **Fix:** project due follow-ups into `get_herd_status`/observation alerts with an enabling tool (`manage_livestock` action `treat` or `call_vet`), and clear the deadline when the treatment resolves. Add it to the herd-detail view used by the animals desk.
- **Positive regression:** a procedure that complicates → observation alert names the due day and enabling tool; after treatment clears withdrawal, the alert disappears.
- **Negative regression:** an uncomplicated procedure writes no `followUpDueDay` and produces no alert.

## RP-03 — Low — Handler duplicates the engine species gate; ids derive from retained records
- **Owner:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` (swine denial set at line 1385) vs `src/farmbench/engine/routine-husbandry.ts#procedureAllowsSpecies` (line 105).
- **Evidence (source-verified):** the handler hardcodes `dehorn`/`hoof_trim`/`dental` as swine-denied and returns `WRONG_SPECIES`, while the engine consults the published `ROUTINE_PROCEDURES.allowedSpecies` table and returns `SPECIES_NOT_ALLOWED`. The two code sets can drift when the table changes. Procedure/treatment ids (`PROC-...-<sequence>`, `proc-...-<sequence>`) derive from the highest retained suffix, so the 20-record cap is the only thing keeping the sequence authority intact.
- **Fix:** delete the handler set and rely on `procedureAllowsSpecies`, mapping `SPECIES_NOT_ALLOWED` to the public `WRONG_SPECIES` code with the species and allowed list; persist `procedureSequence` on every write (already read) so pruning cannot reuse a suffix.
- **Positive regression:** swine + `hoof_trim` → `WRONG_SPECIES` with the allowed species list from the table.
- **Negative regression:** sheep + `hoof_trim` → OK and a unique record id.

## Resolved / not reproduced (re-verified in current source)
- **RP-01:** `procedureAdjustedSaleCents` is applied in `src/farmbench/tools/livestock/registry-livestock.ts` (lines 2605, 2785) with `procedureSaleMultiplier`; the multiplier is also published in `src/farmbench/engine/observe.ts:565`. Caller `skill` is echoed as ignored, and `SKILL_TOO_LOW` names `train_worker`.
