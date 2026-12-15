# One-metre-grid farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Grid telemetry drawer publishes cell size (requested versus allocated), geometry, chunks, LOD state, memory estimate, zone strips, checksum and the day-close receipt (`grid-telemetry.tsx:320-1086`), but there is no map-detail selector, no coverage brush with a cap meter, no tick count for the season and no in-dialog simplification receipt.

## What the prompt asks for

- Map scale made visible before the player relies on cell data: whether a grid exists, its cell size, and its ruleset gating.
- Honest geometry: a 1 m field shows the expected rows, columns and total cell count.
- Trust allocation: layers the map displays are really allocated for the field, not only described.
- Trust identity: the same cell stays the same cell across zoom, chunk layout and layer changes.
- Feel the year: a 365-day, four-phase season advances the grid 1,460 ticks and the report shows it.
- See the limit: a pass past the cell-mask cap degrades visibly, with a logged reason, rather than returning nothing or claiming full cover.
- A season report with pass, fail or unavailable for geometry, allocation, addressing, cadence, the cap and settlement.
- Season setup detail choice (1 m / 5 m / 10 m), a zoom readout, a cap meter, a "Coverage simplified" banner and a Grid evidence card.
- A cap warning before commit and a simplified receipt that says "simplified" in words.
- Split-at-the-cap as one press, with each piece counted before commit.
- Recovery for unbuildable coverage, a non-simulated season, a memory-forced downgrade and a low tick count.
- A crew that walks the simplified coverage; automation may split but the split is shown before commit.
- Accessibility: plain cell size and cap text ("380 of 256"), icon plus label plus hatch, keyboard zoom/paint, reduced motion, and a first-use definition of "cell mask cap".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cell size, cells, chunks | yes | partial | no | `grid-telemetry.tsx:381-460` table; `get_grid_status` publishes `cellM`, `lod.cells`, `lod.chunks` (`grid.ts:97-130`); type `protocol.ts:3644-3697` |
| Requested versus allocated geometry | yes | partial | no | `grid-telemetry.tsx:462-484` prints width × height, chunk cells, requested m and allocated m; source `observation.ts:4204-4300` |
| LOD state and reason | yes | partial | no | `grid-telemetry.tsx:428-439`, `485-497`; ladder caption `379`; `lodDegraded`, `lodWarning`, `lodPhase` (`protocol.ts:3655-3657`) |
| Memory estimate | yes | no | no | `grid-telemetry.tsx:1052-1060` from `estimateMB` (`protocol.ts:3692`, `observation.ts:4148-4149`) |
| Zone strips and headland | yes | partial | no | `grid-telemetry.tsx:843-959`; strips via `zoneStripsForField` (`observation.ts:4210-4260`); glossary `glossary.ts:987-1000` |
| Coverage caps | yes | no | no | `coverage-receipt.tsx:294-298`; `spatial.coverageCaps` (`protocol.ts:3787-3791`) |
| Cap fallback / simplification state | yes | no | no | `coverage-receipt.tsx:89-116`, `152-174`, `299-316`; engine notice `scheduler/index.ts:1162` |
| Map detail selector | no | no | no | No detail control exists; `cellM` appears only in grid telemetry (`grid-telemetry.tsx:41-43`) |
| Coverage brush and cap meter | no | no | no | No brush exists; spray/fertilize expose rate only (`action-fields.ts:544-562`) |
| Tick count this season / full-year seal | no | no | no | Only `lastTickPhase` and the last-close day are shown (`grid-telemetry.tsx:66-67`, `692-718`); no tick count anywhere |
| Per-cell addressing / identity | no | no | no | Values are field means and bounded ranges, never cells (`protocol.ts:3690-3696`); the day-close samples carry a cell index only (`protocol.ts:3617-3627`) |
| Split pass at the cap | no | no | no | No planning control exists in the dialog |
| In-dialog simplification receipt | partial | partial | no | The generic receipt keeps money lines and a seal (`action-dialog.tsx:883-980`); no worked percentage, chunks or cap |
| Ruleset gate explanation | no | no | no | `grid-telemetry.tsx:373` says the first Night tick creates the grid; no ruleset reason is given |
| Grid evidence card | partial | no | no | `season-recap.ts:589-756` has Grid world, checksums, LOD, parity, day close, zone strips, layers and burn threshold rows, but values are not pass/fail/unavailable per guarantee |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- There is no zoom, no brush and no 1 m map view; the only "map" is schematic field tiles (`farm-map.tsx:89-121`), so the player never sees a cell, let alone keeps its identity across zoom.
- Map detail is chosen nowhere. `requestedCellM` is displayed after the fact (`grid-telemetry.tsx:414-418`, `475-480`) but season setup offers no rung, no rows × columns, and no memory note.
- The cap is explained only after an order runs, in the Coverage receipt (`coverage-receipt.tsx:89-116`); nothing warns before commit or offers to split.
- There is no tick count, tick budget or full-year milestone; the player cannot verify the 1,460-tick claim from any surface.
- The grid drawer is a wall of tables with seven sections and no progressive disclosure (`grid-telemetry.tsx:320-1086`); a first-time player meets field ids, checksums and channel weights before any plain-language summary.
- Raw identifiers are everywhere on this surface: `fieldId` in the main table (`411-412`), zone ids in strips (`893-895`), layer names and weights (`986-1030`). The prompt's "no chunk id, layer id or raw cap field name" is not met.
- LOD downgrade is a warning list (`grid-telemetry.tsx:485-497`) but there is no "smoothed" label on any value, and the weather strip never repeats it.
- The ruleset gate is not explained: the empty state blames the Night tick, not the season ruleset (`grid-telemetry.tsx:371-374`).
- Memory is shown per field but not at the point of choosing detail, so the trade-off arrives after the choice.
- `coverage-receipt.tsx:317-323` states plainly that mask runs are a view while the percentage is exact - the right principle - but the grid drawer never carries the same reconciliation sentence for strips.

