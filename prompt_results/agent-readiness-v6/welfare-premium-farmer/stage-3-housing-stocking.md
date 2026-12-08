# Stage 3 - Housing and stocking

Read the herd guide, then create/move housing, assign or rotate pasture, and verify capacity,
headroom, fences/water, 21-day paddock rest, residual limits, density pressure and welfare inputs.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_herd_guide` (`src/farmbench/tools/registry/housing.ts:978`), `create_housing` (`:990`), `move_herd` (`:1003`), `assign_pasture` (`:1144`), plus rotation/graze entries (`housingToolEntries`). |
| Reachable | Pass | Standard cash/machinery gates. |
| Executed | Pass | Handlers mutate housing/pasture state. |
| Effective | Partial | `HOUSING_GUIDE_MATRIX` feeds `herdWelfare`'s housing score (`livestock-welfare.ts:112-120`), but `checkHousingCapacity` gates only move/assignment tools and the space score uses the species cap, not the assigned housing capacity (`livestock-welfare.ts:101-110`; NEW-01); grazing helpers drive stock pressure (`src/farmbench/engine/housing-grazing.ts`). |
| Observable | Pass | Overstocked/confined issues in the welfare report (`livestock-welfare.ts:110-122`). |
| Settled | Pass | Housing persisted on state. |
| Repeatable | Pass | Deterministic. |

## Trace

- Tool/schema: housing tool entries.
- Handler: `housingToolEntries` (`housing.ts`).
- Engine mutation: `state.housings`, `herd.housingId`, pasture assignments.
- Scheduler/Night caller: `overstockingConditionPenalty` / `overstockingMortalityUplift` in the tick
  (`housing-grazing.ts`).
- Persisted state/invariants: housing capacity.
- Observation/alert: welfare issues.
- Ledger/NAV: housing build costs.
- Source symbols: `HERD_HOUSING_CAPS` `src/farmbench/engine/livestock-constants.ts`,
  `stockingDensityAuHa` `src/farmbench/engine/housing-grazing.ts`,
  `grazingDaysAvailable` `src/farmbench/engine/housing-grazing.ts`.
- Evidence class: source-verified.

## Notes

Fully functional at source level: housing and density are real inputs to `herdWelfare` and the tick.
