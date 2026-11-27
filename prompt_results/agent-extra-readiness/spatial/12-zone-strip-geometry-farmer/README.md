# Zone-strip-geometry farmer — readiness audit index

Scope: one narrow systems lens — **does uneven zone acreage map to proportional cell strips with correct headland exclusion and zero-row neutrality?** Verdict: **PARTIAL**. Proportional largest-remainder mapping and headland tail were runtime-proven, but a zero-row zone makes `zoneMean`/`cachedZoneMean` throw — so it is neutral in `qDayRollup` yet can break `get_grid_status`, which calls `cachedZoneMean` for every zone. Strip row ranges are not exposed to the agent.

## Probe setup (all probes actually run)

`PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Geometry | `zoneStripsForField` on a 200×809 (161,800-cell) realism grid | 70/30 acres → `Z1 rows 0..566 (566 rows)`, `Z2 rows 566..809 (243 rows)`; 0.01/99.99 → `Z0 []`, `Z9 809 rows`; 40/100 → `Z1 323 rows`, tail 486 rows unassigned |
| Empty-zone readers | `zoneMean(field,'moistureMm',[])` and `cachedZoneMean(...,[])` | both threw `RangeError: zone covers no grid cells` |
| Neutral rollup | `qDayRollup({EMPTY:[], Z1:[1,0.5]}, {EMPTY:20,Z1:80})` | `byZone {EMPTY:1, Z1:0.75}`, `field 0.8` (empty zone neutral) |
| Tests | `bun test tests/unit/engine/crop-zones.test.ts`, `grid-tick-wiring.test.ts` | 12/12 (53 expects), 17/17 (8,246 expects) |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about zone acres/rows.
2. [Proportional mapping](02-proportional-mapping.md) — 70/30 row shares via largest remainder.
3. [Last-zone remainder](03-last-zone-remainder.md) — tail headland vs "last zone takes remainder".
4. [Headland exclusion](04-headland-exclusion.md) — unassigned rows never double-counted.
5. [Zero-row neutrality](05-zero-row-neutrality.md) — `[]` strips, neutral rollup, thrown mean.
6. [Cell addressing](06-cell-addressing.md) — `row*cols+col`, chunk indexing, hashing.
7. [Live caller](07-live-caller.md) — Night close zone cell lists and tool strip builder.
8. [Evidence and settlement](08-evidence-and-settlement.md) — probe vs test evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — a zero-row zone is not neutral for readers: `zoneMean([])` and `cachedZoneMean(...,[])` throw `zone covers no grid cells` (`layers.ts:205-207`, `rollup-cache.ts:153`), so `get_grid_status` can throw for a squeezed zone (`tools/registry/grid.ts:52-67`). `qDayRollup` is neutral (`spatial-nutrients-spray-health.ts:1208-1210`).
2. **Medium** — `get_grid_status` exposes no strip row ranges, covered-cell counts, or headland exclusions despite computing strips (`tools/registry/grid.ts:56-74`).
3. **Low** — the prompt's "final zone takes leftover rows" framing conflicts with the implementation/doc: largest-remainder distributed 566/243 and leaves tail rows as headland; no zone absorbs another's rows (`grid-tick.ts:308-315`, `lat.md/spatial-realism.md#Field zones:13`).

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-realism.md#Field zones:7-13`, `lat.md/spatial-internals.md#Cell addressing and hashing:15-21`, `lat.md/engine-support.md#Zones and spatial readers:67-73`, `lat.md/spatial-internals.md#Cell nutrient and spray health:61`.
