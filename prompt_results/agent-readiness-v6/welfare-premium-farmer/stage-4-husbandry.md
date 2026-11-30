# Stage 4 — Husbandry — welfare-premium farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Gates | Evidence class |
|---|---|---|---|---|
| `manage_livestock` (`breed`/`assist_birth`/`parturition`/`calving`), routine procedures, `husbandry_task task=shear` | `tools/livestock/registry-livestock.ts`, `engine/routine-husbandry.ts` | `engine/livestock-husbandry.ts#dystociaAtCalving/#shearingYield/#shearReliefActive`, `engine/livestock-ration.ts#dystociaRisk`, `engine/routine-husbandry.ts#applyRoutineProcedure` | Night `dystociaAtCalving`, state-derived operator skill, paid complications, shearing relief, annual wool-clip guard; no double-credit/charge | source-verified |

## Complete trace

Immediate and Night husbandry paths are live and do not double-credit or double-charge. No stage-4 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
