# Findings and fixes — live `q_day` cell-kernel close

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe commands and outputs are summarized in [README.md](README.md).

---

## F1 — Critical: per-tick grid reallocation wipes accumulators, so a live close writes `q_day = 0`

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:299-318` — `estCellsFor(cellM)` computes `Math.floor(base1mCells / cellM²)` where `base1mCells = ceil(widthM) × ceil(lengthM)`, but `src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129` via `src/farmbench/engine/spatial/grid.ts#createGridRef:63-64` allocates `ceil(widthM/cellM) × ceil(lengthM/cellM)` cells. The reuse guard at lines 312-316 therefore fails whenever a dimension is not an exact multiple of `cellM`, allocating a fresh `FieldGrid` (zero `runningDayQ`, `tickWeight`, `thermalUnweighted`, `thermalCount`) every tick. `closeNightChunks:617-639` then closes those empty arrays: `closeDayCell` gets `plainW = 1e-9` and zero channel sums → `q_day = 0`.

**Live-caller chain:** `src/farmbench/engine/agronomy.ts#createAgronomySystem:1273-1277` (tail of the agronomy tick) → `grid-tick.ts#applyGridTickToState:673` → `ensureFieldGrid:693` (every M/A/E/N tick) → Night branch `725-731` → `closeNightChunks:541` → `closeDayCell` call at `625` → `src/farmbench/engine/spatial/kernels.ts#closeDayCell:270-302`.

**`--seed 1` probe:** `probe-d-realloc.ts` — F-001 is 200 m × 809 m; `base1mCells 161800`, `estCellsFor10m 1618`, allocated `1620` cells (20×81), `geometryMismatch: true`, entry identity `["NEW","NEW","NEW","NEW"]` across four ticks, `tickWeight[0]` reset to `1` each phase. `probe-c-staged-close.ts` — with a staged `createCropStand`, Night closed 2 chunks but `qDayByZone {Z-01:0}`, `fieldQDay 0`, all `qDay` cells `0`. `probe-f-season.ts` — distinct `fieldQDay` over 365 nights was only `{0, 1}`; the 16 nights that closed all produced `0`. Contrast `probe-e-cellm1-settlement.ts` (cellM 1, geometry matches): `tickWeight[0]` 1→2→3 persisted and Night `fieldQDay 1`.

**Impact:** the headline contract — a product of six quality channel means — never appears in a real seeded run at the default realism cell size. Every closed cell reads zero quality.

**Fix:** in `ensureFieldGrid`, compute the expected geometry with the allocator's formula — `Math.ceil(input.widthM / decision.cellM) * Math.ceil(input.lengthM / decision.cellM)` — and additionally compare `cols`, `rows`, `widthM`, `lengthM` and `cellM` before reusing an entry. Add a regression test on a 200×809 m field that ticks M/A/E and asserts `tickWeight[0] === 3` before Night. Add a defensive guard in `closeNightChunks` that records a `NUTRIENT_SCALE_FALLBACK`-style warning and skips the close when `weight.plain <= 0`, instead of emitting zero.

---

## F2 — Critical: zoned/fallow fields skip the close; `lastNightClosed` is never set in a seeded session

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370-373` returns true only when `field.cropStand !== undefined && field.cropStand.stage !== 'failed'`. In `applyGridTickToState:725-768`, any field failing that test takes the fallow branch (`751-767`): `entry.dirty.clearAll()`, stats with `dirtyClosed: 0`, `qDayByZone: {}`, `fieldQDay: 1`, and `entry.lastNightClosed` is never assigned (only set at `732-735`).

**Live-caller chain:** `agronomy.ts#createAgronomySystem:1273` → `applyGridTickToState:673` → `isCroppedField:370` → Night branch `725` → fallow `751-767`; `lastNightClosed` is read only by `restoreFieldGrid:967` and never by a tool.

**`--seed 1` probe:** `probe-a-close.ts` — `realism_v1` opening `hasFieldCropStand: false`, `zoneCount: 1`, zone stand crop `null`; Night tick 2 had `dirtyClosed: 0`, `qDayByZone: {}`, `fieldQDay: 1`, `lastNightClosed: null`. `probe-f-season.ts` — over 1460 ticks, **365** Night stats but only **16** with nonzero close (before the stand failed); final `entryLastNightClosed: null`, crop `failed`, quality `0.02`. Public `plant_field` with `zoneId` fills zone stands rather than `field.cropStand`, so zoned plantings remain fallow to this kernel.

