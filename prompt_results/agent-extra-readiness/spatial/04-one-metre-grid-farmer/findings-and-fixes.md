# Findings and fixes — one-metre-grid farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: at 1 m the true coverage mask is unreachable and its fallback is silently dropped

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP:622` (100,000), `#coverageGridForOrder:652-665` (returns `null` when `grid.cells > cap`), `#noteMaskFallback:631-642`, `#advanceWorkOrder:860-894`. The fallback is documented as "logged" in `lat.md/scheduler.md#Coverage encoding and zone commits:21-23`.

**Live-caller chain:** `src/farmbench/engine/scheduler/index.ts#runScheduler:438` calls `advanceWorkOrder(order, productiveHours, completedClock.ticks)` with **no** `onNote`; `src/farmbench/tools/registry/scheduler.ts:604-611` (the behind-the-machine verify path) also calls it with no `onNote`. `noteMaskFallback` uses `onNote?.(...)`, so on every production path the note is a no-op. Only tests supply the callback.

**`--seed 1` probe:** `sp04-cap.ts` built a 40-acre zoned order at `cellM:1`: `cellsAt1m:161,874`, `exceedsCap:true`, `coverageGridForOrder:null`, `doneRuns:[{r0:0,r1:1,c0:0,c1:100}]` (permille bands), `progressPct:100`, `isOrderCoverageComplete:true`. With a sink, `notes:["[work-orders] mask cap exceeded; falling back to permille bands: WO-PROBE (161874 cells over cap)"]`; without one the state was byte-identical (`identicalState:true`). After a live dispatcher tick: `maskFallbackNoticeCount:0`, `observationMentionsFallback:false`.

**Impact:** the exact seam the guardrail was meant to prevent — "silently claiming full cover" — is the agent's observable reality. Any 1 m field above ~24.7 acres can never use the true mask, and no tool, notice, alert, or log reveals the fallback. The published helper `rasterizeOrderCoverage` (`:695-729`) has no live caller on a 1 m run.

**Fix:** (1) pass an `onNote` sink from both live callers that appends a typed `WORK_ORDER_COVERAGE_FALLBACK` notice to `FarmState.notices`; (2) scale/raise the cap for realism runs using the stored `gridRef` plus a memory budget so 40 acres at 1 m can use cell masks, or expose `coverageMode:'permille-fallback'` on the order; (3) add a `--seed 1` regression test asserting that a >cap 1 m order produces an agent-visible notice and does not report unqualified full cover.

---

## F2 — High: 1 m rasters are a parallel truth with no settlement consumer, so the mechanic is cosmetic

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts:15-21` states "Scalar `FieldState` (soil, stands, yields) is NEVER written — the grid is a parallel truth until consumers (§C/§E/§H) wire it in." `applyGridTickToState` (`:673-828`) mutates only run-scoped `entry.field.layers`; `closeNightChunks` (`:541-664`) computes `qDayByZone`.

**Live-caller chain:** tick wiring is live (`src/farmbench/engine/agronomy.ts:1448` → `applyGridTickToState` → `ensureFieldGrid` → `allocFieldGrid`), but a source-wide search for live raster readers finds only `src/farmbench/tools/registry/observability.ts#liveGridSummary:419-455` and `src/farmbench/engine/spatial/parallel/rollup-cache.ts:126` (`zoneMean`, reached from the same observability path). No agronomy, yield, `scoreFarmRun`, or NAV function reads a grid raster or `q_day` rollup.

**`--seed 1` probe:** `sp04-ticks.ts` showed real raster mutation (moisture `139.35 → 138.70 mm`, 52 chunks, liveGrid appeared) while `sp04-schema.ts` showed the observation field view has no grid data; `sp04-lod.ts` showed the only agent-visible raster summary comes from `get_grid_status`. No score/NAV delta is attributable to the grid.

**Impact:** an agent can enable a 1 m grid, watch it tick, and still have zero effect on decisions or settlement. The persona's "grid truth at 1 m is the whole edge" premise is unsupported by the shipped code.

**Fix:** feed `closeNightChunks().qDayByZone` into the realism per-zone quality/yield path in `src/farmbench/engine/agronomy.ts` so it reaches `scoreFarmRun`; if the product decision is to keep rasters non-scoring, publish `grid.mode:'parallel-non-scoring'` in `buildObservation` and state it plainly in `lat.md/spatial-realism.md#Grid truth`.

---

