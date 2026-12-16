# Testing prompt: The realism_v1 deep-detail farmer

This is **not** a production strategy. It is a test of the `realism_v1` stack (the only ruleset) under sustained agent use: sub-field zones, 1 m grid truth, cohort/individual livestock, zone commits, and grid snapshots. The concern is that the realism path is only partially reachable under sustained use.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/architecture.md` — Rulesets and comparability; `lat.md/spatial-realism.md` — zones, grid truth, sharding, snapshots.
- `lat.md/spatial-internals.md` — kernels, shards, LOD, deltas, coverage masks.
- `lat.md/scheduler.md` — Coverage encoding, zone commits, work orders.
- `lat.md/livestock.md` — Detail levels; `lat.md/nutrient-herd-detail.md` — cohort caps and paging.
- `lat.md/state-model.md`, `lat.md/persistence.md` — extended state and grid snapshots.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what realism adds.

## 2. Test objective

Adopt the perspective of an agent running a full season under the default `realism_v1` ruleset with 1 m cells and individual livestock detail (the `SPATIAL_DEFAULTS`/`resolveLivestockDetail` defaults), farming zoned fields and an individual-detail herd. Check that zones and grid truth are observable, work orders cover zones exactly, livestock detail is paged and capped, and standard runs remain bit-identical. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Configuration** — `SPATIAL_DEFAULTS`, `resolveSpatialConfig`, `resolveLivestockDetail`; invalid cell sizes and livestock detail rejected; `realism_v1` is the only ruleset.
2. **Zones/grid** — `get_zone_detail`, `get_grid_status`, zone-based work orders, `coverageGridForOrder`, RLE/run caps and legacy fallback.
3. **Zone commits** — `zoneFactor = factor^(zoneAcres/orderAcres)` composes to the legacy whole-field effect; `applyProportionalFieldEffect` correct.
4. **Livestock detail** — `ensureIndividuals`, SEIR spread, EPDs, `FULL_INDIVIDUAL_TABLE_CAP`, `SENTINEL_SAMPLE_CAP`, `ANIMAL_PAGE_LIMIT`; observation never dumps unbounded tables.
5. **Night ticks** — grid-tick and detail-tick systems run in canonical order; `runTick` throws on system-set divergence rather than silently changing physics.
6. **Persistence** — grid snapshots and deltas replay exactly; NAV and scoring comparable within the ruleset only.
7. **Comparability** — the same seed and ruleset must hash identically across repeated runs; never mix rulesets in one comparison.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/run-config.ts` (`SPATIAL_DEFAULTS`, `resolveSpatialConfig`, `resolveLivestockDetail`), `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER`, `runTick` divergence guard), `src/farmbench/engine/systems.ts`.
- `src/farmbench/engine/spatial/grid.ts`, `grid-tick.ts`, `src/farmbench/engine/spatial/layers.ts`, `src/farmbench/engine/zone-fanout.ts`, `src/farmbench/engine/realism/zone-nav.ts`, `src/farmbench/engine/realism/zone-observation.ts`, `src/farmbench/engine/zone-observability.ts`.
- `src/farmbench/engine/scheduler/work-orders.ts` (coverage masks, `WORK_ORDER_MASK_CELL_CAP`, `WORK_ORDER_MASK_RUN_CAP`, `assertCoverageInvariants`), `src/farmbench/engine/scheduler/zone-commit.ts` (`zoneFactor`, `applyProportionalFieldEffect`).
- `src/farmbench/engine/livestock-cohorts.ts` (`ensureIndividuals`, `advanceAnimalsSeir`, `pedigreeInbreedingPct`, `expressEpd`, caps), `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`, `src/farmbench/engine/state/invariants-livestock.ts`.
- `src/farmbench/persistence/grid-snapshots.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/observability.ts` (`get_zone_detail`, `get_grid_status`).

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Never mix rulesets in one comparison or leaderboard. Do not edit canonical order or golden fixtures to make a divergence disappear; report it.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/realism-v1-deep-detail-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per subsystem, citing the relevant `lat.md` docs and source files, recording what was and was not reachable, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
