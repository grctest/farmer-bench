# Findings and fixes — zone-strip geometry

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: the last zone absorbs every leftover row, so headland is worked and a squeezed last zone is not neutral

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:245-278`, lines 258-263: `rows = isLast ? Math.max(0, field.grid.rows - row) : Math.min(...floor(rows*share))`. The last zone's row count ignores `zone.acres` and the headland remainder entirely.

**Live-caller chain:** `applyGridTickToState:673` → `closeNightChunks:541` → `zoneStripsForField:564` → strip→cell walk at 571-583; and `observability.ts#getGridStatus:450` → `#liveGridSummary:412` → `zoneStripsForField:429`.

**`--seed 1` probe:** `sp12-strips.ts` on a 100×100 grid with field acres 100: zones `70/20` gave the last zone **30 rows / 3000 cells** for a 20-acre share and `headlandAcres` helper = 10; a single 70-acre zone got **100 rows / 10,000 cells** with headland = 30; zones `50/0.001` gave the 0.001-acre last zone **50 rows / 5000 cells** (share 0.00001). All cases: `overlapCells: 0`, `uncoveredRowsApprox: 0` — nothing is dropped, so the headland is silently converted into worked last-zone area.

**Impact:** the central promise of the lens ("acres-proportional, headland-safe, zero-row-neutral") fails whenever zone acres do not sum exactly to field acres or the last zone is tiny. Rollups over-weight the last zone and never exclude headland.

**Fix:** (1) compute *every* zone's rows from its own share; (2) subtract headland rows first using `field-zones.ts#headlandAcres`; (3) give the last zone its share plus only integer-rounding slack; (4) emit an explicit headland band in the result and expose it through `get_grid_status`; (5) add a seed-1 regression test for 70/20, single-zone, and 50/0.001 cases.

---

## F2 — Critical: a squeezed zone makes `get_grid_status` throw `zone covers no grid cells`, surfaced as `HARNESS_ERROR`

**File/symbol:** `src/farmbench/engine/spatial/layers.ts#zoneMean:185-209` throws at lines 205-207 when no in-range cells exist.

**Live-caller chain:** `zoneMean:126` ← `rollup-cache.ts#cachedZoneMean:112-129` ← `observability.ts#liveGridSummary:433-439` (passes `strips[zone.id] ?? []` for every zone) ← `observability.ts#getGridStatus:450` ← `dispatcher.ts#invokeTool:803`.

**`--seed 1` probe:** `sp12-dispatcher.ts` (realism_v1, cellM 1) and `sp12-night.ts` (cellM 10) installed a 0.1%-acre first zone (`0.04 ac` on the 40-acre F-001 field → `floor(809*0.001)=0` rows). After one `end_phase`, `get_grid_status` returned `ok:false, code:"HARNESS_ERROR"`, `data.message:"zone covers no grid cells"`. The 70/30 control case returned `ok:true`.

**Impact:** a legal zone configuration (`assertFieldZones:90,158` allows positive acres whose total is ≤ field acres) breaks the agent's only grid read as a harness fault, which fails attempts rather than being a domain rejection. An agent cannot diagnose or work around it.

**Fix:** make `zoneMean` return the neutral `1` when `count === 0` (matching `qDayRollup`), or guard `liveGridSummary` to skip empty strips and report `coveredCells: 0`; add a seed-1 test asserting no harness fault for a squeezed zone.

---

## F3 — High: headland exclusion is documented but never applied; the named helper has no production caller

**File/symbol:** `src/farmbench/engine/field-zones.ts#headlandAcres:49-57` computes unworked acres; `assertFieldZones:158-162` explicitly permits zone totals below field acres. `zoneStripsForField` never calls either helper.

**Live-caller chain:** grep finds `headlandAcres` only at its definition and in `tests/unit/engine/field-zones.test.ts:78-79,154`. `get_field_status` (`observability.ts:253-262`) recomputes headland ad hoc but never feeds it back into geometry.

**`--seed 1` probe:** `sp12-strips.ts`: `headlandAcres(100, [70,20]) = 10` yet strips cover all 10,000 cells. `sp12-fieldstatus.ts`: a 40-acre field with 28 + 8 acre zones reports `headlandAcres: 4` through `get_field_status`, while `get_grid_status` exposes zero headland rows — two public readers disagree.

**Impact:** headland is a report-only number; there is no unworked band on the raster, so nutrient/quality rolls and coverage treat headland as cropped zone area.

