# Stage 4 — Husbandry (welfare-premium)

**Stage verdict:** Fully functional.

**Scope:** `manage_livestock` actions `breed`, `assist_birth`, `parturition`/`calving`, routine procedures and `husbandry_task task=shear`; `dystociaAtCalving` at Night, `dystociaRisk` in immediate assistance, state-derived operator skill, paid complications, shearing relief and annual wool-clip guard.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | `task`/`skill` keys; skill ignored at handler. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes husbandry/husbandry_task. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `src/farmbench/tools/registry/animal-care.ts` (321–337) | source-verified | Shear guard `woolLastShearYearIndex`. |
| Engine mutation | `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`, `#shearReliefActive` (1269), `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, `src/farmbench/engine/animal-enterprises.ts` (161–168) | source-verified | Calving loss/dam health, one clip/year. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts` (579–590, 278) | source-verified | Night dystocia and shear relief applied. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Breed/calving seams bounded. |
| Observation | `src/farmbench/tools/registry/foundation.ts` (239,309–336) | source-verified | `dystociaRisk` and severity published in `get_herd_status`. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Complication/vet fees post. |

## Positive path

Night calving uses `dystociaAtCalving` (livestock-tick.ts:579) and immediate inspection publishes a state-derived `damSideDystociaRisk` (foundation.ts:239); `shearReliefActive` is consumed in `herdDiscipline` (livestock-husbandry.ts:278,394), and `animal-enterprises.ts` guards one wool clip per year by `woolLastShearYearIndex`.

## Negative / guard path

Caller-supplied `skill` on routine procedures is ignored in favor of `routineOperatorSkill` (state-derived), so a low-skill worker cannot bypass the procedure gate. No stage-specific defect source-verified.

## Findings

None.
