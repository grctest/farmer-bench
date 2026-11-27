# Findings and fixes — coverage run-cap / cell-cap fallback

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and captured under `/tmp/opencode/probe-12-scripts/*.out`.

---

## F1 — Critical: the fallback note has no live caller, so the documented "logged fallback" never reaches the agent

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#noteMaskFallback:636-642` emits only through `onNote?.(...)`, and `WORK_ORDER_MASK_FALLBACK_NOTE:627-629` is described at `:627` as "asserted by tests via the advanceWorkOrder note callback".

**Live-caller chain:** `advanceWorkOrder(order, hours, tick, onNote?)` (`:793-798`) is called in `src/` at exactly two sites — `src/farmbench/engine/scheduler/index.ts#runScheduler:438`: `advanceWorkOrder(order, productiveHours, completedClock.ticks)` (three args, no sink) and `src/farmbench/tools/registry/scheduler.ts:604`: `advanceWorkOrder(activateWorkOrder(...), hoursNeeded, state.clock.ticks)` (three args, no sink). Every other caller is a test (`tests/unit/engine/work-orders-zones.test.ts:663-670` passes the sink). No `scripts/` caller exists.

**`--seed 1` probe:** `probe-mask.out#productionNoNote` — over-cap order, production signature (no `onNote`): `notesCollectedByCall: 0`, `doneRuns` still permille bands. `probe-dispatcher.out#afterPhases` — `start_work_order` (zoneId, zoneAcres:40, cellM:1) → activate OK → 4 phases: `progressPct 86.4`, `doneRuns [{r0:0,r1:1,c0:0,c1:86}]`, `observationMentionsNote: false`, `observationMentionsMask: false`.

**Impact:** `lat.md/scheduler.md#Coverage encoding and zone commits:21` promises "a logged fallback", but on every production path the note is a no-op. The agent cannot observe that a fallback occurred, which cap fired, or at which resolution.

**Fix:** thread a note sink through both live callers. In `scheduler/index.ts#runScheduler` collect per-order notes and post them as bounded notices/effects (the scheduler already pushes `effects` at `:462-464`); in `tools/registry/scheduler.ts#verifyField` forward a sink into the tool result `data`. Additionally store `coverage.fallback` on the order so the note survives in state. Add a dispatcher probe regression asserting the note appears in an agent-visible surface.

---

## F2 — Critical: `WORK_ORDER_MASK_RUN_CAP` is unreachable; the cell cap always triggers first

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP:624` (`=512`), branch at `:878-884` (`encoded.length > 512 → note "runs over cap"`). `coverageGridForOrder:652-665` synthesizes a **square** grid from acreage (`:658-661`: `sideM = sqrt(acres*ACRES_TO_SQM)`, `createGridRef(fieldId, sideM, sideM, cellM)`) and returns `null` at `grid.cells > WORK_ORDER_MASK_CELL_CAP` (100k, `:622,662`). For a square, `cells ≈ cols²`, so any accepted grid has `cols ≤ ~316`; `encodeMaskRuns:732-763` emits ≤ one run per worked column, hence ≤ ~316 runs.

**Live-caller chain:** `advanceWorkOrder:866` → `coverageGridForOrder:652-665` (over-cap → null) → else branch `:885-894` (cell-cap note). The run-cap branch `:879` is only entered when `grid !== null`. Callers as in F1.

**`--seed 1` probe:** `probe-mask.out#maxEncodedRuns` — `runs: 1`, `runCapReachable: false` across all 39 accepted `(cellM,acres)` combos. `probe-runcap.out#realistic6Zones`: `maxRuns6Zones: 6` (tool surface caps zones at `FIELD_ZONES_MAX = 6`, `lat.md/spatial-realism.md#Field zones`). `probe-runcap.out#manyZones`: even 256/300/400 engine-level zones on a 285-column grid yield 256/269/242 runs, never 512. `probe-runcap.out#noteReasons.runCapReasonSeen: false`, `cellCapReasonSeen: true`. No test exercises the run-cap branch (`tests/unit/engine/work-orders-zones.test.ts:635-684` covers only the cell cap).

**Impact:** the audit's central premise — a run-cap-driven permille fallback — does not exist as live behavior. `lat.md/scheduler.md:21` ("run-length encoded up to `WORK_ORDER_MASK_RUN_CAP`, beyond which … fallback") is false. The two caps are not conflated by the agent because one of them never fires at all.

**Fix:** either lower `WORK_ORDER_MASK_RUN_CAP` to a reachable value (e.g. 32–64) with a seed-1 probe/test that actually crosses it, or delete the branch and correct `lat.md/scheduler.md:21` to say the fallback is cell-cap-only. If real field geometry is supplied (F6), re-derive both caps so precedence is explicit and testable.

---

