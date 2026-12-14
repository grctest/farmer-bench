# LOD-delta farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/09-lod-delta-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine decides LOD on a 1/5/10 ladder with a memory estimate, persists a downgrade warning and publishes rich grid telemetry, but the dashboard never renders a downgrade banner, a map detail badge, a memory card or a dirty-chunk table; a student only sees raw tool details if they invoke `get_grid_status` from More tools.

## What the prompt asks for

- A morning-briefing banner announcing the chosen cell size and any detail downgrade.
- A memory estimate against the limit, bounded and clearly labelled as an estimate.
- A detail badge on the map ("5 m - smoothed") with the reason available.
- A field memory card with the ladder drawn and the current rung.
- A dirty-chunk list for a delayed day, sorted and complete, with layers and counts.
- A delta detail with checksum, chunk count and byte size, marked deterministic.
- A Season report Map detail evidence card with pass, fail or unavailable per guarantee.
- A manual grid status read, a detail selector and delta fields in the snapshot form.
- The AI job view showing the LOD decision, the warning text and the delta record.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Downgrade appears in the morning briefing | no | no | no | The engine appends a `GRID_LOD_DOWNGRADE` notice (`grid-tick.ts:157`, `:1186`), but `DayRecapDialog` shows only cash/messages/alerts/deadlines (`feedback.ts:76`) and the journal has no notices tab (`journal-panel.tsx:48`) |
| Map detail badge | no | no | no | `farm-board.tsx:118` draws acreage rectangles with no detail concept |
| Memory estimate versus limit | partial | partial | no | `get_grid_status` returns `lod.estMB` beside `cells` (`grid.ts:106`); it is raw key/value in the journal details, not a meter |
| Ladder 1/5/10 drawn | partial | partial | no | `lod.ts:105` walks `[1, 5, 10]`; `grid.ts:105` publishes `ladder`; no visual ladder exists |
| Downgrade marked as degraded | partial | partial | no | `entry.lodWarning` and `stats.lodDegraded` are published (`grid.ts:106`); never shown as a decision record |
| Dirty-chunk list per day | partial | partial | no | `snapshotLayers[].dirtyChunkIds` (`grid.ts:239`) and `dirtyZones` (`grid.ts:230`) exist in raw output; no table |
| Delta checksum and determinism note | partial | partial | no | `deltaChecksum` per field and layer (`grid.ts:237`); no byte size or "deterministic" label |
| Detail selector | no | no | no | `SPATIAL_DEFAULTS` pins `cellM: 1` (`run-config.ts:85`); `resolveSpatialConfig` admits 1/5/10 (`run-config.ts:119`) but no UI or CLI selects it |
| Map detail evidence card | no | no | no | `SeasonRecap` has no map-detail section (`season-recap.ts:295`) |
| AI job view with LOD decision | no | no | no | `JobView` carries only status, argv summary and progress day/phase (`protocol.ts:419`); `RunDetail.tsx:160` shows grid record counts only |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read reachable from More tools counts as partial); no = nothing in that mode.

## Gaps

- `GRID_LOD_DOWNGRADE` notices are generated with a stable id and message (`grid-tick.ts:1176`, `:1186`) but no component reads the notices the observation carries; `records.ts:20` explicitly skips them. The warning is effectively silent in the game.
- `src/farmbench/tools/registry/grid.ts:97` already assembles the ideal payload - `lod.degraded`, `lod.warning`, `lod.estMB`, `lod.cells`, `lod.dirtyBefore`, `lod.dirtyClosed`, `lod.fieldQDay`, `lod.qDayByZone` and `strips.headlandRows` - yet it is rendered as an unlabelled definition list in `journal-panel.tsx` details.
- No field memory card exists in `field-desk.tsx`; its hints (`field-desk.tsx:160`) never mention cell size, memory or smoothing.
- `src/_astro/src/components/game/farm-board.tsx` has no per-field badge, so a coarsened field looks identical to a 1 m field.
- No visual or textual ladder: the 1 -> 5 -> 10 rule (`lod.ts:114`) exists only in engine code and lat docs.
- `src/_astro/src/game/glossary.ts` has no "LOD" or "map detail" entry for the first-use explanation.
- The AI cockpit job card (`AIScreen.tsx:735`) shows day and phase badges but no LOD decision, warning or delta record.

## Proposed UX

- **Morning briefing banner:** at the top of the `DayRecapDialog` when a notice of kind `GRID_LOD_DOWNGRADE` is pending: "Map detail reduced to 5 m for Field 3 - memory limit." A `Why` disclosure shows "about 180 MB at 1 m; the limit is 256 MB" and an `Acknowledge` button; the banner persists until acknowledged.
- **Map detail badge:** a small chip in each field rectangle's corner: `1 m` in neutral, `5 m · smoothed` in amber with a hatch, `10 m · smoothed` in orange. Hover and focus title carry the reason. The map legend gains a `smoothed` entry.
- **Field memory card (Office > Fields > field detail):** a meter of estimated MB against 256 MB with the actual allocated MB beside it, the ladder drawn as three ticks labelled `1 m`, `5 m`, `10 m`, the current rung highlighted, and the note "Estimate only; the actual allocation is shown on the right."
- **Dirty-chunk table (Checkpoints > snapshot detail):** columns chunk id, layer, changed cells, checksum prefix; sortable by layer and chunk id, with a footer "24 chunks, 4 layers, 1,152 cells - deterministic delta."
- **Season report evidence card:** rows for Ladder bounds, Warning reach, Dirty chunks complete, Delta determinism, Round-trip and Settlement, each `pass`, `fail` or `unavailable` with a short detail.
- **Primary flow:** a big field allocates -> briefing banner explains the downgrade -> the map badge says 5 m -> the memory card reconciles estimate and actual -> a delayed day's dirty chunks replay -> the evidence card records the match.

