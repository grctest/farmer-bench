# Coverage run-cap fallback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Strongly supported on honesty, partially on interaction. The Coverage receipt in Work Orders is a current, detailed surface that names the exact cause of a simplified map - run cap or cell cap - with the cap value, states that resolution is not a fallback cause, keeps "the percentage stays exact" on every state, and shows an invariant-failure banner with "report this" (`src/_astro/src/components/game/coverage-receipt.tsx:91-130`, `:305-334`). The data is engine-published (`src/_elysia/app/src/protocol.ts:4262-4267`, `:4661-4668`). What is missing is the *interaction* shell: no detail drawer, no map-layer toggle, no actual report button, no manual inspector table in the frontend, and raw order/zone ids are printed on the receipt.

## What the prompt asks for

- Every coverage view says "full map", "percent only" or "map unavailable".
- The note names the cap that forced simplification - run count or cell count - never raster resolution.
- The progress percentage stays the exact engine value regardless of the map.
- The cell-cap path shows an honest unavailable placeholder, not a silent blank.
- The map never shows overlapping, unsorted or out-of-range coverage; a failed check is a visible report.
- A Coverage detail drawer with map state, reason chip, percentage and "What this means".
- A map-layer toggle in the field-map legend and a manual scheduler inspector with runs/cells/caps/resolution.
- A report action that keeps order id, pass and invariant result.
- The percentage unit-labelled and identical in map, band and unavailable views.
- No raw tool name, cap constant or JSON on a player surface.
- Keyboard path into the drawer and 44 px targets with no horizontal overflow at 360 px.
- A test that crossing the cell cap renders the placeholder and keeps the percentage visible.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Coverage receipt surface | yes | yes | no | `work-orders-desk.tsx:456`; `coverage-receipt.tsx:192-338` |
| Truthful detail state (full/simplified/unavailable/unknown) | yes | yes | no | `coverageMapState`, `coverage-receipt.tsx:91-130` |
| Named cap reason with value | yes | yes | no | `CoverageReasonChip`, `:132-161`; `protocol.ts:4661-4665` |
| Resolution explicitly not a cause | yes | yes | no | Caps footer, `:305-309`; `protocol.ts:4266` |
| Exact percentage on every state | yes | yes | no | "exact engine value", `:281-294`; wording in `:101`, `:108` |
| Cell-cap unavailable placeholder | yes | yes | no | `CoverageUnavailable`, `:163-185` |
| Invariant failure banner with reason | yes | yes | no | `:221-234`; `protocol.ts:4667-4668` |
| Report action for a bad map | no | no | no | Text says "report this" (`:225`) but no control |
| Coverage detail drawer | no | no | no | The receipt is always inline in Work Orders |
| Map-layer toggle | no | no | no | No layer toggle; full mask is only via `get_grid_status`, `:189-190` |
| Manual inspector table (runs/cells/caps/resolution) | partial | partial | no | Caps footer `:305-309`; no per-order runs/cells table |
| Crew/machine attribution | no | no | no | Not published on `WorkOrderView`, `protocol.ts:4623-4673` |
| Pre-creation expected detail state | no | no | no | No "will likely show percent only" in the application preview |
| Raw ids kept out of player surface | no | no | no | `orderId`/`zoneId` in monospace, `:242-246`, `:265-267` |

## Gaps

