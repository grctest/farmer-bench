# Stage 6 — Mortality settlement

Are neonatal losses settled against the protection actually in place?

## What works

- Neonatal losses accumulate into `headLost` in the husbandry pass: brooder (`src/farmbench/engine/livestock-husbandry.ts:467`), creep (`:479`), cold-wet newborn share (`:584-590`), and the tick subtracts `discipline.headLost` from the herd (`src/farmbench/engine/livestock-tick.ts:946-948`) with value written down by `herdValueAfterMortality` (`src/farmbench/engine/livestock.ts:555-569`).
- `dailyMortality` also prices a neonatal-cover term: `uncovered = (1 - neonatalCover) * newbornShare` adds mortality (`src/farmbench/engine/livestock-reserves.ts:210-211`, `:250-256`), so colostrum/protection shortfall has an independent path.
- The tick feeds thermal and condition inputs into mortality (`livestock-tick.ts:939-945`), and `livestock-tick-helpers.ts` adds cohort mortality for tracked detail.

## What is broken or missing

- **Brooder loss is over-scaled to the whole herd** (`livestock-husbandry.ts:467`), so settlement is not proportional to the protected cohort.
- **Protection is not netted against loss.** Each assessment contributes its own loss independently; there is no single coverage term that reduces the neonatal death rate by the protection actually present, so double counting between cold-wet and brooder/creep is possible.
- Cohort-level mortality exists in the helper path (`livestock-tick-helpers.ts:413-442`) but the brooder/creep losses are herd aggregates, so a protected cohort cannot show lower mortality than its herd-mate.
- `bodyConditionScore` divergence between protected and unprotected cohorts is indirect (through health delta into condition drift), not a direct protection input.

## Evidence

- `src/farmbench/engine/livestock-husbandry.ts:467`, `:479`, `:584`
- `src/farmbench/engine/livestock-tick.ts:946`
- `src/farmbench/engine/livestock-reserves.ts:250`
- `src/farmbench/engine/livestock-tick-helpers.ts:413`
