# Findings and fixes — live cell-kernel Night close

Severity order: Medium → Low. No Critical/High: the live kernel is wired and arithmetically correct, and the suspected diagnostic-read seam is absent. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — Medium: `get_grid_status` does not surface Night-close evidence

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `{cellM, checksum, moistureMm, zoneMoistureMm}` and `#gridToolEntries:78-183` adds `grid`, `activeOrders`, `dirtyZones`, `snapshotLayers`, `snapshotId`. No `lastNightClosed`, `qDayByZone`, `qDayChecksum`, or per-channel means. `src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:127-146` and `#GridFieldStats:149-162` hold all of it but only reach `lastGridTickStats():236-238`. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** `get_grid_status` on a seeded realism run returned `dataKeys: ['grids','total','nextCursor','snapshotId']`; no Night fields. A grid entry existed only after allocation, so `liveGrid` was `null` before the first tick.

**Impact:** the prompt's requirement that `get_grid_status` surface `lastNightClosed`, closed per-zone means and the q-day checksum before `end_phase` is unmet; the kernel close is invisible in the tool payload.

**Fix:** extend `liveGridSummary` with `lastNightClosed: entry.lastNightClosed`, `qDayByZone` from the latest `state.gridQuality.fields[fieldId]`, `qDayChecksum: hashCells(grid,[qDay])`, `dirtyClosed`, and per-channel accumulator means; include them whenever a world exists.

---

## F2 — Medium: the prompt's `get_grid_status` citation points to the wrong file

**File/symbol:** the prompt names `src/farmbench/tools/registry/observability.ts`; the tool is `gridToolEntries` in `src/farmbench/tools/registry/grid.ts:78-183` with `// @lat: [[tool-plumbing#Grid observability tool#get_grid_status entry]]` at `:77`. `observability.ts` has field/zone/alerts tools but no `get_grid_status`. `[SOURCE]`

**Impact:** an auditor following the literal citation would falsely report the tool as missing.

**Fix:** update the prompt citation to `tools/registry/grid.ts#gridToolEntries#get_grid_status` (prompts are read-only here; recorded, not edited).

---

## F3 — Low: `qDayForCell` is a diagnostic with no production caller (the suspected seam is absent)

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1190` uses equal `1/6` defaults and throws unless weights sum to 1. Callers are only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:435` and `tests/unit/engine/p1-spatial-realism.test.ts:277,296`. Live settlement uses `grid-tick.ts#closeNightChunks:761` → `src/farmbench/engine/spatial/kernels.ts#closeDayCell:271`, then `qDayRollup:788` → `gridQualityFactorFor` (`crop-completion.ts:1297,1503`). `[SOURCE][ARTIFACT]`

**`--seed 1` probe [RUNTIME]:** `qDayForCell` on all-ones accumulators returned `1`; `closeDayCell` with zero GDD and `thermalUnweighted:0.8` returned `0.956352499790037`. Neither quantity is read by settlement.

**Impact:** the suspected "settlement reads a diagnostic" seam is **absent** — a passing result for this lens. `lat.md/spatial-internals.md#Cell nutrient and spray health:61` describes `qDayForCell` as the blend, which could mislead a future change into wiring the wrong (equal-weight) arithmetic.

**Fix:** relabel `qDayForCell` as a diagnostic oracle in the doc, or make it delegate to `closeDayCell` with equal sensitivities so there is one arithmetic authority.

---

## F4 — Low: full-season q-day → NAV impact not runtime-probed

**File/symbol:** chain `applyGridTickToState:859-877` → `gridQualityFactorFor:189-202` → `crop-completion.ts:1297,1503` → `scoring.ts#scoreFarmRun:968+`. `[SOURCE]` The seed-1 `endPhase` probe updated `lastGridTickStats()` and `stateHash`, but no 365-day run measured NAV against `q_day`.

**Impact:** "closed `q_day` reaches zone means, field quality and NAV" is source-verified, not runtime-probed in this re-run; labeled accordingly.

**Fix:** add a seeded 365-day realism probe capturing `qDay`, zone means, `gridQualityFactorFor`, and NAV at several days, asserting a non-unit factor changes crop value.

---

## F5 — Low: doc overstates where closed quality reaches scoring

**File/symbol [ARTIFACT]:** `lat.md/spatial-realism.md#Grid truth:21` says "Closed quality reaches scoring through `gridQualityFactorFor`". Source: `gridQualityFactorFor` is called from `src/farmbench/engine/crop-completion.ts:1297,1503` (stand valuation/yield), not from `scoring.ts`; `scoring.ts` consumes the resulting state. `src/farmbench/engine/realism/zone-nav.ts:37` also reads `state.gridQuality` directly. `[SOURCE]`

**Impact:** a code search in `scoring.ts` finds nothing, which can be misread as an unwired seam. The link is indirect but real.

**Fix:** update the doc to "closed quality reaches crop valuation via `gridQualityFactorFor`, which scoring then prices" and add the `crop-completion.ts` symbol link.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `get_grid_status` omits `lastNightClosed`, q-day means/checksum |
| F2 | Medium | Prompt cites `observability.ts`; tool lives in `grid.ts` |
| F3 | Low | `qDayForCell` diagnostic unused by settlement (seam absent) |
| F4 | Low | Full-season q-day → NAV not runtime-probed |
| F5 | Low | Doc overstates direct scoring link for `gridQualityFactorFor` |

## Pass / re-verified since the stale audit (do not re-report as open)

1. **PASS** — `closeDayCell` is the live Night writer: `agronomy.ts` → `applyGridTickToState:859-877` → `closeNightChunks:761` → `kernels.ts#closeDayCell:271`. `[SOURCE]`
2. **PASS** — `DEFAULT_SENSITIVITIES` sums to 1 (`kernels.ts:306-313`); all-ones inputs close to `1`; product contract and zero-GDD thermal fallback verified (`probeA.ts`). `[SOURCE][RUNTIME]`
3. **PASS** — per-cell clean-up zeroes all six `runningDayQ` channels, both tick weights, thermal sums/counts and clears the dirty chunk (`grid-tick.ts:766-777`). `[SOURCE]`
4. **PASS** — named suite `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass / 0 fail (8,246 expects). `[RUNTIME][ARTIFACT]`

## Blocker

None. No source, test, config, doc, golden artifact, or folder outside this output folder was modified.
