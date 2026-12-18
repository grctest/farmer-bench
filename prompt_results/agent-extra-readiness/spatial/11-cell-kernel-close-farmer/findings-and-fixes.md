# Findings and fixes — cell-kernel-close farmer (re-run)

Verdict **READY-WITH-GAPS**: the live Night close is genuinely the kernel, the arithmetic
(product-of-means, zero-GDD fallback, accumulator reset) is correct, and the closed raster reaches
standing-crop NAV. But the agent-facing grid tool drops the closed zone means on every interactive
tick, and the realm's default zoned harvest path never reads the closed raster, so a harvested season
can end with `q_day` having no terminal NAV effect. **2 High, 2 Medium, 4 Low.**

All findings are source-verified in this checkout. Per operator constraint, no `bun test`, no
`bun run farmbench smoke --seed 1`, and no frozen-March dispatcher probe were executed; runtime
behavior was **not re-probed**. Committed-artifact tests/e2e specs were read as historical leads only.

---

## F1 [High] — `get_grid_status` reports `qDayByZone: {}` / `fieldQDay: 1` on every M/A/E tick

- **Where / live-caller chain:**
  `src/farmbench/tools/registry/grid.ts#liveGridSummary:96` calls `lastGridTickStats()` with no world
  argument and projects `fieldQDay`/`qDayByZone` from it (`:118-119`). The stats array is rewritten on
  every tick by `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:1859` with M/A/E rows
  that hard-code `qDayByZone: {}` (`:1845`) and `fieldQDay: 1` (`:1847`). The agronomy system calls
  the tick on all phases (`src/farmbench/engine/agronomy.ts:2261-2265`), reached from
  `facade.ts#endPhase`→`tick.ts#runTick`.
- **Observed result (static):** after the first Morning tick following a Night close, the agent's
  `get_grid_status` shows `lastNightClosed` and a checksum from the world-scoped entry, but the
  closed per-zone means are `{}` and field quality is `1`. The truth still sits in canonical
  `state.gridQuality.fields[fieldId]` (`grid-tick.ts:1733-1740`).
- **Why it matters:** the prompt requires the tool to surface `lastNightClosed`, **closed per-zone
  means** and the `q_day` checksum *before* `end_phase`; otherwise the close is invisible in a seeded
  run. Here it is invisible during exactly the interactive phases when an agent reads status.
- **Fix (exact):**
  - `src/farmbench/tools/registry/grid.ts#liveGridSummary`: derive `fieldQDay`, `qDayByZone`,
    `yearIndex`, `day` and `checksum` from `state.gridQuality?.fields[field.id]` (fall back to
    `entry.checksum`); keep `lastGridTickStats(world)` only for `dirtyBefore`, `dirtyClosed`,
    `phase`, `lodDegraded`.
  - Or, in `grid-tick.ts#applyGridTickToState` M/A/E stats push (`:1836-1849`), carry forward the
    last Night `qDayByZone`/`fieldQDay` from `qualityFields[field.id]` instead of `{}/1`.
- **Evidence:** source-verified; no runtime probe.

## F2 [High] — closed `q_day` never reaches zoned crop development or zoned harvest settlement

- **Where / live-caller chain:**
  - `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` → `grid-tick.ts#closeNightChunks:1482` → `state.gridQuality.fields[id].qDayByZone` (`:1735`).
  - `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:34,50-63` → `src/farmbench/engine/scoring.ts#cropAssetValues:1469` (standing-crop NAV only).
  - **No caller** in `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest:307-614` (uses `harvestQualityOverlay:418`, never `gridQuality`) or `src/farmbench/engine/crop-zones.ts#harvestZone:1240-1359` (prices from `stand.cumulativeQuality:1332`). Zone stand quality accrues from caller defaults of 1 (`crop-zones.ts#advanceZoneTick:800-818`), not the closed raster. `gridQualityFactorFor` is called only from `crop-completion.ts:1429`, `crop-completion-harvest.ts:658`, `observe-views.ts:3003` — all whole-field.