**Fix:** call `headlandAcres` inside `zoneStripsForField`, convert acres to rows (`floor(headland/fieldAcres*rows)`), cap zone strips at `rows - headlandRows`, and emit the headland band; make both tools read that single result.

---

## F4 — High: `get_grid_status` cannot show mis-weighted geometry before `end_phase`

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448` returns exactly `cellM, checksum, moistureMm, zoneMoistureMm`; `getGridStatus:450-537` adds only `grid`, `activeOrders`, and `dirtyZones`.

**Live-caller chain:** `TOOL_REGISTRY` → `findTool('get_grid_status')` → `invokeTool:803` → handler at `observability.ts:459`. `buildObservation` (`observe.ts#buildObservation:667`) has no strip view.

**`--seed 1` probe:** `sp12-dispatcher.ts`: `liveGridKeys: ['cellM','checksum','moistureMm','zoneMoistureMm']`, `zoneMoistureKeys: ['Z-70','Z-30']`, `observationMentionsStrips: false`; live moisture means `139.3488` vs `139.3536` do not reveal row weights.

**Impact:** the prompt's explicit requirement (per-zone strip row ranges, covered-cell counts, headland exclusions surfaced before `end_phase`) is unmet; a 50/0.001 zone that receives half the field looks identical to a correct one.

**Fix:** add `zones: [{id,acres,strips,coveredCells,expectedCells}]` and `headland:{startRow,rows,cells,acres}` to `liveGridSummary` and a compact `gridGeometry` view to `buildObservation`.

---

## F5 — High: zone means are computed on the live path but settle nowhere — diagnostic-only output

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` is called only at `grid-tick.ts:652` inside `closeNightChunks`; the result is written to `GridFieldStats` at `grid-tick.ts:737-750` and held in module-local `lastStats` (`grid-tick.ts:162-168`, "tests + bench harness; never persisted").

**Live-caller chain:** `invokeTool('end_phase')` → `runTick` → `applyGridTickToState:673` → `closeNightChunks:541` → `qDayRollup:652` → `lastGridTickStats:166` → **no production consumer**. Repo-wide grep finds readers only in `tests/unit/engine/grid-tick-wiring.test.ts`, `tests/unit/engine/realism-materialization.test.ts`, and audit probe scripts.

**`--seed 1` probe:** `sp12-night.ts` observed `qDayByZone {Z-70:0, Z-30:0}` and `nutrientQByZone {Z-70:1, Z-30:1}` on a Night tick, but a 1460-tick `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` produced only `navCents`, `finalHash`, and `steps` — no zone quality appears in any tool or result.

**Impact:** even correct geometry cannot change a work-order decision, ledger posting, NAV line, or score. The observable effect of strips is nil outside module-local diagnostics.

**Fix:** persist per-zone `qDay` into a field realism seam and consume it in `buildObservation` and one settlement/score path; otherwise mark zone-quality rollups advisory in `lat.md/spatial-realism.md#Grid truth`.

---

## F6 — Medium: the Night commit checksum does not cover the strip-indexed `qDay` raster

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum:361-368` calls `hashCells(grid, LAYER_NAMES.map(...))`; `LAYER_NAMES` (`layers.ts:36-55`) omits `qDay`. The only q-day hash is `src/farmbench/engine/spatial/io.ts#benchNightClose:209`, `hashCells(field.grid, [field.qDay])`.

**Live-caller chain:** `applyGridTickToState:736` → `refreshChecksum:361` → `hashCells:274` over 18 allocation layers; `snapshotGrid` (`io.ts:71-73`) does the same. `benchNightClose:179` has no caller in `src/`, tests, or scripts.

**`--seed 1` probe:** `sp12-night.ts#qDayHashProbe` set `qDay[0]` 1→0.25 after a Night close; `snapshotFieldGrid` checksum stayed `a45d8d6c` before and after (`checksumChangedByQDayMutation: false`).

**Impact:** strip geometry and per-zone quality can change without changing the archive checksum, contradicting `lat.md/spatial-internals.md#Cell addressing and hashing` and `lat.md/provenance-integrity.md#Canonical hashing`.

**Fix:** include `field.qDay` in `refreshChecksum`, `snapshotGrid`, and `restoreGrid` hashes; add a tamper test for `qDay` mirroring `grid-tick-wiring.test.ts:380-414`; wire or remove `benchNightClose`.

---