**Impact:** for the agent's seeded season the kernel is effectively off. The 349 non-closing nights report `fieldQDay: 1`, which would read as "perfect quality" to any future consumer. This is the same uncovered seam recorded by `agent-extra-readiness/spatial/05-zone-rollup-farmer` (F2) and is still open.

**Fix:** broaden `isCroppedField` to `field.cropStand !== undefined && stage !== 'failed' || (field.zones ?? []).some(z => z.cropStand !== undefined && z.cropStand.stage !== 'failed')`, and pass the live stands (field and zone) into `closeNightChunks` so each zone strip is closed against its own stand. Set `lastNightClosed` on every cropped Night including zoned-only fields, and add a seed-1 dispatcher test that plants via `plant_field zoneId=...` and asserts a non-null `lastNightClosed` and non-empty `qDayByZone` at the next Night.

---

## F3 — High: the closed raster is cosmetic — settlement reads the scalar stand path

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:625-664` writes `entry.field.qDay` and computes `qDayByZone`/`fieldQDay` only into module-local `lastStats` (`163`, `825`). No production code reads them. Settlement instead uses `src/farmbench/engine/phenology.ts#tickCropStand:331-367` → `#dailyQualityProduct:371` and `seasonQualityIndex` over `stand.qualityAccumulator`, and `src/farmbench/engine/crop-valuation.ts:47` / `src/farmbench/engine/crop-completion.ts:800` value/harvest from `stand.cumulativeQuality`. `src/farmbench/engine/scoring.ts#computeNav` never reads a grid raster.

**Live-caller chain:** `closeNightChunks` → `lastStats` → (no reader). Contrast: `agronomy.ts` crop tick → `phenology.ts#tickCropStand` → `stand.cumulativeQuality` → `crop-valuation.ts#growingCropValueCents` → `computeNav`.

**`--seed 1` probe:** `probe-e-cellm1-settlement.ts` replaced the entire closed `qDay` raster with zeros: `computeNav` before 21,059,643 and after 21,059,643 (`navUnchanged: true`), `computeDetailedNav` unchanged, stand `cumulativeQuality` 0.745513500268912 before and after. `probe-f-season.ts` NAV moved 21,134,000 → 10,707,059 over the year even though `qDay` was only ever `{0,1}` and never observed.

**Impact:** even a perfectly implemented close could not change a decision, grade, cash balance or score. The whole lens is currently a diagnostic side car.

**Fix:** choose and document one contract. Option A (recommended for "live close"): in `agronomy.ts`/`crop-zones.ts`, feed `qDayByZone`/`fieldQDay` into the realism stand's `dailyQualityProduct`/`seasonQualityIndex` inputs so a closed cell quality changes `cumulativeQuality`, then verify a seed-1 probe where zeroing the raster changes NAV. Option B: remove the settlement implication from `lat.md/spatial-internals.md#Cell kernels` and rename the helper as explicitly diagnostic.

---

## F4 — High: the kernel close is invisible through `get_grid_status` and observations

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448` returns only `{cellM, checksum, moistureMm, zoneMoistureMm}`; `#getGridStatus:450-538` returns grid geometry, `liveGrid`, `activeOrders`, `dirtyZones`. `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats:166-168` surfaces `qDayByZone`, `fieldQDay`, `dirtyClosed` only to tests. `GridFieldEntry.lastNightClosed` (`grid-tick.ts:132`, `732`) has no tool reader. The `liveGrid.checksum` is `refreshChecksum`'s `LAYER_NAMES` hash (`360-368`), which excludes `qDay` (`layers.ts:36-55`).

**Live-caller chain:** dispatcher `invokeTool(session, 'get_grid_status')` → `observabilityToolEntries:1421-1439` → `getGridStatus.invoke:459` → `liveGridSummary:412` (no close fields). `lastGridTickStats` callers: `tests/unit/engine/grid-tick-wiring.test.ts:334,549,580,658` and audit probes only.