- **No drawer, no layer toggle.** The receipt is always visible inside Work Orders (`work-orders-desk.tsx:456`); clicking a note opens nothing. The prompt's drawer and map-layer control have no counterpart.
- **"Report this" is text, not a control.** The invariant banner (`coverage-receipt.tsx:221-234`) names the failed orders and says "report this", but there is no button, no confirmation and no retained pass number in a receipt.
- **No manual inspector table.** The caps footer (`:305-309`) shows `runCap`, `cellCap` and `maxCols` but not the selected order's runs, cells and resolution side by side. The full mask lives only in `get_grid_status` (`:189-190`, `:330-333`).
- **Raw ids on the receipt.** Order ids (`:242-246`) and zone ids (`:265-267`) are printed in monospace; the prompt requires plain names with ids in a disclosure.
- **No crew/machine attribution.** `CoverageReceiptRow` has no crew or machine field (`coverage-receipt.tsx:15-32`) and `WorkOrderView` publishes `machineId`/`operatorId` as raw ids only (`protocol.ts:4635-4636`).
- **No pre-commit expected detail state.** Large-order creation cannot warn "this order will likely show percent only" because no such projection is served before the pass exists.
- **Fallback notices are global, not per-order.** `WORK_ORDER_MASK_FALLBACK` notices are filtered from the whole feed (`:195-197`, `:310-327`) rather than attached to the order row they explain.
- **No "What this means" line per order.** The map-state sentence (`:298`) is a one-liner, but there is no expandable teaching explanation of why a cap simplifies a picture without changing the number.

## Proposed UX

- **Coverage detail drawer.** Keep the inline note on the order card, but make it a button that opens a read-only drawer: map state, reason chip, exact percentage with "62% worked", "What this means" paragraph, cap values and the layer toggle. Reuse `CoverageReceipt` (`coverage-receipt.tsx:192-338`) as the drawer body so there is one source of truth.
- **Layer toggle.** In the field-map legend, a two-state control "Map / Percentage band". Toggling never changes the number; the note says "Same 62% in both views". When the cell cap applies, the toggle is disabled with the visible reason "over 100,000 cells - map unavailable" and the placeholder stays.
- **Report action.** Add a real "Report bad map" button to the invariant banner. It opens a confirmation that keeps the order id, pass number and invariant result, then answers with "Reported - order 31, pass 4" in the inbox. This is a client action if the server exposes a report seam; otherwise the button records it locally and says so.
- **Manual inspector.** Replace the caps footer with a compact table: runs, run cap, cells, cell cap, cell size and the invariant result for the selected order. Resolution stays labelled "not a fallback cause".
- **Plain names.** Replace monospace ids on the receipt with "Field 4 · spray · order 31" and move ids into a details disclosure. Keep the cap values in plain words ("over 512 coverage runs").
- **Pre-commit expectation.** Where an application preview can estimate runs/cells, add "This pass is likely to show percent only" to the action dialog's preview stage (`action-dialog.tsx:506-560`), labelled as an estimate.
- **Mode variants.** Manual keeps the scheduler inspector; the AI cockpit shows the coverage note and the invariant result per advance beside the call. No new desk is required.

## Data and server needs

- `coverageCaps` (`protocol.ts:4262-4267`) and `coverageNote`/`coverageInvariants` (`:4661-4668`) already carry what the honesty copy needs; keep them and add per-order `coverageRuns` and `coverageCells` for the inspector.
- Attach the `WORK_ORDER_MASK_FALLBACK` notice to its order id rather than leaving it only in the global notice slice (`coverage-receipt.tsx:195-197`).
- Publish crew and machine labels for the pass so the drawer can name who produced the mask; ids may remain in a disclosure.
- Publish the pass number on an invariant failure so a report can keep it.
- Redaction: cap constants and raw ids are operator diagnostics; player copy uses plain words and a details disclosure.

## Accessibility

- Detail state is text plus icon; the map is never the only source of progress. The percentage has a text alternative with units ("62% worked").
- The reason chip is readable in grayscale and announced as "simplified because of the run cap" (or cell cap, or full detail).
- The inspector table is keyboard-navigable with headers, and the drawer traps focus with Escape returning to the order card.
- Reduced motion: the map swaps to the fallback instantly; no redraw animation. Sound is opt-in: none for a fallback, a soft alert only on an invariant report.
- At 360 px the reason chip and percentage band wrap under the note, the inspector table scrolls within its own container (never the page), and every control is a 44 px target. Axe must be clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows a map is a picture of worked area and a percentage is a number.
- **Likely misconception:** "The map got coarser, so my progress changed." The current note already repeats that the percentage is exact and names the cap (`coverage-receipt.tsx:101`, `:108`) - this is the surface's strongest teaching.
- **First success:** reading a simplified note and matching the percentage to the order card.
- **Teaching order:** percentage -> map -> simplified note -> reason chip -> unavailable state -> report.
- **Safe practice:** Practice mode; large orders can be inspected without risk to real progress.

