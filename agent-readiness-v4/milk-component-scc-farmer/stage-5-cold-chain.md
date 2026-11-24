# Stage 5 — Cold chain (v4)

**Intended behavior (lat.md).** The bulk tank has persisted temperature, tick-level warming/recovery, graded dumping, and a tool for the agent to restore cooling (`lat.md/livestock.md#Dairy and processing`).

**Works now (v3 M7 closed).** `dairyTankTick`/`nextTankTempC`/`tankDumpShare` model ambient heat leak, cooler capacity and graded dumps (`src/farmbench/engine/dairy-operations.ts:106-234`), with a persisted per-herd cooler seam (`HerdCoolerState`, `:148-187`). `manage_dairy` exposes `cool_tank` (900 c), `service_cooler` (4,500 c) and `get_dairy_status` (`src/farmbench/tools/registry/animal-care.ts:1281-1374`, costs at `dairy-operations.ts:159-161`). `tankDumpNotice` now emits `WARM_TANK` for a residual warm tank without an active failure event (`:248-267`), and `src/farmbench/engine/observe-alerts.ts:813` names `cool_tank`. Seed-1 probe confirmed `get_dairy_status` returns `tankTempC`, cooler capacity and `dumpShare`, and `cool_tank` reaches its payment guard.

**Broken / missing.** The warm-tank alert is in `observe-alerts.ts` but the default `HerdCareObservation` projection (`src/farmbench/engine/observe.ts:313-323`) still has no tank/cooler fields; an agent that does not call `manage_dairy` or read notices may not see the warning. Collect accepts a caller `tankTempC` override (`registry-livestock.ts:727-730`) which is used for the block decision but does not write herd state — the persisted tank still comes only from the tick.

**Exact fixes.** Add `tankTempC`, `dumpShare` and `cooler.working` to `HerdCareObservation` with `enablingTool: 'manage_dairy'`, and add a probe where a warm tank raises the notice and `cool_tank` clears it before the next collect.
