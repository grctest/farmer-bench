# Stage 6 - Calving

Do assisted conceptions enter the same gestation/birth path as natural breeding, exactly once, with live births, colostrum reserves and herd value?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Caller | Engine | Persisted | Observation | Ledger/NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Night tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | `advanceHerdGestation(herd, phase, {seed, yearIndex, day, tMaxC, rhPct})` | `breeding`, `head`, `daysSinceBirth`, `lactationDay`, `litterAccumulator`, `lastFarrowing*` | `get_herd_status` shows calving due/breeding | herd value and production | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | source-verified |
| Windows | - | `BREEDING_WINDOWS`: cow 450 d / 2.5 / 283 gestation; ewe 240 / 2.5 / 147; doe 150; sow 114 | - | - | - | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` | source-verified |
| Assisted pregnancy | `advanceReproductionNight` / `transferEmbryo` set `breeding = {status:'bred', daysBred:0, species}` | the same gestation function reads `daysBred` | `herd.breeding` | - | - | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`, `#transferEmbryo` | source-verified |
| Birth record | `advanceHerdForTick` | `recordHerdBirth(...)` when calved; colostrum litres per calf | `newbornHead`, colostrum reserves | - | head increases herd value | `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` | source-verified |
| ET genetics | `recordHerdBirth`/cohort path | `resolveCalvingGenetics` consumes `herd.embryoDonorGenetics` (`src/farmbench/engine/livestock-cohorts.ts` line ~1415) | `embryoDonorGenetics` | - | - | `src/farmbench/engine/livestock-cohorts.ts` | source-verified |
| Heat/THI | - | `thiConceptionPenalty`, `gestationLossProbability` applied in gestation | - | - | - | `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `#gestationLossProbability` | source-verified |

## Assessment

Assisted conceptions write the same `breeding` tuple that the gestation authority reads, so they enter the identical birth path; the ET donor genetics stamp is consumed by the cohort genetics resolver. Completion is one-time: `advanceHerdGestation` is the only birth authority and `breeding.daysBred` advances per Night. No finding at this stage (beyond the forecast-row clamp F6, which does not affect the real birth).
