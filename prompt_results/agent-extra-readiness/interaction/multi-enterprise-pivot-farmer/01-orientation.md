# Stage 1 — Orientation

**Status: WORKS.** Active domains, capabilities and tools are visible before the pivot.
*Evidence: source-verified + runtime-probed.*

`lat.md/state-model.md#Active domains` states domains activate from state presence, with
`farm` always active and `apiary`/`bees` together on colonies. (committed-artifact)
Seed-1 probe: `get_observation` returned `domains:
[farm, livestock, machinery, storage]` and `capabilities` with seven rows
(livestock, apiary, machinery, storage, manure, aquaculture, extendedSystems). The four
concrete tool names are registered in `TOOL_REGISTRY` (`buy_land` at
`tools/registry/leases.ts:502`, `buy_machine` at `tools/registry/machinery.ts:876`;
livestock/bees entries in the livestock registries). *runtime-probed + source-verified.*

Gap: the capability list has no `bees` or `farm` row even though both are active domains
(stage 4). The status view cannot show those two as explicitly configured.