## Proposed UX

- **Map detail card in season setup:** three rungs (1 m / 5 m / 10 m), each with rows × columns, cell count, a memory estimate and a one-word trade-off ("precise", "balanced", "light"). Default to the last used, show the current rung in a badge.
- **Zoom readout on the field map:** "1 m - 24 × 12 cells · 288 cells" beside the zoom control, with plus/minus keys and a "fit field" button.
- **Coverage brush with a cap meter:** a fill bar carrying both numbers ("380 of 256"), the remaining headroom, and the simplified zone marked. At the cap, the Apply button says "simplified coverage" in words and offers "Split at the cap".
- **Simplification banner:** "Coverage simplified to a bounded estimate. Your pass still applies, but cell-level detail is reduced." with a link to split.
- **Grid status drawer:** one summary line (cell size, cells, chunks, ticks this season, last tick), then expandable sections. Keep ids inside a details disclosure.
- **Evidence card:** geometry, allocation, addressing, cadence, cap, visibility and settlement rows, each pass/fail/unavailable with a short evidence line.
- **Receipt stage:** worked percentage, chunks logged, cap, with "Split the pass" and "Close".
- **Ruleset notice:** "1 m grids are available in Realism seasons only" beside the disabled rung, with a link to season setup.

## Data and server needs

- Publish a tick count for the season (and per phase) in `SpatialView` or the field row; today only `lastTickPhase` exists (`protocol.ts:3677`).
- Publish the cap and headroom in the pre-commit preview so the cap meter is not guessed from `coverageCaps` alone.
- Publish a bounded simplification summary on the order result (worked percentage, chunks logged, cap) so the receipt is not a generic money list.
- Add a season-setup argument or route for the detail rung so the choice is real; `cellM` is currently a field geometry value read after allocation (`observation.ts:4226-4231`).
- Expose a per-cell addressing check (a stable sample cell id across rungs) or an evidence flag; today the client cannot verify identity.
- Carry the ruleset and grid-enabled reason so the UI can say "not simulated in this season" instead of "first Night tick creates it" (`grid-tick.ts:584-588`).

## Accessibility

