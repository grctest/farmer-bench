# One-metre grid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine defaults to a 1 m grid with zones on (`run-config.ts:82-131`), `get_grid_status` is a genuinely deep observability tool (`grid.ts:134-257`), and the run detail reports persisted grid records (`RunDetail.tsx:160-166`), but the dashboard has no map-detail choice, cell map, zoom readout, cap meter, simplification receipt or Grid evidence card.

## What the prompt asks for

- Whether a grid exists, its cell size and its ruleset gating are visible before the player relies on cell data.
- A 1 m field shows the expected rows, columns and total cell count.
- The layers the map displays are really allocated for the field, not only described.
- The same cell stays the same cell across zoom, chunk layout and layer changes.
- A 365-day, four-phase season advances the grid the full 1,460 ticks and the report shows it.
- A pass past the cell-mask cap degrades visibly, with a logged reason, rather than returning nothing or claiming full cover.
- A season report with pass, fail or unavailable for geometry, allocation, addressing, cadence, the cap and settlement.
- Season setup's "Map detail: 1 m / 5 m / 10 m" choice, a zoom readout, a cap meter, a "Coverage simplified" banner and a Grid evidence card.
- Manual: the grid status read and the coverage form with its cell count.
- AI cockpit: grid allocation, the tick count this season and any cap fallback event.
- A map detail card (cell size, rows x columns, chunk size, ticks per year, ruleset gate).
- A cap meter with both numbers and the simplified zone marked.
- A degradation banner with a link to split the pass.
- A grid status drawer with layers allocated, tick count and last tick time.
- A ruleset notice with a link to season setup.
- Before commitment: "This pass covers 380 cells; the cap is 256. It will be simplified."
- After commitment: "Pass applied with simplified coverage: 72% worked. 3 chunks logged."
- Never hide: if coverage cannot be built, the apply action says "Coverage unavailable" and does not apply the pass as full cover.
- Progression from the default detail and simple brush, through 1 m detail with a cell count, to the cap meter, split planning and evidence.
- Recovery for unbuildable coverage, a non-grid season, a memory-driven detail reduction and a lower-than-expected tick count.
- A crew card that shows the simplified coverage; automation may split a large pass only if the split is shown before commit.
- Accessibility: plain units, a text cap readout, icon/label/hatch degradation, keyboard zoom and paint, reduced motion, and a first-use explanation of the cell-mask cap.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Know the map scale before relying on it | no | partial | partial | `spatialCellM` is provenance in the run report (`redact.ts:39`); `get_grid_status` returns `cellM` and geometry (`grid.ts:97-130`, `:187-242`) |
| Honest 1 m geometry and cell count | no | partial | partial | `get_grid_status` returns `cellM`, cells, chunks and `estMB` (`grid.ts:104-113`); the farm map is a treemap with no cells (`farm-board.tsx:118-235`) |
| Layers allocated, not just described | no | partial | partial | `liveGridSummary` reports strips, headland rows and cache (`grid.ts:126-130`); no UI renders them |
| Cell identity across zoom and layers | no | no | partial | The tool exposes strips and checksums (`grid.ts:98-130`); there is no zoom UI to cross-check |
| 1,460-tick year shown in a report | no | no | no | The tick runs each agronomy pass (`agronomy.ts:2214-2229`), but no report row compares the count with 1,460 |
| Cap warning and simplification receipt | partial | partial | partial | Cells over `WORK_ORDER_MASK_CELL_CAP` (100,000) or runs over `WORK_ORDER_MASK_RUN_CAP` (512) emit a notice (`work-orders.ts:881-913`; `scheduler/index.ts:1108-1122`), visible only in the alerts tab |
| Coverage cannot be built is not applied as full | partial | partial | partial | `coverageGridForOrder` returns null and the permille path continues (`work-orders.ts:924-970`); no UI distinguishes the paths |
| Grid evidence card | no | no | no | The run report validity rows are manifest, archive, ranking, outcome, provenance only (`validity-summary.ts:141-147`) |
| Grid status in the run view | no | partial | no | `RunDetail.tsx:160-166` shows "N records across M fields" (`runs.ts:347-368`; `protocol.ts:176-180`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No detail selector exists. `CreateSessionRequestSchema` accepts mode, participant, seed, blindSeed, observability, stance, practice, days and maxRoundsPerPhase - no `cellM` (`protocol.ts:537-552`), and `manager.create` never passes a spatial override (`manager.ts:1184-1210`), so the player cannot choose 1 m, 5 m or 10 m even though the engine supports all three (`run-config.ts:118-131`).
- The map has no cells and no zoom. `FarmBoard` lays fields out by acres (`map-layout.ts:102-115`); there is no per-field cell view to inspect, paint or address.
- The cap meter does not exist; the only cap feedback is a post-hoc notice, and the receipt never says "simplified".
- The LOD ladder is invisible except as a code alert. `decideLOD`/`enforceLOD` produce a warning (`lod.ts:71-130`) that becomes a plain `GRID_LOD_DOWNGRADE` message (`grid-tick.ts:1174-1198`).
- The tick count is not reported anywhere; the player cannot see 1,460 ticks or a shortfall per phase.
- `get_grid_status` is deep but raw: it is reachable as a specialist form in Guided Farm and through the Manual tool index (`action-catalog.ts:1249-1266`; `tool-index-dialog.tsx:39-70`) with no purpose-built visual.
- The run detail's grid count is evidence-adjacent (persisted records), not a gameplay view, and it sits in RunDetail rather than in the season report.
- No Grid evidence section exists in the season recap (`season-recap.ts:295-303`).

## Proposed UX

- **Map detail card (season setup).** Three radio cards - 1 m "sharpest, most memory", 5 m, 10 m - each showing rows x columns, total cells, chunk size, estimated memory and ticks per year, with the current default marked. A note states the cap and what happens above it.
- **Zoom readout on the field view.** "1 m - 24 x 12 cells (288)" in the map corner, with plus/minus zoom and a "fit" button; the cell under the cursor is announced by row/column.
- **Cap meter in the coverage brush.** A fill bar with the text "380 of 100,000 cells", the simplified zone marked in a hatch, and a plain sentence: "This pass is large. Above the cap, coverage is simplified to a bounded estimate."
- **Degradation banner.** "Coverage simplified to a bounded estimate. Your pass still applies, but cell-level detail is reduced." with "Split the pass" and "Show the reason".
- **Grid status drawer.** Opened from the zoom readout: layers allocated, cells, chunks, tick count this season, last tick, LOD ladder and memory estimate. Values that are unavailable say so.
- **Ruleset notice.** A short line wherever the detail is chosen: cells and zones are part of the Realism ruleset; a whole-field value is shown when they are not simulated.
- **Grid evidence card.** In the season recap: geometry, allocation, addressing, cadence (ticks vs 1,460), cap events, visibility and settlement, each pass / fail / unavailable with an evidence link.
- **Apply guard.** When coverage cannot be built, the confirm button is disabled with "Coverage unavailable - split the pass or reduce the area", never a silent full-cover apply.

Primary flow: choose map detail → open a field → read the zoom badge and cell count → paint a pass → watch the cap meter → split or accept → read the simplification receipt → open the grid drawer → check the evidence card at season end.

## Data and server needs

- Add `cellM` (and optionally `zonesEnabled`/`gridEnabled`) to `CreateSessionRequestSchema` and pass it into `createRun` as `spatial` (`protocol.ts:537-552`; `manager.ts:1184-1210`; `facade.ts:151-194`).
- Publish the grid geometry and allocation summary in `FieldObservation` or `TurnContext` rather than only through a tool (`grid.ts:97-130` already computes it).
- Add coverage fields to `WorkOrderObservation`: requested cells, cap state, simplified fraction and the fallback reason (`observe.ts:1672-1700`; `work-orders.ts:1270-1300`).
- Surface the tick count per season and per phase; `lastGridTickStats` exists (`grid-tick.ts:287`) and needs a projection.
- Extend the run detail or report with the LOD ladder and downgrade history, not just the record count (`runs.ts:347-368`).
- Add a Grid evidence section to `RunReportView`/`SeasonRecap` (`season-recap.ts:19-40`).
- Keep `spatialCellM` in the redacted provenance (`redact.ts:21-40`); it is configuration, not a seed.

## Accessibility

- Cell size and cap are written in plain units, and the cap meter carries the text "380 of 100,000", not just a bar.
- Degradation uses an icon, a label and a hatch pattern, never color alone.
- Keyboard: plus/minus zooms, arrows paint, `[` and `]` step detail; the cap warning is announced through an `aria-live` region when it appears.
- Reduced motion removes chunk pop-in; the map changes in one step, respecting `global.css:216-219`.
- The grid drawer is a definition list with tabular numbers and units (m, cells, MB, ticks).
- "Cell mask cap" is explained on first use as "the most cells one pass can remember exactly".

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into small cells and that more detail costs memory.
- **Likely misconception:** "1 m means every cell is exact no matter how big the pass." The cap meter and the simplified receipt must correct that before commit.
- **First success:** seeing the 1 m field and painting a small pass exactly.
- **Teaching order:** detail selector → cell count → small pass → cap warning → simplified receipt → evidence card.
- **Safe practice:** a practice field; a simplified pass is labelled and can be cancelled before commit.

## Usability risks

- **The player believes a simplified pass was exact** - prevention: banner, hatch and receipt all say simplified; recovery: split the pass.
- **Coverage that could not be built silently becomes full cover** - prevention: the apply action disables with "Coverage unavailable"; recovery: reduce the area.
- **Trust risk: the cap meter disagrees with the receipt** - prevention: both read the same source; recovery: the evidence card lists both numbers.

## Emotional experience and pacing

- **Before:** the excitement of precision.
- **During:** careful painting while the cap meter fills.
- **After:** satisfaction when the cells are exact; frustration when simplified - but trust, because it was visible.
- **Peak and ending:** the cap warning arriving before the pass is the peak; the ending is a season report with ticks and cap events explained. Remove the feeling of a silent downgrade.

## Juice and feedback moments

- **Detail switch** (level 1): the map sharpens from 5 m to 1 m; reduced motion: instant; sound: none.
- **Cap warning** (level 1): the meter turns amber with a text line, no shake; reduced motion: static; sound: none.
- **Simplified pass applied** (level 2): the hatch settles with a "72% worked" chip; reduced motion: static; sound: one low note.
- **Full-year tick milestone** (level 3): at 1,460 ticks a small "full year" seal; reduced motion: static seal; sound: a quiet chime.

## Open questions

- What is the right default detail for a first season?
- Should the cap be a hard limit or an automatic split?
- How much of the tick count belongs in the player's view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A 1 m field shows the expected cell count, and a cell keeps its identity after zoom and layer changes.
- [ ] The season advances the grid once per phase, and the report compares the tick count with 1,460.
- [ ] Exceeding the mask cap produces a visible, logged simplification, never null coverage shown as full.
- [ ] Coverage that cannot be built is not applied.
- [ ] Map detail is gated by ruleset with a visible reason.
- [ ] Evidence rows for geometry, allocation, cadence, cap and settlement are pass, fail or unavailable.

## Core dependencies (out of scope)

- Grid geometry, raster allocation, tick cadence and the mask cap are engine-owned (`grid.ts`, `work-orders.ts:881-970`).
- The UI displays the cap and the fallback; it never invents a coverage mask.
- Unavailable coverage is shown as unavailable, not as an estimate.
- The threaded shard fan-out lives in the bench scripts, not the engine (`pool.ts:1-12`); the UI must not imply a worker-count control exists.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No detail selector exists. `CreateSessionRequestSchema` accepts mode, participant, seed, blindSeed, observability, stance, practice, days and maxRoundsPerPhase - no `cellM` (`protocol.ts:537-552`), and `manager.create` never passes a spatial override (`manager.ts:1184-1210`), so the player cannot choose 1 m, 5 m or 10 m even though the engine supports all three (`run-config.ts:118-131`).
  - The map has no cells and no zoom. `FarmBoard` lays fields out by acres (`map-layout.ts:102-115`); there is no per-field cell view to inspect, paint or address.
  - The cap meter does not exist; the only cap feedback is a post-hoc notice, and the receipt never says "simplified".
  - The LOD ladder is invisible except as a code alert. `decideLOD`/`enforceLOD` produce a warning (`lod.ts:71-130`) that becomes a plain `GRID_LOD_DOWNGRADE` message (`grid-tick.ts:1174-1198`).
  - The tick count is not reported anywhere; the player cannot see 1,460 ticks or a shortfall per phase.
  - `get_grid_status` is deep but raw: it is reachable as a specialist form in Guided Farm and through the Manual tool index (`action-catalog.ts:1249-1266`; `tool-index-dialog.tsx:39-70`) with no purpose-built visual.
  - The run detail's grid count is evidence-adjacent (persisted records), not a gameplay view, and it sits in RunDetail rather than in the season report.
  - No Grid evidence section exists in the season recap (`season-recap.ts:295-303`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