- **Observed result (static):** realism fields always carry zones (`lat.md/spatial-realism.md#Field zones`; `src/farmbench/engine/scenario.ts:729-730`), so the default harvest is zoned. After harvest the standing-crop mark is zero, leaving no q_day-linked NAV. The dominant terminal value (sold lot quality/yield) ignores the close.
- **Fix (exact):**
  - In `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`, read
    `state.gridQuality?.fields[field.id]?.qDayByZone[zone.id] ?? state.gridQuality?.fields[field.id]?.qDay ?? 1`,
    clamp to `[0,1]`, and fold it into `valueFactor` (`:561-567`) and the yield basis, mirroring
    `src/farmbench/engine/crop-completion-harvest.ts:658-674`.
  - And/or in `src/farmbench/engine/crop-zones.ts#advanceZoneTick:800-818`, feed the closed zone
    factor into `DailyQualityInputs` so zone stands actually develop with the closed truth.
- **Evidence:** source-verified, including absence-of-caller proof for both zoned settlement modules.

## F3 [Medium] — `qDayForCell` is a dead helper whose defaults disagree with the live contract

- **Where / live-caller chain:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1169-1195`
  defaults omitted sensitivities to `1/keys.length` = 1/6 (`:1181`). Its only callers are tests
  (`tests/unit/engine/spatial-nutrients-spray-health.test.ts:34,435,518`;
  `tests/unit/engine/p1-spatial-realism.test.ts:51,277-296`). Repo-wide grep shows no live caller.
  The live close uses `src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES` (`:324-331`,
  sum 1) via `grid-tick.ts#closeNightChunks:1433-1437`.
- **Why it matters:** a published helper with no caller that returns a different q_day by default is
  a trap for any future settlement path and contradicts the single product contract.
- **Fix (exact):** import `DEFAULT_SENSITIVITIES` from `./spatial/kernels.ts` in
  `spatial-nutrients-spray-health.ts`, use it as `qDayForCell`'s default and delegate to
  `closeDayCell`; or delete `qDayForCell` and point the two tests at `closeDayCell`.
- **Evidence:** source-verified + committed-artifact tests (read only).

## F4 [Medium] — `lastGridTickStats()` is process-global in the agent tool

- **Where / live-caller chain:** `grid.ts#liveGridSummary:96` → `grid-tick.ts#lastGridTickStats:329-333`,
  which returns module-global `lastStats` (`:321-322`) when no world is passed. `applyGridTickToState`
  writes both globals and world stats (`:1859-1860`), so a world-scoped API exists but the tool does
  not use it. Other `liveGridSummary` reads (`gridEntryFor`, `gridLiveChecksum`, `gridMoistureMean`,
  `cachedZoneMean`) *are* world-scoped (`grid.ts:62-102`).
- **Observed result:** on a multi-session server (Elysia/CLI), `lod`, `fieldQDay`, `qDayByZone` and
  dirty counters shown to one agent can come from another run's most recent tick.
- **Fix (exact):** change `grid.ts:96` to `lastGridTickStats(world)`; leave the no-arg form for
  tests/direct engine calls.
- **Evidence:** source-verified.

## F5 [Low] — day-close receipt (channel means, sampled cells) has no public agent tool

- **Where / live-caller chain:** `GridDayCloseReceipt` is built in
  `grid-tick.ts#closeNightChunks:1488-1503` (channel means `:1441-1446`, sampled cells `:1452-1459`,
  `thermalFallbackCells`/`zeroGdd` `:1448-1450,1497-1499`) and stored on `entry.lastDayClose`
  (`:1731`). Live readers are only `src/_elysia/app/src/sessions/observation.ts:4760-4772,5062-5063`
  and `src/_astro/src/components/game/grid-telemetry.tsx` — the human dashboard/API. Grep over
  `src/farmbench/tools/**` finds no `dayClose` / `qWater` / channel-mean tool.
- **Fix (exact):** add a bounded `dayClose` projection to `src/farmbench/tools/registry/grid.ts`
  (or a new observe entry) sourced from `gridEntryFor(...).lastDayClose`, mirroring
  `src/_elysia/app/src/sessions/observation.ts#dayCloseReceiptView` and capping cells at
  `grid-tick.ts#GRID_DAY_CLOSE_SAMPLES` (3).
- **Evidence:** source-verified.

## F6 [Low] — `lastDayClose` is not persisted, so the receipt is lost on resume

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#GridTickSnapshot:1946-1957` and
  `snapshotFieldGrid:1967-1980` persist thermal arrays and `lastNightClosed` but not `lastDayClose`.
  `restoreFieldGrid:2022` sets `lastDayClose: existing?.lastDayClose ?? null`.
- **Fix (exact):** add `lastDayClose?: GridDayCloseReceipt | null` to `GridTickSnapshot`, emit it in
  `snapshotFieldGrid`, and restore it with a null default when absent (keeping old records loadable).
