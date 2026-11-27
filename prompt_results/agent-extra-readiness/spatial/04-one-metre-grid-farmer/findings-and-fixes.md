# Findings and fixes — one-metre-grid farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run.

---

## F1 — High: 1 m realism full season not completed in audit budget

**Source/runtime:** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1` was terminated by SIGTERM after 300 s with no run-completed output. `pure.ts` geometry: 161,800 cells × 18 layers, 52 chunks, `GRID_TICKS_PER_YEAR = 1460` (`grid-tick.ts:112`).

**Impact:** the persona cannot complete the 365-day season at 1 m, so end-to-end grid-truth evidence is unavailable at the audited fidelity.

**Fix:** profile `updateDirtyChunks`/`closeNightChunks` at 1 m; use `--cellM 5` for full-season probes and add a 1 m one-day benchmark in `scripts/bench/tick-bench.ts`. Publish the cost envelope in `lat.md/spatial-realism.md#Grid truth`.

---

## F2 — Medium: degradation not visible in grid status

**Source:** `grid-tick.ts:836-849` emits `GRID_LOD_DOWNGRADE` and stores `lodWarning`/`lodWarned`; `GridFieldStats.lodDegraded` at `:881`; `tools/registry/grid.ts#liveGridSummary:69-74` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`. `lastGridTickStats()` (`grid-tick.ts:236-238`) has no tool consumer.

**Fix:** add `lodDegraded`, `lodWarning`, `qDay`, `qDayByZone` and `lastNightClosed` to `liveGridSummary` and `buildObservation`; keep the notice as a redundant signal.

---

## F3 — Medium: cap fallback notice lacks structured data and enabling tool

**Source:** `scheduler/index.ts:959-965` emits `WORK_ORDER_MASK_FALLBACK` with only `code`/`message`; `work-orders.ts#noteMaskFallback:768-781` builds the prose. `effects.ts#applyEffects:165-182` attaches `enablingTool` only when supplied.

**Fix:** include `cellM`, `cells`, `cap: WORK_ORDER_MASK_CELL_CAP`, `overage` and an `enablingTool` in the effect; assert them in a seeded >100k-cell test.

---

## F4 — Low: earlier audit's "null coverage without notice" claim is stale

**Source:** current `work-orders.ts:1036-1039` calls `noteMaskFallback`, routed to live effects at `scheduler/index.ts:959-965`. `ensureFieldGrid:390-403` now uses `gridGeometryFor(...).cells`, removing the old reallocation mismatch.

**Fix:** none to source; keep the new notice test as a regression guard.

---

## F5 — Low: allocation and addressing are live, not no-ops

**Source:** `layers.ts#allocFieldGrid:97-129` allocates 18 Float32 rasters (probe: 18 layers × 400 cells on 20×20 m); `grid.ts#cellRngIndex:157-166` gives stable salted addresses (probe: 15104/15114 for cell 123, salts 0/10); live callers `grid-tick.ts:409`, `io.ts:86`, `layers.ts:147`, `weather-field.ts:124`.

**Fix:** none; document as verified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | 1 m realism season did not finish in 300 s |
| F2 | Medium | LOD/qDay degradation absent from grid status view |
| F3 | Medium | Cap fallback notice lacks structured fields/enabling tool |
| F4 | Low | Prior "silent null coverage" and reallocation findings are stale |
| F5 | Low | Allocation/addressing verified live |

**Blockers to the lens:** geometry, allocation, 1460-tick cadence and cap fallback are real; the blockers are 1 m runtime (F1) and observability of degradation (F2/F3).