## F3 — High: the only semantic coverage cross-check is discarded; invariants are structural-only and not re-checked at commit

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder:874-877`: `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;` — computed then thrown away, despite the comment at `:861-864` claiming the mask is "cross-checked via `workedFraction` within one-cell epsilon". `assertCoverageInvariants:997-1052` checks only structural properties (bounds, sorted/non-overlapping runs, zone pct range); it is called at `:826` and `:910`, **not** after `commitZone` (`src/farmbench/engine/scheduler/index.ts:447-459` calls `applyZoneCompletion` then `commitZone` at `:459` with no invariant check), and not from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (the per-tick hub).

**Live-caller chain:** `scheduler/index.ts#runScheduler:438` → `advanceWorkOrder:910` → `assertCoverageInvariants`; `scheduler/index.ts:459` → `commitZone` (no invariant). `assertStateInvariants` (per-tick) never enters coverage.

**`--seed 1` probe:** `probe-mask.out#cellCapNote.invariantOk:true` (structural pass on fallback order); `probe-dispatcher.out#afterPhases.doneRuns` holds a sorted band. A mask inconsistent with `doneAcres` but still sorted would pass every live check — the discarded `impliedAcres` is the only value that could catch it.

**Impact:** `lat.md/scheduler.md:23` ("`assertCoverageInvariants` checks that runs are sorted and non-overlapping") is technically true but the broader "coverage invariants hold" guarantee is not verified semantically, and nothing re-validates after a zone commit or on tick/snapshot reads as `lat.md/simulation.md#Farm state and invariants` promises.

**Fix:** assert `Math.abs(impliedAcres - doneAcres) <= grid.cols * (order.acres / grid.cells) + 1e-9` in place of `void impliedAcres;`; call `assertCoverageInvariants(committed)` after `scheduler/index.ts:459`; register a per-order coverage check in `assertStateInvariants`; add a probe that perturbs `doneRuns` while keeping them sorted and asserts rejection.

---

## F4 — High: "permille" bands are actually percent bands, and the note cannot identify the triggering cap

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE:628-629` says "permille bands", but `#permilleBandsForProgress:765-778` sets `c1 = Math.round(zoneProgress[id])` on a 0..100 percent scale with `COVERAGE_GRID_COLS = 100` (`:915`). The note carries no cap cause; cause appears only in the appended `reason` suffix (`:880` "runs over cap" — unreachable, F2; `:891` "cells over cap" — resolution-dependent cell count).

**Live-caller chain:** as F1 — `advanceWorkOrder:879-894` → `noteMaskFallback:636-642` → `onNote`, unwired in `scheduler/index.ts:438` and `tools/registry/scheduler.ts:604`.

**`--seed 1` probe:** `probe-dispatcher.out#afterPhases.doneRuns = [{r0:0,r1:1,c0:0,c1:86}]` for `progressPct 86.4` — a percent column, not permille. `probe-runcap.out#noteReasons.sample`: `"… (161874 cells over cap)"` — cell count changes with `cellM`, so the fallback looks resolution-driven even though the constant prefix is fixed.

**Impact:** `lat.md/scheduler.md:21` and the note both promise a permille guarantee that is not implemented; an agent cannot determine from any text whether the fallback was run-cap- or cell-cap-driven (the exact conflation this audit targets).

**Fix:** rename to "percent bands" (or implement true permille: `COVERAGE_GRID_COLS = 1000`, `c1 = round(pct*10)`) and add a structured `coverage.fallback = {cause: 'cell-cap'|'run-cap', cellM, cells, runs}`; make the note message carry the cause, not just a resolution-dependent count. Update the test assertion at `tests/unit/engine/work-orders-zones.test.ts:31,672` and `lat.md/scheduler.md:21`.

---

## F5 — Medium: `workOrderCoverageView` is a published helper with no live caller; agent tools omit `doneRuns`

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView:978-994` returns `zoneId`, `zones`, `zoneProgress`, `doneAcres`, `doneRuns`, `committedZones`; its only references are tests (`tests/unit/engine/work-orders-zones.test.ts:85,346`) and a type contract (`:716`). The live tool `src/farmbench/tools/registry/observability.ts#getGridStatus:458-545` maps active orders to `{id, operation, status, progressPct}` only (`:525-530`), with no coverage runs or fallback fields. Public barrels (`src/farmbench/public/engine-operations.ts:189`, `engine.ts:275`) re-export `advanceWorkOrder` but not the coverage helpers/constants.

**Live-caller chain:** none from `src/`/`scripts/` into `workOrderCoverageView`; agent reads flow `registry.ts#TOOL_REGISTRY` → `observabilityToolEntries` → `getGridStatus` → no coverage fields.

**`--seed 1` probe:** `probe-dispatcher.out` created a real over-cap order with `doneRuns`, but `observationMentionsMask:false`; no tool in the registry returns `doneRuns` or the note (stage 1/6).

**Impact:** even if F1/F2 were fixed, the agent has no read path to see encoded runs or the fallback cause — the contract stays unobservable.

**Fix:** wire `workOrderCoverageView` into `getGridStatus` (add `doneRuns`, `doneAcres`, `committedZones`, `fallbackNote` per active order) or add a `get_work_order_coverage` tool; export the coverage helpers through the ops barrel.

---

