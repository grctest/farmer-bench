# Findings and fixes — 04-one-metre-grid-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | 1 m realism season did not finish in the audit budget |
| F2 | Medium | LOD/qDay degradation absent from grid status view |
| F3 | Medium | Cap fallback notice lacks structured fields/enabling tool |

---

## F1 — Medium: 1 m realism full season not completed

**Source:** The prior audit's `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1` was SIGTERM-terminated after 300 s (committed artifact). This audit re-probed geometry and addressing but did not re-run a full 1 m year.

**Live caller chain / probe:** Runtime probe this audit: 1 m geometry (20×20 m → 400 cells), `CHUNK_CELLS`=64, `GRID_TICKS_PER_YEAR`=1460; a full-field year was not re-measured.

**Evidence:** runtime-probed, committed-artifact

**Impact:** End-to-end 1 m grid-truth evidence is unavailable at the audited fidelity.

**Fix:** Profile `updateDirtyChunks`/`closeNightChunks` at 1 m; use `--cellM 5` for full-season probes and add a 1 m one-day benchmark in `scripts/bench/tick-bench.ts`. Publish the cost envelope in `lat.md/spatial-realism.md#Grid truth`.

---

## F2 — Medium: Degradation not visible in grid status

**Source:** `grid-tick.ts:836-849` emits `GRID_LOD_DOWNGRADE` and stores `lodWarning`/`lodWarned`; `GridFieldStats.lodDegraded` at `:881`; `tools/registry/grid.ts#liveGridSummary:69-74` returns only cellM/checksum/moisture/zoneMoisture. `lastGridTickStats()` (`:236-238`) has no tool consumer.

**Live caller chain / probe:** `get_grid_status` ← `liveGridSummary`; the notice and stats are written but not projected to any read tool.

**Evidence:** source-verified

**Impact:** A fidelity downgrade cannot be confirmed by the agent through the public surface.

**Fix:** Add `lodDegraded`, `lodWarning`, `qDay`, `qDayByZone`, `lastNightClosed` to `liveGridSummary` and `buildObservation`; keep the notice as a redundant signal.

---

## F3 — Medium: Cap fallback notice lacks structured data and enabling tool

**Source:** `scheduler/index.ts:959-965` emits `WORK_ORDER_MASK_FALLBACK` with only `code`/`message`; `work-orders.ts#noteMaskFallback:776-782` builds the prose; `effects.ts#applyEffects` attaches `enablingTool` only when supplied.

**Live caller chain / probe:** `advanceWorkOrder` → `noteMaskFallback` sink → scheduler effect → agent notice stream (source-verified).

**Evidence:** source-verified

**Impact:** The agent cannot tell cellM, cells, cap or overage, so it cannot lower coverage to fit.

**Fix:** Include `cellM`, `cells`, `cap: WORK_ORDER_MASK_CELL_CAP`, `overage` and an `enablingTool` in the effect; assert them in a seeded >100k-cell test.

---

## Now-fixed / resolved since the previous audit

- **Earlier "null coverage without notice" claim is stale** — `work-orders.ts:1036-1039` calls `noteMaskFallback`, routed to live effects at `scheduler/index.ts:959-965`; `ensureFieldGrid` uses `gridGeometryFor(...).cells` (source-verified). Evidence: source-verified.
- **Allocation/addressing verified live, not no-ops** — `allocFieldGrid` allocates 18 rasters at 1 m (runtime-probed geometry); `cellRngIndex` stable addressing confirmed (runtime-probed); live callers `grid-tick.ts:409`, `io.ts:86`, `layers.ts:147`, `weather-field.ts:124` (source-verified). Evidence: runtime-probed, source-verified.

## Verified working (not findings)

- `createGridRef` (`grid.ts`) derives rows/cols/cells/64-cell chunks from metres; a 20×20 m 1 m probe returned 20×20=400 cells and 1 chunk with `CHUNK_CELLS`=64 (runtime-probed).
- `allocFieldGrid` (`layers.ts:97-129`) allocates 18 Float32 rasters per field and is live at scenario build (`grid-tick.ts:409`, `io.ts:86`) (source-verified).
- `cellRngIndex` (`grid.ts:157`) gives stable salted addresses; probe cell 123 salts 0/10 → 99072/99082 (runtime-probed).
- `GRID_TICKS_PER_YEAR` (`grid-tick.ts:112`) = `TICKS_PER_CROP_YEAR` = 4×365 = 1460, and `applyGridTickToState` is wired at the agronomy tick tail (source-verified).
- `WORK_ORDER_MASK_CELL_CAP` (100,000) with `noteMaskFallback` emits `WORK_ORDER_MASK_FALLBACK` through the live scheduler effect stream (`scheduler/index.ts:959-965`) (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
