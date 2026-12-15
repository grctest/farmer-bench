# Coverage map fallback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes a bounded coverage note (full, simplified, unavailable plus cap reason and value) and the Work Orders desk renders it with a reason chip, the exact percentage, an unavailable placeholder and an invariant banner, but there is no detail drawer, map-layer toggle, report action or manual inspector table.

## What the prompt asks for

- Every coverage view states "full map", "percent only" or "map unavailable".
- The note names the cap that forced the simplification - run count or cell count - never the raster resolution.
- The progress percentage stays the exact engine value whatever the map does.
- The cell-cap path shows an honest unavailable state, not a silent blank.
- The map never draws overlapping, unsorted or out-of-range coverage; a failed invariant is a visible report, not a broken drawing.
- A Coverage detail drawer on the work-order card with map state, reason chip, percentage and a "What this means" line, plus a field-map legend note.
- A manual inspector with run count, cell count, caps and resolution side by side.
- A report action that keeps the order id, pass and invariant result.
- The student learns that a simplified picture is not a wrong number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Detail state in plain words | yes | partial | partial | `coverageMapState` (`coverage-receipt.tsx:89-116`) reads the published note (`protocol.ts:4142-4146`) |
| Named cap cause, never resolution | yes | partial | partial | `CoverageReasonChip` names run cap or cell cap (`coverage-receipt.tsx:118-150`); `workOrderCoverageNote` maps the engine detail (`work-orders.ts:1438-1464`) |
| Exact percentage always shown | yes | partial | partial | "62% worked · exact" beside the bar (`coverage-receipt.tsx:270-283`); `progressPct` comes from the engine (`protocol.ts:4110`) |
| Cell-cap honest placeholder | yes | partial | partial | `CoverageUnavailable` explains the cap and keeps the percentage (`coverage-receipt.tsx:152-174`); state at `:100-107` |
| Invariant failure visible | yes | partial | partial | Banner replaces the map and keeps the order id (`coverage-receipt.tsx:210-223`); result fields at `protocol.ts:4148-4149` |
| Report action | no | no | no | No button or tool in `coverage-receipt.tsx`; the banner says "report this" without a verb (`:214-215`) |
| Detail drawer and map-layer toggle | no | no | no | The receipt is inline in the Work Orders card; no drawer or field-map legend exists |
| Counts inspector (runs, cells, caps, resolution) | partial | partial | partial | Caps line from `spatial.coverageCaps` (`coverage-receipt.tsx:294-298`; `protocol.ts:3786-3791`); runs per order (`protocol.ts:4139-4140`); no cells or cell size |
| Fallback notice | yes | partial | partial | Notices filtered by `WORK_ORDER_MASK_FALLBACK` (`coverage-receipt.tsx:184-186,299-316`; engine `index.ts:1163`) |
| Expected detail state when creating a large order | no | no | no | No preview in the order dialog; the note only appears after the order runs |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The invariant banner asks the player to report a failure (`coverage-receipt.tsx:214-215`) but there is no report verb, no preserved pass number and no inbox entry, so the one action the prompt treats as recovery is missing.
- There is no detail drawer and no field-map legend toggle; the note, chip, band and placeholder are all crammed into the Work Orders card.
- `WorkOrderView` carries `coverageRuns` and the bounded note but no cell count or cell size (`protocol.ts:4139-4146`), so a manual inspector table cannot be built from the turn context even though the engine knows both.
- The caps line ends "Cell size (resolution) is not a fallback cause - only the run or cell cap is" (`coverage-receipt.tsx:297`), while the reason chip can show "cell size unsupported" (`:143-145`) and `coverageMapState` says "this order uses a cell size the mask does not support" (`:104-105`). Two adjacent statements disagree about resolution, which is exactly the blame confusion the prompt warns against.
- Rows are only built for orders with zone progress or worked acres (`coverage-receipt.tsx:49`), so a simplified or failed mask on an order without zone slices never appears in the receipt.
- The fallback notice block lists raw notice messages (`:310-314`) rather than a per-order line with the cap that was crossed.
- There is no "What this means" teaching line beyond the technical note, and no link from the note to the grid status view where the mask actually lives.

## Proposed UX

- **Coverage detail drawer on the order card.** Header "Coverage - {operation} on {field}", a state line ("Full map" / "Percent only" / "Map unavailable"), the reason chip, a percentage band with "62% worked - exact", a "What this means" paragraph, and a footer with "Report a problem" and "Open grid status".
- **Reason chip vocabulary.** "Full detail", "Run cap - 512 runs", "Cell cap - 100,000 cells", "Cell size not supported". The last one is worded as a mask limitation, never as "low resolution", and the caps line is scoped to "a run or cell cap never blames resolution".
- **Field map legend note.** "Showing percent only - over 512 coverage runs" with a Map / Percent toggle that swaps the picture at the same number and says so.
- **Manual inspector.** A table of order, runs, cells, run cap, cell cap and cell size, keyboard-navigable with headers; raw counts appear only here.
- **Unavailable placeholder.** A bordered card, never an empty box: "The detailed map can't be drawn for this order. It covers more than 100,000 cells. Progress 62% is exact and the order keeps working."
- **Invariant report.** "Report" opens a small form pre-filled with order id, pass and the invariant error; the receipt answers "Reported - order #31, pass 4" and the banner stays until the report exists.
- **Order preview.** When a large order is drafted, the dialog says "This order will likely show percent only" as an estimate, so the fallback is anticipated.
- Primary flow: read the percentage -> read the map state -> open the drawer for the reason -> plan around the number -> optionally report.