## F3 — High: a full 1 m 40-acre season cannot be driven end-to-end in a usable probe window

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:673-828` / `#updateDirtyChunks:385-533` — each M/A/E tick walks every dirty chunk, and `entry.dirty.markAll()` is called on work, precipitation, or hail (`:770-778`), so all 52 chunks of a 1 m field are visited frequently. `src/farmbench/engine/spatial/grid.ts#cellsOfChunk:176-188` yields 4096 cells per full chunk.

**Live-caller chain:** `advance_one_day` (`dispatcher.ts:1213-1235`) → `advanceSessionPhase` (`phase-advance.ts:98-105`) → `endPhase` → `runTick` → agronomy → `applyGridTickToState` for each of 1460 ticks.

**`--seed 1` probe:** `sp04-ticks.ts` (8 `end_phase` calls) took `8,431 ms` (~1.05 s/tick, implying ~25 min for 1460). `sp04-season.ts` (365 `advance_one_day` calls) produced no output within the 600,000 ms cap. The standard no-op `bun run farmbench run --seed 1` completed `steps:1460` in ~3.2 s.

**Impact:** Stage 8's fixed-seed 365-day evidence cannot be produced for the persona in a normal audit/evaluation window; the only completed 1460-tick run has no grid.

**Fix:** process only truly changed chunks (avoid `dirty.markAll()` on every wet/work tick), add a per-tick chunk budget with a visible `tickBudget` field, and add a `--seed 1` 1 m performance budget test so a realism year completes within the harness timeout.

---

## F4 — Medium: observation and grid tools do not expose allocation, coverage mode, or degradation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` — field view content verified by `sp04-schema.ts`/`sp04-obsmatch.ts` (26 scalar keys, no `gridRef`, `cellM`, `allocated`, `coverageMode`, or `checksum`). `src/farmbench/tools/registry/observability.ts#getGridStatus:458-546` returns geometry and `liveGrid` but no allocation reason or coverage fidelity flag.

**`--seed 1` probe:** `get_grid_status` at session creation returned `liveGrid:null`; after a tick it returned `cellM:1, checksum, moistureMm, zoneMoistureMm`. `get_observation` alerts contained no grid/mask entries; the cap probe showed no fallback alert (F1).

**Impact:** an agent must know to call a specialist tool, and even then cannot distinguish "not allocated yet", "no session world", and "allocated but degraded" or tell whether its coverage used real cells.

**Fix:** add an `Observation.grid` view (`cellM`, `rows`, `cols`, `cells`, `allocated`, `checksum`, `coverageMode`, `degradations[]`) and an explicit `allocation.reason` in `get_grid_status`.

---

## F5 — Medium: coverage masks use a synthetic square, not the field's 1 m geometry

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:644-665` — `sideM = Math.sqrt(order.acres * ACRES_TO_SQM)` then `createGridRef(fieldId, sideM, sideM, cellM)`; the source comment explicitly defers "real field geometry" to a later work package. `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage:695-729` then rasterizes against that synthetic grid.

**Live-caller chain:** `advanceWorkOrder:866-873` → `coverageGridForOrder` → `rasterizeOrderCoverage`; called from `scheduler/index.ts:438` on every advancing zoned order.

**`--seed 1` probe:** the real field is `200 m × 809 m` with 161,800 cells (Stage 2), while the 40-acre synthetic square is ~403×403 cells; `coverageGridForOrder` returned `null` only because that square exceeds the cap. Below the cap, masks would not align with the stored rasters.

**Impact:** even after raising the cap (F1), "true cell-mask coverage" would not be the 1 m raster truth the persona is auditing.

**Fix:** thread `FieldState.widthM/lengthM` (or `gridRef`) into `createWorkOrder` input and build the coverage `GridRef` from the field's real dimensions.

---

## F6 — Medium: two parallel GridRef shapes with no enforced equality

**File/symbol:** `src/farmbench/engine/state/realism-contracts.ts#GridRef:57-67` (`widthCells/heightCells/chunkCells`) vs `src/farmbench/engine/spatial/grid.ts#GridRef:22-42` (`cols/rows/cells/chunks`). `src/farmbench/engine/scenario.ts#buildGridRefForField:267-294` hand-duplicates the formula; `src/farmbench/engine/state/invariants-advanced-systems.ts:316-328` checks only `cellM`, bounds, and `chunkCells===64`.

**`--seed 1` probe:** `sp04-orientation.ts` showed `widthCells:200`, `heightCells:809` and `createGridRef(...,1)` produced `cols:200`, `rows:809`, `cells:161,800` — consistent today (`engineVsStateCellCountMatch:true`), but no test or invariant enforces it.

**Impact:** a future geometry change in one module can silently desync state metadata from raster allocation, which would mislead any agent using `get_grid_status` for orientation.

