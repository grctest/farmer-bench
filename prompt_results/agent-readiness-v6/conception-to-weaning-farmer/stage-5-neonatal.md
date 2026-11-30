# Stage 5: neonatal (conception-to-weaning, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `give_colostrum`, `manage_livestock action=colostrum|feed_colostrum`, minerals/shelter/lambing-prep | `tools/registry/foundation.ts#foundationToolEntries`, `tools/livestock/registry-livestock-followups.ts` | two-day window | source-verified |
| Effective | `COLOSTRUM_WINDOW_DAYS`, `colostrumStatus`, `giveColostrum`, `mineralBalancingDose`, `assessCopperPoisoning` | `engine/livestock-nutrition.ts` (`colostrumMortalityInputs` at `:347`) | litres/calves/head, reserves, withdrawal | source-verified |
| Executed | live mortality | `dailyMortality` (`engine/livestock-reserves.ts:194`), callers `livestock-tick-helpers.ts:307,429` | missed calves, reserves, Night mortality | source-verified |
| Gap | `mortalityCheck` | `engine/livestock.ts:171` compatibility shim; `livestock-tick.ts:3` labels it superseded | no caller | C-01 |

## Trace

`give_colostrum` and related actions consume colostrum litres from reserves within the two-day window; `colostrumMortalityInputs` and `dailyMortality` drive Night neonatal mortality through `livestock-tick-helpers.ts`, with copper withdrawal and cold/wet exposure in herd state and alerts. The live death engine is the reserve/colostrum path: `mortalityCheck` (`livestock.ts:171`) is a compatibility shim with **no caller**, explicitly marked superseded at `livestock-tick.ts:3`. Citing it as the mortality engine would audit a no-op (C-01, High).

Finding link: [C-01](../findings-and-fixes.md#c-01--mortalitycheck-is-a-compatibility-stub-not-the-mortality-engine).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) C-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Historical stage analysis above is retained; no runtime probe was run.