## Data and server needs

- Add `coverageCells` and `cellM` (plus `maskDetail`) to `WorkOrderView` (`protocol.ts:4140-4146`) from the engine's persisted coverage state; keep the note bounded.
- Carry a `pass`/tick number on the invariant result so a report can identify the advance that failed.
- Add a report path - a tool (`report_coverage_map`) or an inbox entry route that stores order id, pass and invariant error; without a server route the drawer can only file a local journal entry and must say so.
- Keep `spatial.coverageCaps` (`protocol.ts:3786-3791`) as the single cap source and add `cellSizeSupported` per order rather than letting the UI infer it.
- The engine remains the authority for encoding, caps, fallback state and invariants (`work-orders.ts:900-919,1427-1464,1466+`); the UI never recomputes the percentage.

## Accessibility

- Detail state is text plus icon; the map is never the only source of progress.
- The percentage has a text alternative with units ("62% worked"); the reason chip is readable in grayscale because it carries words, not just colour.
- The inspector table has real headers and is keyboard-navigable; long rows scroll inside their own container at 360 px.
- Drawer keyboard path: Enter on the coverage note opens it, Tab reaches chip, toggle and report, Escape closes and returns focus to the order card.
- Reduced motion: the map swaps to the band instantly; no redraw animation.
- Sound is opt-in: none for fallback, a soft alert only on an invariant report.

## Player mental model and learnability

- **Prerequisites:** the student knows a map is a picture of worked area and a percentage is a number.
- **Likely misconception:** "The map got coarser, so my progress changed." The note repeats that the percentage is exact and names the cap.
- **First success:** reading a simplified note and matching the percentage to the order card.
- **Teaching order:** percentage -> map -> simplified note -> reason chip -> unavailable state -> report.
- **Safe practice:** Practice mode; large orders can be inspected without risk to real progress.

## Usability risks

- **The fallback is blamed on resolution** - prevention: the chip names the run or cell cap and the caps line is scoped accordingly; recovery: the inspector shows the cell size unchanged beside the cap that tripped.
- **The cell cap returns a silent blank** - prevention: the unavailable placeholder is mandatory; recovery: the percentage and the report action remain.
- **A corrupt mask is drawn** - prevention: invariants gate rendering; recovery: the banner replaces the map and keeps the order id and pass.
- **Trust risk - the percentage disagrees with the map** - prevention: the percentage is the engine value and the map is labelled a view; recovery: "Report a mismatch" keeps both values.
- **A missing percentage reads as zero** - prevention: "Progress not available", never 0%, with the placeholder explaining the cap; recovery: the inspector shows the raw counts.
- **The layer toggle looks like it changes the number** - prevention: the note says the value is identical in both views; recovery: the value is the same by construction.

## Emotional experience and pacing

- **Before:** curiosity about a big field.
- **During:** reassurance as one line explains the simplification.
- **After:** trust in the number even without the picture.
- **Peak and ending:** the peak is the map returning when an order shrinks; the ending is a clean detail state. Remove the suspicion that the game is hiding progress.

## Juice and feedback moments

- **Fallback note appears** (level 1): the reason chip stamps onto the coverage card; reduced motion: static chip; sound: none.
- **Map returns to full detail** (level 2): the percentage band crossfades into the map at the same number; reduced motion: instant swap; sound: a soft reveal, opt-in.
- **Invariant report resolved** (level 2): the banner clears after the report; reduced motion: instant clear; sound: a quiet confirmation, opt-in.

## Open questions

- Should the run and cell caps ever be visible to students, or only the reason in plain words?
- Is a percentage band enough, or should the fallback show a coarse zone-level map?
- Who receives an invariant report - the student, the teacher, or the operator?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Crossing the run cap produces a note that names the run cap and keeps the exact percentage.
- [ ] Crossing the cell cap produces an honest unavailable state, never a silent blank.
- [ ] The fallback note is resolution-independent, and the copy never blames resolution for a run or cell cap.
- [ ] Coverage invariants hold after each commit, and a failure is visible and reportable.
- [ ] No raw tool name, cap constant name or JSON appears on a player surface; caps read in plain words with raw counts only in the inspector.
- [ ] The percentage is unit-labelled and identical whether the map, the band or the placeholder is shown.
- [ ] The reason chip distinguishes run cap, cell cap, full detail and unsupported cell size.

## Core dependencies (out of scope)

- The engine owns coverage encoding, the run and cell caps and the fallback note (`work-orders.ts:900-919,1427-1464`); the UI displays them.
- Rasterization and cell addressing are engine authority; the map renders what the engine produces.
- Invariant checking is engine/scheduler behaviour (`work-orders.ts:1466+`); the UI can only report its result.
