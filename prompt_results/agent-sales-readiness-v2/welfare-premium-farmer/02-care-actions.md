# Stage 2 — Care actions

**Question:** can the agent take care actions that actually move the welfare
score upward?

## What the source shows

`src/farmbench/engine/livestock-welfare.ts#herdWelfare` sums:

- space (25/20/10/0 by density versus `HERD_HOUSING_CAPS`),
- housing points from `HOUSING_GUIDE_MATRIX` (range > confinement),
- health (`0.2 × healthPct`),
- bedding (10 fresh, 3 stale past 7 days, 6 absent for litter),
- dairy SCC (10/6/1 by `MILK_SCC_THRESHOLDS`),
- care ledger (up to 10, penalized by overdue care and eroded by poor facilities or an inadequate guard yard),
- procedure points.

Care actions that feed these: `husbandry_task` chores and bedding, `vaccinate`/`vet`
health, mastitis treatment (SCC), facility improvements (bunk/trough/creep), and
`move_herd` to better housing/pasture. Each is a paid tool action with persisted
state.

## Verdict

**Works.** Multiple agent actions move real components; the score is recomputed from state, not stored as a caller value.

## Evidence

Source-verified: `engine/livestock-welfare.ts#herdWelfare`.
