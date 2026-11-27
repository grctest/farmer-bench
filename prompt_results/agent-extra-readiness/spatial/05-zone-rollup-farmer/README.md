# Zone-rollup farmer — readiness audit index

Scope: one narrow systems lens — **cell quality rolls into zone means, field quality and NAV**. Fixed-seed (`--seed 1`) persona via public tools, no live model provider. Tillage physics, herd valuation and marketing are out of scope except where the cell-to-zone rollup changes them.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). Pre-existing files in this folder were read as stale hypotheses; their "zoneCropValues test-only" claim was re-checked and is no longer true.

## Probes actually run

| Probe | Observed |
|---|---|
| `pure.ts` | `qDayRollup({small:[0.3,1] @10 ac, large:[1,1,1,1] @90 ac})` → `{small:0.65, large:1, field:0.965}`; worked-only variant → `{small:0.30, field:0.93}`; `rollupZoneScalars([small 10 ac pest100 sprayDamage100, large 90 ac pest0 sprayDamage0])` → `pestLevel: 10`, `sprayDamage: 10` (acres-weighted) |
| `state2.ts` | realism 1 m cropped Night tick closed 52 chunks, wrote `gridQuality.fields['F-001']` with `qDayByZone {Z-01: 1}`, `gridQualityFactorFor = 1` |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |
| `nav.ts` | synthetic zone stand with grid quality 1 vs 0.5 produced `growingCrops: null` in both cases; no NAV delta was observed. Recorded as a probe limitation, not a product finding. |

## Stage documents

1. [Orientation](01-orientation.md) — per-zone soil/crop, acreage, field quality and NAV breakdown in tool reads.
2. [Cell quality](02-cell-quality.md) — `qDayForCell` bounded geometric blend.
3. [Zone means](03-zone-means.md) — `qDayRollup` weighting and partial-coverage dilution.
4. [Uneven zones](04-uneven-zones.md) — `rollupZoneScalars` acreage weighting.
5. [Zone value](05-zone-value.md) — `zoneCropValues` consumed by scoring.
6. [Field quality and NAV](06-field-quality-and-nav.md) — quality factor into crop completion and NAV.
7. [Live callers](07-live-callers.md) — all named helpers traced to tick/scoring or tests.
8. [Evidence and settlement](08-evidence-and-settlement.md) — seeded-year evidence and limits.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — `qDayRollup` computes each zone mean as an arithmetic mean over **all** cells, including unworked headland: probe `[0.3,1] → 0.65` vs worked-only `0.30`. Acreage weighting of zone *means* is correct; within-zone dilution is not.
2. **F2 (Medium)** — `gridQuality.qDayByZone` / `nutrientQByZone` are written by the live tick but exposed by no tool or `buildObservation`, so an agent cannot see the zone quality that prices NAV.
3. **F3 (Low)** — `cachedFieldRollup` (rollup-cache) has no production caller; `cachedZoneMean` is live only in `get_grid_status`, so memoization does not cover the scoring rollup path.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/engine-support.md#Zones and spatial readers`, `#Zone commits and spatial health`, `lat.md/spatial-realism.md#Field zones`, `#Parallel determinism and caching`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-catalog.md#Observation and memory`.
