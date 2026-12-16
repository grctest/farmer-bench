# Stage 4 - Breeding and health

Verdict: **Fully functional**.

Goal: breed, farrow, colostrum, treat, report disease, standstill status - with species windows, gestation/litter progression, withdrawal, quarantine and reportable standstills; castrate/tag skill-gated.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Breeding windows | `BREEDING_WINDOWS` (`src/farmbench/engine/livestock-breeding.ts`) - sow 240 days window / 2.5 condition / 114-day gestation | source-verified (doc + symbol) |
| Gestation/litter | `advanceHerdGestation` (live Night authority) with fractional litter accumulator; `gestationLossProbability` (`:363`) and `thiConceptionPenalty` (`:350`) fold dam risk and heat | source-verified |
| Colostrum | `giveColostrum` (`src/farmbench/engine/livestock-nutrition.ts`), `COLOSTRUM_WINDOW_DAYS`, `colostrumStatus` | source-verified |
| Treatment/withdrawal | `recordTreatment` (`livestock-health.ts`), `withdrawalTicksRemaining`, `checkLivestockSaleAllowed` | source-verified |
| Disease/quarantine | `advanceHerdDisease` (`livestock-disease.ts`), `herdQuarantined`, `DAIRY_ADDED_PATHOGENS` (not swine), reportable standstill in `livestock-reportable.ts` | source-verified |
| Routine procedures | `applyRoutineProcedure` (`routine-husbandry.ts:210`) with `routineOperatorSkill` (`:122`) - castrate/tag are skill-gated | source-verified |
| Herd work | `runWeighSession` (`herd-work.ts:351`) and drench prerequisites real (stage 5 of prompt 12) | source-verified |

## Gate Results

- Exposed/reachable/executed: pass - actions in the husbandry/follow-up/depth tables.
- Effective: pass - gestation, litter, withdrawal, quarantine persist in herd state.
- Observable: pass - calving due, withdrawal and quarantine published.
- Settled/durable: pass - records bounded and invariant-checked.
- Repeatable: pass - next gestation cycle.

No findings at this stage.
