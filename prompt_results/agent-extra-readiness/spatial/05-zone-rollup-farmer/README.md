# Zone-rollup farmer — readiness audit index

Scope: one narrow systems lens — **does cell quality roll into zone means, field quality and NAV end-to-end through the public tool surface in a fixed-seed 365-day realism season?** The audit runs `--seed 1` dispatcher sessions with two deliberately uneven zones (4 ac + 36 ac in F-001), traces every named helper to a live caller or proves it has none, drives a full 1460-tick season, and contrasts a planted-zone state with the same state after supplying valuation terms. It does **not** audit tillage physics, herd valuation, marketing, profitability floors, or the farmer's home life / succession (out of scope per §5).

## Probe setup

All observed results below came from actual runs. The default `bun` in PATH is broken, so every command prefixes `export PATH="/workspace/.tools:$PATH"`. Every probe used the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-05`. No live model provider was invoked. Probe scripts live in [probes/](probes/) and import the live `src/` through a stable mirror (see note below). After the concurrent refactor completed, the orientation and full-season probes were re-run against live `src/` and produced identical results (`NIGHT STATS count 365 nonzeroClosed 0`, `FIELD QDAY sample distinct 1`, `zoneCropValues null`, `NAV final 10680767`).

**Transient external edit / mirror note.** A concurrent process mid-refactored `src/farmbench/engine/observe.ts` during the audit and left an import-time duplicate of `NAMED_DEADLINE_HORIZON_DAYS` (declared at line 51 and re-imported at line 897), so Bun refused to parse the live tree. Per instruction, no `src/` file was edited by this audit. The tree was mirrored to `/tmp/opencode/probe-spatial-05/mirror/` and the mirror's `observe.ts` was restored to its committed `HEAD` form (single declaration). The audit's rollup/scoring/dispatcher files were verified byte-identical between mirror and live at probe time: `scoring.ts` `0b0f4f83df85`, `grid-tick.ts` `330573dea302`, `field-zones.ts` `bcc7c9f07f97`, `realism/zone-nav.ts` `c543b5f511e6`, `spatial-nutrients-spray-health.ts` `ac76cb25bf0d`, `runner/dispatcher.ts` `962b7b18dbb7`, `spatial/parallel/rollup-cache.ts` `24c8e82a90e2`, `tools/input-schema-fallbacks.ts` `7c7e2b3df6fe`.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `stateHash: e4f7b0d0…` |
| Cell/zone pure functions + orientation | `bun …/probes/s05-orientation-pure.ts` | `qDayForCell` all-1 → `1`, water 0 → `0`, water 0.5 → `0.8909`, negative → clamped `0`; `qDayRollup` uneven `{Z-SMALL:1,Z-LARGE:0}` → `field 0.1` vs plain cell mean `0.5`; `rollupZoneScalars` → `weedSeedbank 0.1`, `progress.plant 10` vs arithmetic `0.5`/`50`; opening zones `F-001:Z-01@40` |
| Tool exposure | same probe, `createRun → createSession → invokeTool` | `get_management_zones`, `get_zone_detail`, `get_nav_breakdown`, `get_grid_status` all `ok/OK`; `get_nav_breakdown.zones = []`; no tool/observation key contains `qDay` |
| Uneven-zone season | `bun …/probes/s05-season.ts` (1460 `end_phase` ticks) | both zoned plant orders complete (Z-SMALL 4 ac, Z-LARGE 36 ac); zone stands reach `mature`; **`qDayByZone: {}`, `fieldQDay: 1`, `dirtyClosed: 0` on all 365 nights**; `zoneCropValues → null`; `get_nav_breakdown.growingCrops = 0`; NAV 21,134,000 → 10,680,767 |
| Valuation contrast | `bun …/probes/s05-nav-fix-contrast.ts` | injecting `valuation` into the two mature zone stands: `zoneCropValues → {growing:3693175}`, NAV 10,680,767 → 14,373,942 (+3,693,175, exactly the growing value) |
| Forced rollup + tool readback | same contrast probe + `bun …/probes/s05-tools.ts` | with a field-level stand present a Night close runs `qDayRollup` (`dirtyClosed: 2`, `qDayByZone` populated) but only in `lastGridTickStats`; `get_field_status`, `get_nav_breakdown`, `get_grid_status`, `get_management_zones` outputs contain no `qDay`, `fieldQDay` or `scalars` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about zones, acreage, field quality and NAV before it acts.
2. [Cell quality](02-cell-quality.md) — `qDayForCell` boundedness and the missing live caller.
3. [Zone means](03-zone-means.md) — `qDayRollup`: arithmetic cell means vs worked area, acres-weighted field mean.
4. [Uneven zones](04-uneven-zones.md) — `rollupZoneScalars` weighting and its unreachable reader.
5. [Zone value](05-zone-value.md) — `zoneCropValues` live chain into scoring and the valuation gate.
6. [Field quality and NAV](06-field-quality-and-nav.md) — does changing one zone's quality move weighted field quality and NAV?
7. [Live callers](07-live-callers.md) — caller census for the five named helpers plus observation/schema wiring.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence, or a cosmetic mechanic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — planted zone stands never carry `valuation`, so `zoneCropValues` returns `null` on every production path and zoned growing crops contribute **0** to NAV; injecting valuation moves NAV by +3,693,175c (F1).
2. **Critical** — the grid Night close treats a zoned field as fallow (`isCroppedField` checks only `field.cropStand`), so `qDayRollup` runs on **0 of 365** nights in a fully planted zoned season (F2).
3. **High** — even when forced to run, `qDayRollup` output lands only in module-local diagnostic stats with no state, scoring or tool consumer, so cell quality cannot change a decision (F3).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/spatial-realism.md#Field zones`, `lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/state-model.md#NAV views`, `README.md#Rulesets`.