## Usability risks

- **The fallback is blamed on resolution** - prevention: the reason chip names the run or cell cap; recovery: the inspector shows resolution unchanged beside the cap. Already well handled at `:305-309`.
- **The cell cap returns a silent blank** - prevention: the unavailable placeholder is mandatory; recovery: the percentage and a report action remain. Placeholder exists; report action does not.
- **A corrupt mask is drawn** - prevention: invariants gate rendering; recovery: the banner replaces the map and keeps the pass number. The banner exists but has no pass number or report button.
- **Trust risk - the percentage disagrees with the map** - prevention: the percentage is the engine value and the map is labelled a view; recovery: "Report a mismatch" keeps both.
- **A missing percentage reads as zero** - prevention: "Progress not available", never 0%; recovery: the manual inspector shows raw counts.
- **The detail toggle looks like it changes the number** - prevention: the toggle only swaps map for band at the same value; recovery: the value is identical in both views by construction.

## Emotional experience and pacing

- **Before:** curiosity about a big field.
- **During:** reassurance as the note explains the simplification in one line.
- **After:** trust in the number even without the picture.
- **Peak and ending:** the peak is the map returning when an order shrinks; the ending is a clean detail state. Remove the suspicion that the game is hiding progress.
- The existing copy already does most of this emotional work; the missing report button is the small hole that turns reassurance into a dead end.

## Juice and feedback moments

- **Fallback note appears** (level 1): the reason chip stamps onto the coverage card; reduced motion: static chip; sound: none.
- **Map returns to full detail** (level 2): the percentage band crossfades into the map at the same number; reduced motion: instant swap; sound: a soft reveal, opt-in.
- **Invariant report resolved** (level 2): the banner clears after the report; reduced motion: instant clear; sound: a quiet confirmation, opt-in.
- This is a view surface: level 0-1 by mode policy, no decorative motion over numbers.

## Open questions

- Should run and cell caps ever be visible to students, or only the reason in plain words? The receipt currently shows both cap values and plain words.
- Is a percentage band enough, or should the fallback show a coarse zone-level map?
- Who receives an invariant report - student, teacher or operator?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Crossing the run cap produces a note naming the run cap and keeps the exact percentage.
- [ ] Crossing the cell cap produces the honest placeholder, never a silent blank.
- [ ] The fallback note is resolution-independent; changing cell size alone does not trigger it.
- [ ] Coverage invariants hold after each commit and a failure is visible and reportable via a real button.
- [ ] No raw tool name, cap constant name or JSON appears on a player surface; ids live in a details disclosure.
- [ ] The percentage is unit-labelled ("62% worked") and identical in map, band and unavailable views.
- [ ] The reason chip distinguishes run cap, cell cap and full detail and never blames resolution.
- [ ] A test names fallback honesty: crossing the cell cap renders the placeholder, not an empty box, and the percentage remains visible.
- [ ] At 360 px the drawer and inspector have no horizontal overflow and controls meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns coverage encoding, the run/cell caps and the fallback note (`engine/spatial/grid-tick.ts`); the UI displays them.
- Rasterization and cell addressing are engine authority; the map renders what the engine produces. The full mask stays in `get_grid_status`.
- Invariant checking is engine/scheduler behaviour; the UI can only report its result and cannot repair a mask.
- Crew/machine attribution and a pass number on an invariant failure need projection work before a report receipt can be fully truthful.
