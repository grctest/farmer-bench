# Findings and fixes — 03-cell-weather-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | driftExposure01 computed but never priced |
| F2 | Medium | No tool exposes per-cell weather or qDay outcomes |
| F3 | Medium | 1 m realism season not re-probed to completion |
| F4 | Low | sprayDepositCell and standardCellWeatherFor have no production callers |

---

## F1 — High: driftExposure01 has no consumer

**Source:** `weather-field.ts#cellDelta:144-148` computes `driftExposure01` from a downwind-edge mask; repo-wide grep finds no consumer in `src/farmbench`. `cellWeatherInputs:166-170` consumes only precipFactor and tempDeltaC; `grid-tick.ts:638` debits physical quality for hail only.

**Live caller chain / probe:** `cellDelta` ← `updateDirtyChunks` (`grid-tick.ts:565`); the drift value is produced and discarded. Runtime probe at seed 1/day 80/cell 100 returned `driftExposure01: 0` (no consumer).

**Evidence:** source-verified, runtime-probed

**Impact:** Downwind drift cannot shift a grid spray outcome; the value is advisory-only.

**Fix:** Pass `delta.driftExposure01` into the grid spray deposit path (as `driftRetention` complement) and a downwind spray outcome; add a seeded test asserting changed spray damage with drift exposure on vs off.

---

## F2 — Medium: Per-cell weather and quality are not observable through tools

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; grep for `gridQuality|qDayByZone|nutrientQByZone` under `src/farmbench/tools/` finds no reader; `buildObservation` has no grid-weather view.

**Live caller chain / probe:** `get_grid_status` ← `liveGridSummary`; no tool reads `lastGridTickStats()` (`grid-tick.ts:236-238`) or the `GRID_LOD_DOWNGRADE` notice payload.

**Evidence:** source-verified

**Impact:** An agent cannot see the deltas or their quality outcomes to verify the live path.

**Fix:** Publish delta/accumulator means and quality fields in `liveGridSummary` and `buildObservation`, including the LOD notice's chosen `cellM`.

---

## F3 — Medium: 1 m realism season not completed in the audit budget

**Source:** The prior audit's 1 m 365-day run was SIGTERM-terminated after 300 s (committed artifact); current source geometry probe: 20×20 m at 1 m = 400 cells/chunk-layout with `CHUNK_CELLS`=64 and `GRID_TICKS_PER_YEAR`=1460. A full-field 1 m year was not re-run here.

**Live caller chain / probe:** Runtime probe this audit confirmed geometry and `cellRngIndex` addressing at 1 m; the full-season timing claim is retained from the committed artifact, not re-measured.

**Evidence:** runtime-probed, committed-artifact

**Impact:** No runtime-probed full-season grid-weather evidence at the persona's 1 m fidelity.

**Fix:** Use `--cellM 5` for scripted full-season probes, or reduce per-tick work by skipping clean chunks more aggressively; publish a per-tick budget in `lat.md/spatial-realism.md#Grid truth`.

---

## F4 — Low: Grid spray kernel and standard-cell helper are unwired

**Source:** `kernels.ts#sprayDepositCell:201` has no caller; `weather-field.ts#standardCellWeatherFor:193-251` has no caller in `src/farmbench`. `convectiveRainCorrelation` is used as a coefficient (`weather.ts`, `tools/registry/quotes.ts`), not as a storm generator.

**Live caller chain / probe:** No live caller chain for either symbol.

**Evidence:** source-verified

**Impact:** Two published weather/spray helpers are inert; documentation must not imply field-local convective storms.

**Fix:** Wire or remove both helpers; keep documentation precise about correlation-only semantics.

---

## Now-fixed / resolved since the previous audit

- **Prompt premise "cellWeatherInputs is intentionally unwired" is stale** — Current `grid-tick.ts:575-580` calls `cellWeatherInputs` inside `updateDirtyChunks`; `weather-field.ts:11-13` identifies it as the live realism helper. The premise is corrected; add a regression test guarding the call. Evidence: source-verified.
- **Live cellDelta → moisture/thermal/hail → qDay chain verified** — `cellDelta` deterministic (runtime-probed) and its precip/temp/hail values are written into moisture and running-day channels at `grid-tick.ts:581-662` (source-verified). Evidence: runtime-probed, source-verified.

## Verified working (not findings)

- `cellDelta` (`weather-field.ts:112-149`) is called inline in `updateDirtyChunks` (`grid-tick.ts:565`) with deterministic seeded values; a same-seed/same-day double call matched exactly (runtime-probed).
- `cellWeatherInputs` (`weather-field.ts:156-171`) — contrary to the prompt premise — IS live: called at `grid-tick.ts:575-580` inside `updateDirtyChunks` (source-verified).
- The temp delta feeds GDD/thermal quality (`grid-tick.ts:616-641`) and the hail swath debits physical quality (`:638`); both flow into `qDay` via `closeDayCell` (source-verified).
- `hailSwathForDay` produces a seeded contiguous band; a day-80 probe returned centreU≈0.324, halfWidthU≈0.110, peak≈0.945 (runtime-probed).
- Closed quality reaches scoring via `gridQualityFactorFor` (`grid-tick.ts`) (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