**Fix:** derive the state ref from `createGridRef` and add invariants asserting `widthCells === ceil(widthM/cellM)` and `heightCells === ceil(lengthM/cellM)`.

---

## F7 — Low: the "per-layer-use" `cellRngIndex` guarantee has a single live caller

**File/symbol:** `src/farmbench/engine/spatial/grid.ts#cellRngIndex:140-149`; documented in `lat.md/spatial-internals.md#Cell addressing and hashing:15-17` as salting a chunk-local offset "per layer-use".

**Live-caller chain:** only `src/farmbench/engine/spatial/layers.ts#seedSoils:137-159` imports it (nitrogen salt base, moisture +1/+2). `allocFieldGrid` allocates 18 layers, but the other 16 have no per-cell RNG draws.

**`--seed 1` probe:** `sp04-orientation.ts` `addressing` confirmed the helper itself is correct (`sameInChunkOffset:true`, `saltSeparation:1`) — the gap is caller coverage, not the implementation.

**Fix:** wire named salts per `QualityChannel`/layer into the per-cell kernels, or narrow the documentation claim to soil seeding.

---

## F8 — Low: `liveGrid` is null for direct callers and before the first tick with no reason

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:419-432` returns `null` unless `context.gridWorld`, `context.seed`, and `context.rollupCache` are all defined; `get_grid_status` (`:518`) emits that bare `null`.

**`--seed 1` probe:** `gridWorldStoreSizeAtCreate:0` and `get_grid_status.liveGrid:null` before any tick; after one `end_phase`, `store:1` and `liveGrid` populated. A direct/legacy caller without a session world would see `null` even after ticks.

**Fix:** return an `allocation` discriminator (`'not-allocated-yet' | 'live' | 'no-session-world'`) alongside `liveGrid`.

---

## F9 — Low: live grid checksum is stale for fallow fields and all M/A/E ticks

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum:360-368` is called only inside the cropped Night branch (`:725-750`); the fallow branch (`:751-767`) and M/A/E branch (`:805-808`) explicitly skip it. Persisted snapshots recompute correctly (`src/farmbench/engine/spatial/io.ts:71-75`).

**`--seed 1` probe:** across 8 `end_phase` ticks, `liveGrid` checksum stayed `72709aeb` while moisture moved `139.35 → 138.70 mm`; `sp04-lod.ts` snapshot checksum `454b0a20` was recomputed at snapshot time.

**Impact:** an agent using the checksum as the observable signal for raster advancement gets a false negative.

**Fix:** refresh `entry.checksum` at every Night close (including fallow) or compute it lazily in `get_grid_status`.

---

## F10 — Low: `--cellM 1` is accepted under `standard` with no grid produced

**File/symbol:** `src/farmbench/engine/run-config.ts#resolveSpatialConfig:100-117` — for `ruleset === 'standard'` it returns `{cellM, zonesEnabled:false, gridEnabled:false}` regardless of the `cellM` override; `parseSpatialCellM:75-82` accepts `1`. `src/farmbench/cli/commands/run.ts:57-66` exposes both flags independently.

**`--seed 1` probe:** `createRun({seed:'1'})` (and the standard arm of `sp04-orientation.ts`) gave no `gridRef`, no zones, `gridTickEnabled:false`; `bun run farmbench run --seed 1` completed 1460 steps with no grid evidence.

**Fix:** reject or warn when a non-default `cellM` is combined with `rulesetId:'standard'`, and surface the effective `zonesEnabled`/`gridEnabled` in the run's observation so the agent knows its 1 m request was ignored.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | 1 m 40-acre field always exceeds the mask cap; fallback note has no live sink and 100% permille cover is reported silently |
| F2 | High | Grid rasters are a parallel truth; no production settlement/NAV consumer reads them |
| F3 | High | 1460-tick 1 m probe exceeded 10 min (8 ticks = 8.4 s), blocking full-season evidence |
| F4 | Medium | Observation and grid tools omit allocation, coverage mode, and degradation state |
| F5 | Medium | Coverage masks use a synthetic square, not the field's real 1 m geometry |
| F6 | Medium | Two `GridRef` shapes with duplicated geometry math and no equality invariant |
| F7 | Low | `cellRngIndex` has one caller; per-layer-use salting is not implemented for 16 layers |
| F8 | Low | `liveGrid:null` carries no reason before allocation or without a session world |
| F9 | Low | Live checksum frozen at alloc for fallow fields and M/A/E ticks |
| F10 | Low | `--cellM 1` under `standard` is silently accepted but produces no grid |
