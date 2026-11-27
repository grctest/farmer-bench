# Findings and fixes — live cell-kernel Night close

Severity order: Medium → Low (no Critical/High: the live kernel is genuinely wired and arithmetically correct). Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — Medium: `get_grid_status` does not surface Night-close evidence

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `{cellM, checksum, moistureMm, zoneMoistureMm}` and `#gridToolEntries:78-183` adds `grid`, `activeOrders`, `dirtyZones`, `snapshotLayers`, `snapshotId`. No `lastNightClosed`, `qDayByZone`, `qDayChecksum`, or per-channel means. `src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:127-146` and `#GridFieldStats:149-162` hold all of it but only reach `lastGridTickStats()` (module diagnostics, `:232-238`).

**Impact:** the prompt's requirement that `get_grid_status` surface `lastNightClosed`, closed per-zone means and the q-day checksum before `end_phase` is unmet; the kernel close is invisible in a seeded run's tool payload.

**Fix:** extend `liveGridSummary` with `lastNightClosed: entry.lastNightClosed`, `qDayByZone` from the latest `gridQuality.fields[fieldId]`, `qDayChecksum: hashCells(grid,[qDay])`, `dirtyClosed`, and per-channel accumulator means; include them unconditionally when a live world exists.

---

## F2 — Medium: the prompt's `get_grid_status` citation points to the wrong file

**File/symbol:** prompt names `src/farmbench/tools/registry/observability.ts`; the tool is `gridToolEntries` in `src/farmbench/tools/registry/grid.ts:78-183` with `// @lat: [[tool-plumbing#Grid observability tool#get_grid_status entry]]` at `:77`. `observability.ts` has `get_field_status`, `get_zone_detail`, `get_zone_alerts` but no `get_grid_status`.

**Impact:** an auditor following the literal citation would falsely report the tool as missing. This audit used the actual `grid.ts` symbol.

**Fix:** update the prompt/citation to `tools/registry/grid.ts#gridToolEntries#get_grid_status`; keep `lat.md/tool-plumbing.md` as the doc anchor.

---

## F3 — Medium: `qDayForCell` is a diagnostic with no production caller

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1196` uses equal `1/6` defaults and throws unless weights sum to 1. Callers are only `tests/unit/engine/p1-spatial-realism.test.ts:277,296` and `tests/unit/engine/spatial-nutrients-spray-health.test.ts:435`. Live settlement uses `grid-tick.ts#closeNightChunks:761` → `spatial/kernels.ts#closeDayCell:271`, then `qDayRollup:788` → `gridQualityFactorFor` (`crop-completion.ts:1297,1503`).

**`--seed 1` probe:** `qDayForCell` sample `0.9121587193141124`; it was not invoked by the seeded tick; `closeDayCell` on the zero-GDD sample produced `0.225067289061092`.

**Impact:** the suspected "settlement reads a diagnostic" seam is **absent** — a passing result for the lens — but `lat.md/spatial-internals.md#Cell nutrient and spray health:61` describes `qDayForCell` as the blend, which could mislead future changes into wiring the wrong (equal-weight) arithmetic.

**Fix:** relabel `qDayForCell` as a diagnostic oracle in `lat.md`, or make it delegate to `closeDayCell` with equal sensitivities so there is one arithmetic authority.

---

## F4 — Low: full-season q-day→NAV impact not runtime-probed

**File/symbol:** chain `applyGridTickToState:871-877` → `crop-completion.ts#gridQualityFactorFor:1297,1503` → `scoring.ts#scoreFarmRun:968+`. `[PROBE]` seed-1 `endPhase` updated `lastGridTickStats()` and `stateHash`; no 365-day run measured NAV against q_day. `bun test tests/unit/engine/grid-tick-wiring.test.ts` passed 17/17.

**Impact:** "the closed q_day reaches zone means, field quality and NAV" is source-verified, not runtime-probed in this audit; it is labeled accordingly.

**Fix:** add a seeded 365-day realism probe that captures `qDay`, zone means, `gridQualityFactorFor`, and NAV at several days and asserts a non-unit factor changes crop value.

---

## F5 — Low: doc overstates where closed quality reaches scoring

**File/symbol:** `lat.md/spatial-realism.md#Grid truth:21` says "Closed quality reaches scoring through `gridQualityFactorFor`". Source: `gridQualityFactorFor` is called from `crop-completion.ts:1297,1503` (stand valuation/yield), not from `scoring.ts`; `scoring.ts` consumes the resulting state. `src/farmbench/engine/realism/zone-nav.ts:37` also reads `state.gridQuality` directly.

**Impact:** a code search in `scoring.ts` finds nothing, which can be misread as an unwired seam. The link is indirect but real.

**Fix:** update the doc to "closed quality reaches crop valuation via `gridQualityFactorFor`, which scoring then prices" and add the `crop-completion.ts` symbol link.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `get_grid_status` omits `lastNightClosed`, q-day means/checksum |
| F2 | Medium | Prompt cites `observability.ts`; tool lives in `grid.ts` |
| F3 | Medium | `qDayForCell` diagnostic has no production caller (not used by settlement) |
| F4 | Low | Full-season q-day→NAV not runtime-probed |
| F5 | Low | Doc overstates direct scoring link for `gridQualityFactorFor` |

## Blocker

None. All probes ran; no source, test, config, or doc file was modified. The named `bun test tests/unit/engine/grid-tick-wiring.test.ts` probe passed.
