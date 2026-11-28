# Stage 1 — Orientation

**Status: PARTIAL.** Domains and opportunities are visible; per-domain coverage is not.
*Evidence: runtime-probed + source-verified.*

`lat.md/tools.md#Observations` promises domains and a bounded opportunities list;
`lat.md/state-model.md#Active domains` defines the real domain set. (committed-artifact)
Seed-1 probe: `get_observation` returned `domains:[farm, livestock, machinery, storage]`
and `capabilities` with seven rows (no `bees`/`farm`); `get_profit_levers` returned 41
levers while the observation slice caps at 8. After `manage_bees establish`, `bees`
appeared in `activeDomains` but not in the capability rows. *runtime-probed.*

There is no `nightEffects`-per-domain slice, so the agent cannot verify automation
coverage from the observation surface.