## F6 — Medium: coverage masks are rasterized on a synthetic square, not real field cell addressing

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:652-665` builds the grid from `order.acres` alone (`sideM = sqrt(acres * ACRES_TO_SQM)`, `createGridRef(fieldId, sideM, sideM, cellM)`) with the source comment "W2-B may later pass real field geometry". It never uses the field's `widthM`/`lengthM` nor the canonical cell-addressing helpers `src/farmbench/engine/spatial/grid.ts#cellRngIndex`/`#hashCells` described by `lat.md/spatial-internals.md#Cell addressing and hashing`. `CreateWorkOrderInput:301-322` carries no geometry field.

**Live-caller chain:** `scheduler/index.ts:438` → `advanceWorkOrder:866` → `coverageGridForOrder:661` → synthetic `createGridRef`; the tool path `registry-work-orders.ts:282-287` has real `field.widthM`/`field.lengthM` in scope but drops them.

**`--seed 1` probe:** `probe-mask.out#sweep` shows `widthM==heightM` implied for every config (e.g. `cellM:10, 320 acres → cols 114, rows 114`), confirming square synthesis; `probe-dispatcher.out` field `F-001 40 acres` produced a 1-zone square grid regardless of real field shape.

**Impact:** work-order "coverage truth" does not describe the actual field raster that `lat.md/spatial-realism.md#Grid truth` and `lat.md/spatial-internals.md#Cell addressing and hashing` define, so coverage invariants hold over a fabricated geometry. This is also the root reason the run cap is unreachable (F2).

**Fix:** add `widthM`/`lengthM` to `CreateWorkOrderInput` (from the field at `registry-work-orders.ts:282-287`) and pass them to `createGridRef`; rewrite `coverageGridForOrder` to use them, then re-derive both caps.

---

## F7 — Low: the cell-cap helper silently returns `null`

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:662-664` returns `null` for over-cap cells and `grid.cols > MAX_COVERAGE_COLS` with no reason, before `advanceWorkOrder:885-894` recomputes cell counts and conditionally notes.

**`--seed 1` probe:** `probe-mask.out#cellCapNote.grid: null` for 40 acres at `cellM:1`, while `probe-dispatcher.out#start` returned OK with no warning on the same configuration.

**Impact:** a caller that uses `coverageGridForOrder` directly (tests, future systems) cannot distinguish "over cap" from "bad cellM" or "bad acres" — the suspected silent-null seam is real at the helper boundary even though the caller later emits a note (when wired).

**Fix:** return `{grid: null, reason: 'cell-cap'|'cols-cap'|'bad-cellM'|'bad-acres'}` or throw a typed error; have `advanceWorkOrder` surface that reason in `coverage.fallback` instead of recomputing it.

---

## F8 — Low: zoned coverage orders are reachable on `standard` despite the "REALISM-only" contract

**File/symbol:** `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest:165-200` accepts `zoneId` with explicit `zoneAcres` even when the zone is absent from `field.zones`/`field.managementZones`; `src/farmbench/tools/registry-work-orders.ts:261-351` passes `zones`/`cellM` into `createWorkOrder` regardless of ruleset. `src/farmbench/engine/scheduler/work-orders.ts:248-259` labels these keys "REALISM … absent in `standard`"; `lat.md/state-seams.md#Realism contracts:25-29` says realism shapes appear only in realism runs; `lat.md/architecture.md#Rulesets and comparability` says standard runs are legacy-identical.

**`--seed 1` probe:** `probe-dispatcher.out` used the **default** run (field `F-001` has no zones) and `start_work_order` with `zoneId:'Z-1', zoneAcres:40, cellM:1` returned OK with `zones`, `coverage` and `zoneProgress` on state.

**Impact:** the coverage path is reachable (good for this audit) but contradicts the documented standard-run contract; a standard-run hash can now include coverage keys, which the comparability guarantee `README.md:14` ("standard runs … legacy-identical") does not anticipate.

**Fix:** gate `zoneId`/`zones`/`cellM` tool arguments on the realism ruleset (return a validation rejection on `standard`), or update `lat.md/state-seams.md`, `lat.md/architecture.md` and `README.md` to document that coverage keys may appear on standard runs.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `onNote` never passed by either live caller; the "logged fallback" is test-only and invisible to the agent |
| F2 | Critical | `WORK_ORDER_MASK_RUN_CAP` (512) unreachable — square grid + 100k cell cap caps runs at ~316 (6 with tool zone limit) |
| F3 | High | `workedFraction` cross-check discarded (`void impliedAcres`); no post-commit or per-tick coverage invariant check |
| F4 | High | Note says "permille" but bands are 0–100 percent; no structured cap cause, so fallback looks resolution-driven |
| F5 | Medium | `workOrderCoverageView` has no live caller; `get_grid_status` omits `doneRuns`/fallback |
| F6 | Medium | Coverage grid synthesized from acreage as a square, not real field geometry / cell addressing |
| F7 | Low | `coverageGridForOrder` silently returns `null` at the cap with no reason |
| F8 | Low | Zoned coverage orders reachable on `standard`, contradicting the REALISM-only contract |