- Cell size and cap must be plain text: the cap meter should read "380 of 256 cells", not just a bar.
- Degradation must use icon, label and hatch, never colour alone; the current LOD badge is colour plus word (`grid-telemetry.tsx:428-439`), which is acceptable but has no hatch on values.
- Keyboard: plus/minus zoom, arrows paint, and the cap warning announced when it appears; no map keyboard path exists today.
- Reduced motion removes chunk pop-in; the map changes in one step.
- At 360 px the detail card, cap meter and receipt stack without overflow; the current grid tables use `overflow-auto` (`grid-telemetry.tsx:376`), which scrolls instead of stacking.
- Axe: the tables have captions and scoped headers (`grid-telemetry.tsx:377-408`, `757-784`), but the strip table has no caption (`872-891`) and the burn table none (`577-598`).
- "Cell mask cap" needs a first-use explanation ("the most cells one pass can remember exactly"); the glossary has layer, headland and zone strip but no cap entry (`glossary.ts:982-1000`).

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into small cells and that more detail costs memory.
- **Likely misconception:** "1 m means every cell is exact no matter how big the pass." The cap meter and the simplified receipt correct that.
- **First success:** seeing the 1 m map and painting a small pass exactly.
- **Teaching order:** detail selector, cell count, small pass, cap warning, simplified receipt.
- **Safe practice:** a practice field; a simplified pass is labelled and can be cancelled before commit.

## Usability risks

- **The player believes a simplified pass was exact** - prevention: the banner, hatch and receipt all say simplified; recovery: split the pass.
- **Coverage that could not be built silently becomes full cover** - prevention: the apply action disables with "Coverage unavailable"; recovery: reduce the area.
- **Trust risk: the cap meter disagrees with the receipt** - prevention: both read the same source; recovery: the evidence card lists both numbers.
- **1 m is chosen on a huge field and detail is lost later** - prevention: a memory estimate at selection; recovery: switch detail.
- **The pass is painted before the cap is noticed** - prevention: remaining headroom is shown, not only the two numbers; recovery: "Split at the cap" keeps the drawn mask in cap-sized pieces.
- **Changing the detail rung silently rescales the mask** - prevention: preview the change with the new cell count; recovery: undo restores the previous rung and mask.

## Emotional experience and pacing

- **Before:** the excitement of precision.
- **During:** careful painting while the cap meter fills.
- **After:** satisfaction when the cells are exact; frustration when simplified - but trust, because it was visible.
- **Peak and ending:** the cap warning arriving before the pass is the peak; the ending is a season report with ticks and cap events explained. Remove the feeling of a silent downgrade.

## Juice and feedback moments

- **Detail switch** (level 1): the map sharpens from 5 m to 1 m; reduced motion: instant; sound: none.
- **Cap warning** (level 1): the meter turns amber with a text line; reduced motion: static; sound: none.
- **Simplified pass applied** (level 2): the hatch settles with a "72% worked" chip; reduced motion: static; sound: one low note.
- **Full-year tick milestone** (level 3): at 1,460 ticks a small "full year" seal; reduced motion: static; sound: a quiet chime.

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
- [ ] Map detail is a bounded, labelled choice (1 m / 5 m / 10 m) with the current rung, cell count and a remembered default; no free-text cell size.
- [ ] The deal (cells, cap, simplification, cost) is visible before Apply, and a simplified pass ends in a receipt that says "simplified" in words.
- [ ] No chunk id, layer id or raw cap field name appears on the player surface; the logged reason is a sentence with ids in a details disclosure.
- [ ] At 360 px there is no horizontal overflow, the paint controls are 44 px targets, and axe is clean with the brush open.
- [ ] A test names the behaviour: painting past the cap yields a simplified receipt whose worked percentage equals the drawn mask, never "full cover".

## Core dependencies (out of scope)

- Grid geometry, raster allocation, tick cadence and the mask cap are engine-owned (`farmbench/engine/spatial/grid.ts`, `grid-tick.ts`, `coverage.ts`).
- The UI displays the cap and the fallback; it never invents a coverage mask.
- Per-cell identity across LOD rungs is an engine addressing concern; the UI can only display a published check.
- Unavailable coverage is shown as unavailable, not as an estimate.