**`--seed 1` probe:** `probe-a-close.ts` grid row keys `[fieldId, grid, liveGrid, activeOrders, dirtyZones]`, `hasLastNightClosed: false`, `hasQDay: false`, `hasQDayByZone: false`, `hasQDayChecksum: false`; all three public reads scanned false for `lastNightClosed`/`qDay`. `probe-c-staged-close.ts` after a real close: `liveGrid {cellM:10, checksum:'31b0c2c2', moistureMm:134.18, zoneMoistureMm:{Z-01:134.18}}`, scan false. `probe-f-season.ts`: `obsQDayMentions 0/4`, `gridToolQDayMentions 0`.

**Impact:** an agent cannot see that the kernel ran, which cells closed, or what quality was written — exactly the failure mode the prompt's §4 guardrail calls out.

**Fix:** add `lastNightClosed`, `dirtyClosed`, `qDayByZone`, `fieldQDay` and a `qDayChecksum` (hash over `field.qDay`, as in `io.ts#benchNightClose:209`) to `liveGridSummary`/`getGridStatus`; mirror the same fields into `get_field_status` zone rows (`observability.ts:150-267`) and a compact `gridClose` view in `buildObservation` (`observe.ts`).

---

## F5 — High: only two of six channels carry live data; thermal fallback degenerates to 1

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:497-505` passes literal `waterQuality: 1`, `thermalQuality: 1`, `pestQuality: 1`, `managementQuality: 1` and computes only `nutrientQuality` (via `nutrientCellTick:463-479`) and `physicalQuality` (`1 - 0.5 * delta.hailSwath01`). The four constant weights (`kernels.ts:305-312`: water .25 + thermal .2 + pest .15 + management .1) total **0.70** of the documented product.

**Live-caller chain:** `agronomy.ts:1273` → `applyGridTickToState:673` → `updateDirtyChunks:385` → `accumulateQualityTick:497` → `runningDayQ` → `closeNightChunks:625` → `closeDayCell`.

**`--seed 1` probe:** `probe-e-cellm1-settlement.ts` (cellM 1, samples actually persist) observed `qDayByZone {Z-01:1}`, `fieldQDay 1` at Night; `probe-b-kernel.ts` showed the pure kernel can produce `0.64713` from varied means and `0.95635` on a zero-GDD day, so the collapse to 1 is an input-wiring defect, not kernel math. Probe C at cellM 10 produced 0 for the same reason combined with F1.

**Impact:** the documented six-channel product and its zero-GDD fallback are untestable in the live path; an agent expecting water/pest/management stress to lower `q_day` sees no effect.

**Fix:** source each constant from an existing per-cell input: moisture/water-stress raster for water, `gddTick` sufficiency for thermal, `weedSeedbank01`/`damage01` for pest, and a management-pass raster for management. Add an in-tick probe asserting non-degenerate distributions for at least four channels and a frozen-March assertion that `qDay` is finite and strictly between 0 and 1.

---

## F6 — Medium: `qDayForCell` is an orphan diagnostic with conflicting weights

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113-1139` defaults every sensitivity to `1/6`, distinct from `kernels.ts#DEFAULT_SENSITIVITIES`. A `src/**/*.ts` census found no production caller; the only callers are `tests/unit/engine/spatial-nutrients-spray-health.test.ts:398` and audit probes. `lat.md/spatial-internals.md#Cell nutrient and spray health:48` still lists it as the per-cell quality aggregator.

**`--seed 1` probe:** `probe-b-kernel.ts` `diagnosticVsLive` — `qDayForCell` equal-sixths `0.6265205162024869`, `qDayForCell` with live sensitivities `0.6471349127825232`, `closeDayCell` `0.6471349127825232`.

**Impact:** a reader following the docs computes a different `q_day` from the one the live kernel writes; two "official" implementations disagree by ~3%.

**Fix:** delete `qDayForCell` or make it a thin alias of `closeDayCell` with `DEFAULT_SENSITIVITIES`; update the test and the `lat.md` link to point at `closeDayCell` as the single contract.

---

## F7 — Medium: `q_day` is excluded from the grid snapshot checksum

