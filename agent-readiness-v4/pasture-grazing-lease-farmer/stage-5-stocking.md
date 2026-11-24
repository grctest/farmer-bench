# Stage 5 — Stocking (v4)

**Works now (engine), unobservable (agent).** Stocking density, overstocking condition penalty and mortality uplift are live in `src/farmbench/engine/livestock-tick.ts:796-812` via imported `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` (`:37-40`). The sustainable-AU threshold is still a private constant `SUSTAINABLE_AU_PER_HA` (`:106`).

**Still-open (PG-8).** Density, threshold and penalties never reach `get_observation` or `get_herd_guide`; the stale `housing-grazing.ts:2-7` note still calls these helpers dead. The newly created leased pasture field (PG-1) gives density an acreage base, but the agent cannot see it. Source-verified, runtime not re-probed.

**Fix.** Export the threshold, publish density/penalty in observation and `get_herd_guide`, and call the stocking helpers on the paddock path; see `findings-and-fixes.md#PG-8`.