- **Evidence:** source-verified.

## F7 [Low] — doc drift: `sprayDepositCell` claimed to have no live caller

- **Where:** `lat.md/spatial-internals.md#Cell kernels:15` states `sprayDepositCell` is
  "advisory-only — no live engine system calls it". Current source calls it in the live grid tick:
  `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:1146-1155`, writing `sprayDeposit` and
  `damage01` rasters that feed `physicalQuality` (`:1156-1158`).
- **Fix (exact):** update `lat.md/spatial-internals.md#Cell kernels` to record the live caller
  `grid-tick.ts#updateDirtyChunks` (keep "advisory" only if it means "no separate tool", not "no
  engine caller").
- **Evidence:** source-verified doc/code divergence.

## F8 [Low] — `lastNightClosed` stamped when zero cells closed; `dirtyClosed` is a chunk count

- **Where:** `grid-tick.ts#applyGridTickToState:1727-1731` stamps `lastNightClosed` unconditionally
  for a cropped field while `closed.closed` (dirty-chunk count, `closeNightChunks:1510`) may be 0 and
  `dayClose` is then null (`:1488-1490`). `GridFieldStats.dirtyClosed` is assigned that chunk count
  (`:1747`), though the receipt separately counts cells (`cellsClosed`, `:1492`).
- **Fix (exact):** stamp `lastNightClosed` only when `closed.closed > 0`; rename `dirtyClosed` to
  `dirtyChunksClosed` (or publish `cellsClosed` in `GridFieldStats` and surface it in `get_grid_status`).
- **Evidence:** source-verified.

---

## Resolved since prior audit

The previous report in this folder and the committed e2e spec
(`ux_playwright/specs/extra-prompts/spatial/11-cell-kernel-close-farmer.e2e.ts:25-29`) listed older
findings. Current source resolves or supersedes them:

| Prior finding | Status now | Current source evidence |
|---|---|---|
| Prior F1 / e2e MEDIUM-2: "3 of 4 ticks accumulate; 1460 divisor under-applies demand" | **Resolved** | `grid-tick.ts#applyGridTickToState:1692-1711` runs `runCellKernels()` on Night before `closeNightChunks`; four slices/day now match `GRID_TICKS_PER_YEAR` (`:115,1076,1089-1090`). |
| Prior F3 / e2e HIGH-2: "dirty-without-work closes to 0; uncropped Night clears dirty bits without zeroing accumulators" | **Resolved** | No-sample skip `grid-tick.ts:1430-1432`; neutral-1 guard `kernels.ts#closeDayCell:295-297`; fallow full reset `grid-tick.ts:1755-1765`. |
| Prior F5: "process-global lastGridTickStats" | **Partially resolved** | World-scoped API + `GridWorld.lastStats` added (`grid-tick.ts:329-333,340-356,1860`), but the tool still calls the no-arg form → now F4. |
| Prior F4: "per-cell channels unobservable" | **Partially resolved** | Bounded receipt now built and window-visible; no public agent tool → now F5. |
| e2e HIGH-1: "zoned settlement never reads live q_day" | **Partially resolved** | `zoneCropValues` now links growing/perennial NAV via `qDayByZone` (`realism/zone-nav.ts:34,50-63`); zoned harvest still ignores it → now F2. |
| Prior F2: "qDayForCell dead, equal weights" | **Not resolved** | Still `1/6` default, still tests-only → F3. |

## Verified working (no finding)

- `closeNightChunks` writes `qDay` from `closeDayCell` with `DEFAULT_SENSITIVITIES` and zeroes all
  per-cell accumulators/weights and dirty bits (`grid-tick.ts:1433-1472`).
- `DEFAULT_SENSITIVITIES` sums to 1 and the close is a geometric product (`kernels.ts:290-331`).
- Zero-GDD fallback returns the unweighted thermal mean and is receipted (`kernels.ts:265-284`;
  `grid-tick.ts:1448-1450,1497-1499`) and survives snapshot/restore (`grid-tick.ts:1946-2025`).
- Settlement reads the closed raster, not the diagnostic (`grid-tick.ts:274-287,1733-1740`;
  `crop-completion-harvest.ts:658-674`; `realism/zone-nav.ts:34-63`).
- `gridLiveChecksum` hashes live bytes (`grid-tick.ts:295-319`); `get_grid_status` surfaces geometry,
  `lastNightClosed`, checksums and zone moisture means (`tools/registry/grid.ts:49-132`).