## F7 — Medium: `qDayRollup`'s empty-zone "neutral" value still skews the acres-weighted field mean

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1157-1169`: an empty zone gets `mean = 1`, then `weightedQualitySum += mean * zoneAcres` and `totalZoneAcres += zoneAcres`.

**Live-caller chain:** `closeNightChunks:643-652` builds `cellsByZone`/`zoneAcres` from strips and calls `qDayRollup`; result reaches `GridFieldStats.fieldQDay` (F5).

**`--seed 1` probe:** `sp12-rollup.ts`: zone A quality 0.5 over 4 cells @90 ac, zone B empty @10 ac → `byZone {A:0.5, B:1}`, `field: 0.55`, skew `+0.05` versus 0.5.

**Impact:** a squeezed zone (the suspected dead/advisory seam in the prompt) is not neutral — it pulls every field mean toward 1 in proportion to its acres, so the field looks healthier than the worked cells justify.

**Fix:** exclude zero-cell zones from the field-weighting denominator (or weight by covered cells), and document the exact neutrality rule in `lat.md/spatial-internals.md#Cell nutrient and spray health`.

---

## F8 — Low: zone-index cache key omits geometry inputs

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:558-560` builds `zoneKey` from `${zone.id}:${zone.acres}` only, while the cached cell lists depend on `fieldAcres` and `grid.rows/cols` via `zoneStripsForField:257-263`.

**Live-caller chain:** `applyGridTickToState:727` → `closeNightChunks:541` → cache read at 561-587; cache stored on `GridFieldEntry.zoneIndexCache*` (141-143).

**Impact:** latent. If a field's acres or LOD geometry changes for an already-allocated entry, stale cell indices are reused. On a fixed seed with a stable field this is not observed, but it is a correctness seam for restore/LOD-change paths.

**Fix:** include `fieldAcres`, `cellM`, `grid.rows`, and `grid.cols` in `zoneKey` and clear the cache when an entry is reallocated (`ensureFieldGrid:312-348`).

---

## F9 — Low: the requested test probes pass while the geometry cases are untested

**File/symbol:** `tests/unit/engine/grid-tick-wiring.test.ts#zone strips split a 2-zone field...:709-730` asserts only 32/32 rows for a 50/50 split; `tests/unit/engine/crop-zones.test.ts` covers crop lifecycle, not strip geometry.

**`--seed 1` probe:** `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass/0 fail; `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass/0 fail (8246 expects). Meanwhile `sp12-strips.ts` exposed the headland and squeezed-zone failures above.

**Impact:** green suites give false confidence in the exact narrow slice under audit.

**Fix:** add seed-1 parametrized strip tests for 50/50, 70/30, 70/20, single-zone 70/100, tiny-first, and tiny-last, asserting row bands, covered cells, headland cells, zero overlap, and no harness fault from `get_grid_status`.

---

## F10 — Low: no public path configures uneven zone acreage

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getManagementZones` is read-only; `crop-zones.ts#buildStripField:187-223` is an engine helper with no registered tool. No tool handler writes `field.zones`.

**`--seed 1` probe:** `bun run farmbench smoke --help` exposes only `[--seed <value>]`; `sp12-dispatcher.ts` showed the realism opening F-001 with a single zone `Z-01` at the full 40 acres. Uneven zones had to be installed on synthetic state for every probe.

**Impact:** the persona step "configure fields with deliberately uneven zone acreage under smoke" is not executable. An agent cannot create or rebalance zones through the tool surface, so proportionality is entirely scenario-given.

**Fix:** add a `configure_field_zones` tool that writes validated zone acreage through `assertFieldZones` and resets LOD/zone caches, or document zones as scenario-fixed and provide a seeded 70/30 scenario for this lens.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Last zone takes all leftover rows: 0.001-acre zone gets 5,000 cells; headland absorbed |
| F2 | Critical | Squeezed zero-row zone crashes `get_grid_status` as `HARNESS_ERROR` |
| F3 | High | Headland exclusion documented but unimplemented; `headlandAcres` helper uncalled |
| F4 | High | `get_grid_status` shows no strip ranges, covered cells, or headland before `end_phase` |
| F5 | High | Zone rollups end in `lastGridTickStats`; no production consumer or settlement |
| F6 | Medium | Night checksum omits `qDay`; q-day hash lives only in a dead bench helper |
| F7 | Medium | Empty zone skews acres-weighted field mean (0.5 → 0.55) |
| F8 | Low | Zone-index cache key omits field acres and grid geometry |
| F9 | Low | Both requested test suites pass while geometry cases are untested |
| F10 | Low | No public tool/CLI path configures uneven zone acreage |