**File/symbol:** `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76` persists `qDay` (line 65) but computes `checksum` over `LAYER_NAMES` only (`71-74`); `#restoreGrid:79-130` re-hashes the same layer set (`122-128`) before comparing. `qDay` is not in `LAYER_NAMES` (`layers.ts:36-55`); neither are `runningDayQ`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` or `thermalCount`. `grid-tick.ts#refreshChecksum:360-368` has the same omission, so the `liveGrid.checksum` shown to the agent cannot detect close tampering.

**Live-caller chain:** dispatcher session commit → `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:25-31` → `grid-tick.ts#snapshotFieldGrid:914-927` → `io.ts#snapshotGrid:41`; restore via `createSession:382-385` → `restoreFieldGrid:937` → `io.ts#restoreGrid:79`.

**`--seed 1` probe:** `probe-g-integrity.ts` — snapshot `qDay[0] 1`, tampered `1.5`, `checksumUnchangedAfterTamper: true`, `restoreThrew: null`, `restoredQDayFirst: 1.5`.

**Impact:** replayed/committed grid truth can carry a silently altered closed-quality raster, contradicting `lat.md/spatial-realism.md#Grid snapshots` ("round-trip … with a checksum") and `lat.md/persistence-formats.md#Grid snapshots` ("restore exact truth").

**Fix:** extend both checksum computations to include `field.qDay` and the accumulator/weight arrays (e.g. `hashCells` over the concatenated arrays with a version tag), and keep `benchNightClose`'s `hashCells(field.grid, [field.qDay])` as the dedicated q-day checksum exposed by the tool.

---

## F8 — Low: `benchNightClose` is a published helper with no caller

**File/symbol:** `src/farmbench/engine/spatial/io.ts#benchNightClose:179-219` — no callers in `src/`, `scripts/`, `tests/` or audit probes (only its own doc comment at `io.ts:8`). `lat.md/engine-support.md#Zone commits and spatial health:59` still names it as the Night-close benchmark. It also uses a different zero-GDD rule (`weight = 1` when thermal weight is ~0, `200-203`) from `closeDayCell`'s unweighted mean.

**Fix:** wire it into `scripts/bench` as the grid close benchmark and align the fallback with `closeDayCell`, or remove the export and update the lat.md reference.

---

## F9 — Low: module-local `lastStats` bleeds diagnostics across sessions

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#lastStats:163`, `#lastGridTickStats:166-168`, assignment at `825` — a single module-global shared by the shared default store and every run-scoped `GridWorld` (`createGridWorld:185-189`). It is reset only by `resetGridTickStore:205-208`, which dispatcher sessions do not call per run.

**`--seed 1` probe:** `probe-c-staged-close.ts` read `lastGridTickStats()` after each `end_phase` and saw only the current session's phases, but the symbol has no per-world key; concurrent sessions would overwrite each other's `qDayByZone`/`fieldQDay`/`dirtyClosed` diagnostics. Its only consumers are tests (`grid-tick-wiring.test.ts:334,549,580,658`, `realism-materialization.test.ts:51`).

**Fix:** move `lastStats` onto `GridWorld` (e.g. `world.lastStats`) and make `lastGridTickStats(world?)` read it, keeping the shared default only for legacy direct-engine callers; then expose it via `get_grid_status` (F4).

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Geometry mismatch reallocates the grid each tick; a live Night close gets empty accumulators and writes `q_day = 0` |
| F2 | Critical | `isCroppedField` sees only `field.cropStand`; seed-1 season closed on 16/365 nights and `lastNightClosed` stayed null |
| F3 | High | Closed `q_day` never reaches settlement: zeroing the whole raster leaves `computeNav` at 21,059,643 |
| F4 | High | `get_grid_status`/observations expose no `lastNightClosed`, `qDayByZone`, `fieldQDay` or q-day checksum |
| F5 | High | Four of six channels are constant 1 in the live tick; the zero-GDD fallback degenerates to 1 |
| F6 | Medium | `qDayForCell` orphan uses equal 1/6 weights and disagrees with the live kernel |
| F7 | Medium | `q_day` and accumulators are excluded from grid snapshot checksums; tampering passes restore |
| F8 | Low | `benchNightClose` has no caller and a divergent zero-GDD rule |
| F9 | Low | Module-local `lastStats` bleeds close diagnostics across sessions |