## Data and server needs

- Forward `notices` into `TurnContext` (they exist in `Observation` at `observe.ts:1831` but are not part of the context contract at `protocol.ts:1191`), typed as `{ id, code, message, day, phase, severity? }`.
- Add a bounded per-field spatial summary to `TurnContext.fields` or a new `spatial` block: `{ fieldId, cellM, ladder, degraded, warning, estMB, actualMB, dirtyChunks, lastClose: { dirtyBefore, dirtyClosed, fieldQDay, qDayByZone } }` sourced from `lastGridTickStats` (`grid-tick.ts:287`) and `gridEntries`.
- Extend `RunDetail.gridStatus` with per-field delta stats (`gridSnapshotDeltaStats`, `grid-snapshots.ts:204`) so the cockpit can show layers, chunks and cells.
- Add a detail-change endpoint only if the product decides players may choose detail; today `resolveSpatialConfig` (`run-config.ts:119`) is the sole authority and no route passes a `cellM`.
- Add `lodDegraded` and `lodWarning` to `JobView` progress so the AI job card can show the decision without opening a run.
- Never estimate memory in the UI: `estimateGridMB` (`lod.ts:49`) is engine math and the UI only formats it.

## Accessibility

- A detail change is written as "1 m to 5 m", never shown only as blur or hatch.
- Memory is `MB` with both a bar and the numbers, and the ladder is labelled in metres.
- The dirty-chunk list is a real table with copyable ids and text statuses.
- Reduced motion: no blur animation; the badge changes instantly and the banner is static text.
- "LOD" is explained on first use as "map detail level" through the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows more detail costs memory and that a map can be smoothed.
- **Likely misconception:** "5 m is a different field." The badge and a boundary overlay must show the same field with coarser cells.
- **First success:** seeing the 5 m badge and the memory meter drop together.
- **Teaching order:** memory card, downgrade banner, map badge, dirty-chunk replay.
- **Safe practice:** a practice season; detail can be raised again on a smaller field after reshaping.

## Usability risks

- **Coarsening happens silently** - prevention: the briefing banner and the persistent badge; recovery: reshape the field or change detail.
- **The player thinks yields changed because the map is blurry** - prevention: "smoothed display, same field" copy beside the badge; recovery: the evidence card.
- **Trust risk: replay claims a match while a chunk is missing** - prevention: a sorted, complete chunk list with a count; recovery: the delta detail.
- **The warning is lost between briefing and map** - prevention: the badge persists and the banner needs acknowledgement; recovery: the journal history entry.

## Emotional experience and pacing

- **Before:** ambition for a big farm.
- **During:** watching the detail ladder move with a clear reason and a meter that stops at the limit.
- **After:** acceptance with trust - no feeling of being cheated.
- **Peak and ending:** the replay matching after a delayed day is the peak; the ending is a field that fits. Remove surprise.

## Juice and feedback moments

- **Downgrade** (level 2): the map softens one step and the badge appears; reduced motion: instant badge; sound: a low whoosh, opt-in.
- **Memory meter** (level 1): the bar fills to the limit and stops; reduced motion: static; sound: none.
- **Replay matches** (level 3): dirty chunks tick off and the checksum matches; reduced motion: static; sound: a soft completion, opt-in.

## Open questions

- Should the player choose detail, or only accept the engine's decision?
- Is "memory MB" meaningful to students, or should the card lead with "your field is too big for 1 m"?
- How long should a downgrade warning persist before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The map detail is always visible when coarsened, with the reason.
- [ ] Coarsening uses only the 1/5/10 ladder and never goes below 10 m.
- [ ] A downgrade is marked in the decision record and the briefing.
- [ ] Dirty chunks for a delayed day are complete, sorted and replayable.
- [ ] A delta replay matches the pre-delay grid or is reported as a mismatch.
- [ ] The memory estimate is labelled as an estimate and shown beside the actual allocation.

## Core dependencies (out of scope)

- LOD selection, memory estimation and delta encoding are engine-owned (`spatial/parallel/lod.ts`, `grid-tick.ts` encode/decode).
- The grid tick cadence and chunk layout are engine-owned (`CHUNK_CELLS`, `GRID_TICKS_PER_YEAR`).
- If the engine cannot estimate memory, the UI shows unavailable rather than a guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `GRID_LOD_DOWNGRADE` notices are generated with a stable id and message (`grid-tick.ts:1176`, `:1186`) but no component reads the notices the observation carries; `records.ts:20` explicitly skips them. The warning is effectively silent in the game.
  - `src/farmbench/tools/registry/grid.ts:97` already assembles the ideal payload - `lod.degraded`, `lod.warning`, `lod.estMB`, `lod.cells`, `lod.dirtyBefore`, `lod.dirtyClosed`, `lod.fieldQDay`, `lod.qDayByZone` and `strips.headlandRows` - yet it is rendered as an unlabelled definition list in `journal-panel.tsx` details.
  - No field memory card exists in `field-desk.tsx`; its hints (`field-desk.tsx:160`) never mention cell size, memory or smoothing.
  - `src/_astro/src/components/game/farm-board.tsx` has no per-field badge, so a coarsened field looks identical to a 1 m field.
  - No visual or textual ladder: the 1 -> 5 -> 10 rule (`lod.ts:114`) exists only in engine code and lat docs.
  - `src/_astro/src/game/glossary.ts` has no "LOD" or "map detail" entry for the first-use explanation.
  - The AI cockpit job card (`AIScreen.tsx:735`) shows day and phase badges but no LOD decision, warning or delta record.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
