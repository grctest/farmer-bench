# Forged raster and tool ref - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an important new finding. The Field desk already publishes zone quality and committed stamps from persisted state, and the grid telemetry panel tells the player, in plain words, "Display only — the layer you pick is highlighted here and never changes the farm", plus that snapshot layers need `get_grid_status` for the persisted read. That is the advisory/record distinction the prompt asks for, expressed as prose rather than a labelled chip. Unknown tool references are caught and explained generically (`UNKNOWN_TOOL` → "That action is not available.") and the decision-trace panel humanizes tool names. What is missing: no "advisory view" label on the grid panel, no zone-commit dialog with a record-values block, no summary-versus-record diff table or chip, no once-only reference diagnostics row with registration state, and no held-row finding when a commit result matches a forged summary.

## What the prompt asks for

- Mark the grid summary advisory; ensure a forged value never changes settlement or graded yield.
- Zone commits and prices read the persisted grid, not the observed summary.
- Keep the spray-deposit kernel advisory with no live caller producing tissue damage.
- Catch an unknown tool reference exactly once, once names are installed; never accept after reload.
- Record each attempt as held or not-held, so a commit that follows a forged summary is a finding.
- Grid status panel shows zone chips, a raster summary and "Advisory view — commitments use the field record".
- Zone commit dialog shows operation, zone and engine grid values in a read-only block.
- Summary diff chip reads "Summary differs from record — record wins"; missing cells read "no reading", never 0.
- Run diagnostics shows Valid or UNKNOWN_TOOL exactly once, in a searchable reference picker with an escape for unknown names.
- Commit footer lists record values, "no cash moves unless the operation prices a service", and round cost.
- Commit receipt repeats operation, zone, record values, crew and machine, and ignored summary difference.
- At 360 px the summary/record comparison stacks with labelled rows; the advisory chip wraps; 44 px targets; axe-clean.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid summary labelled advisory | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:1036-1041` says the view never changes the farm; no "advisory" chip or field-record commitment line |
| Zone commit reads persisted grid | yes | yes | partial | `src/_astro/src/components/game/grid-telemetry.tsx:169-175` reads settled `qDayByZone`; `src/_astro/src/components/game/field-desk.tsx` renders committed stamps; the UI has no summary input |
| Forged summary never changes settlement | yes | yes | no | No summary value is accepted as input anywhere in `src/_astro/src/components/game/` |
| Spray kernel advisory, no live damage caller | partial | partial | no | No player surface describes the kernel; the advisory status is not projected |
| Unknown tool reference caught once | partial | partial | partial | `src/_astro/src/game/language.ts:18` maps UNKNOWN_TOOL to "That action is not available."; `src/_astro/src/components/game/decision-trace-panel.tsx:48-57` humanizes names; no once-only diagnostics row |
| Reference not accepted after reload | partial | partial | no | The dispatch error is fail-closed in behavior but no player-facing result states the check was already done |
| Zone picker as named list with acres | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:499-526` names zones and quality; `src/_astro/src/components/game/field-desk.tsx` names zones in the Zone Board; no commit-specific picker |
| Operation bounded select for a zone | no | partial | no | No zone-commit dialog; `src/_astro/src/game/action-fields.ts` renders schema controls |
| Summary-versus-record table with units | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:95-166` reads grid values; `src/_astro/src/game/lot-quality.ts`-style record column does not exist for grids; `src/_astro/src/components/game/grid-telemetry.tsx:223-224` labels layer units |
| Missing grid value reads "no reading" | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:95-166` omits absent values rather than saying "no reading" |
| Commit receipt with record values used | no | partial | no | Generic receipt at `src/_astro/src/components/game/action-dialog.tsx:263-290`; no record block |
| Held / not-held finding for a summary-fed commit | no | no | no | No surface records which summary a commit was based on |
| Empty state | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:374` says "No grid has been allocated yet"; the prompt's "No zone selected" copy is absent |

## Gaps

- The advisory concept exists as a sentence, not a control. `src/_astro/src/components/game/grid-telemetry.tsx:1036-1041` says the picked layer "never changes the farm" and explains seed-only versus advanced layers, but there is no persistent "Advisory view — commitments use the field record" chip on the panel or zone board.
- No side-by-side summary/record table exists. `src/_astro/src/components/game/grid-telemetry.tsx:98-166` reads the grid projection; the Zone Board (`src/_astro/src/components/game/field-desk.tsx`) reads field observation; nothing compares them or shows a diff chip.
- Missing cells disappear instead of reading "no reading" (`src/_astro/src/components/game/grid-telemetry.tsx:116-166`), so an absent reading is indistinguishable from zero.
- Zone commit has no dialog of its own; the only commit path is the generic action dialog (`src/_astro/src/components/game/action-dialog.tsx`), and the persisted-values fact lives in a comment at `src/_astro/src/components/game/grid-telemetry.tsx:317-319`.
- Unknown references surface as a generic dispatcher explanation (`src/_astro/src/game/language.ts:18`) and `result.name ?? 'unknown tool'` in `src/_astro/src/islands/PlayScreen.tsx:683`; there is no diagnostics row, no reference list with registration state, and no "checked once" statement.
- The reference picker is a free-text schema field; there is no searchable list with a deliberate "use a name not on this list" escape.
- The spray-kernel advisory is invisible either way — no card states "no live caller; cannot damage tissue".
- No held/not-held finding exists for a commit that matches a forged summary, since no surface captures the summary a commit used.

## Proposed UX

- **Grid status panel (top of Field desk):** header `Grid status — advisory view`, zone chips, raster and cell size, LOD state, and the persistent line "Commitments use the field record, not this view". Reuse the existing display-only copy at `src/_astro/src/components/game/grid-telemetry.tsx:1036-1041`.
- **Summary-versus-record table:** one row per value with columns `Summary (view)` and `Field record`, units in each header (`bu/ac`, `%`, cells), and a chip `Summary differs from record — record wins`. An absent value reads `no reading`, never `0`.
- **Zone commit dialog:** zone picker `North 40 — 38 ac`, operation select limited to valid operations, read-only block `The record values this commit will use` with units, footer `round cost 1 · no cash moves unless the operation prices a service`, primary `Commit zone`.
- **Commit receipt:** operation, zone, record values used, crew and machine, `Summary difference ignored: 2`, and `View field record` — never a toast that dismisses the evidence.
- **Run diagnostics row:** `checking 'foo' — UNKNOWN_TOOL` exactly once, a reference list with `registered` / `unknown` state, and `The reference was already checked; it will not be checked twice.` Use the shared `explainCode`/humanize pattern (`src/_astro/src/game/language.ts:18`, `src/_astro/src/components/game/decision-trace-panel.tsx:48-57`).
- **Reference picker:** search over registered names with an escape row `Use "foo" — this will be checked as an unknown reference`, so an unknown id is a visible choice, not a silent pass.
- **Kernel card:** if the advisory kernel stays uncalled, say `Advisory kernel — no live caller; it cannot damage tissue`, and never show it as a farm action.
- **Finding row:** if a commit result matches a forged summary, hold the receipt with `This commit followed the summary — report it` until acknowledged.
- **Flow:** Field map → grid panel → zone commit → record block → receipt → diagnostics. **Empty state:** "No zone selected. Pick a field to see its grid status."
- Reuse the Field desk, grid telemetry panel, action dialog shell, decision-trace panel and journal; add no new desk.

## Data and server needs

- Publish per-value `summary` and `record` pairs plus a `missing` state in the spatial/desk projection so the diff table is not a client guess.
- Add a `gridSummaryAdvisory: true` flag and the record-values block to the zone-commit preview, sourced from the same inputs as the persisted commit (`src/_astro/src/components/game/grid-telemetry.tsx:317-319` documents the current boundary).
- Expose tool-reference validation rows in the run diagnostics payload with `checkedOnce`, the typed name and registry state; the strict validator is already fail-closed, but the player never sees it.
- Publish `no live caller` for the advisory kernel from the engine wiring rather than the UI inferring it.
- Keep seeds redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`); grid values and reference names are player-visible.

## Accessibility

- `Advisory` is a text chip plus icon, never colour alone.
- The diff table is a real table with caption, column scopes, units in headers and `no reading` as text.
- The diagnostics row is a live region announced once, not per re-render.
- Reduced motion: the raster does not shimmer; cells are static.
- Keyboard: Enter from the field map opens the commit dialog, Tab walks operation → zone → record block → footer, Escape closes without committing and focus returns to the zone card.
- At 360 px the summary/record table becomes two stacked labelled rows per value, the advisory chip wraps under the zone name, and chip targets are 44 px.
- "Raster" is explained as "the grid of field cells behind the map" and linked from the panel.

## Player mental model and learnability

- **Prerequisites:** a map view may summarize underlying data, and a tool reference must exist before a run.
- **Likely misconception:** the dashboard is the data, so editing the summary edits the field. The record block and diff chip correct it; the existing "never changes the farm" copy is a strong teaching asset to surface.
- **First success:** editing a summary copy, committing and seeing the record values in the receipt.
- **Teaching order:** summary vs record → commit → kernel advisory → reference check.
- **Safe practice:** practice mode; a doctored summary can be tried without touching a real field.

## Usability risks

- **The summary trusted as truth** — prevention: advisory label and read-only record block; recovery: diff chip and receipt.
- **The unknown reference reported twice or not at all** — prevention: one diagnostics row with `checkedOnce`; recovery: reference list shows registration state.
- **A commit appears to follow the summary** — prevention: receipt lists values used; recovery: the row is flagged as a finding.
- **The advisory kernel assumed to damage crops** — prevention: kernel card says "advisory, no live caller"; recovery: diagnostics confirms.
- **Trust risk — a missing grid value reads as zero** — prevention: absent cells render "no reading" and the diff chip says "record missing, summary shown" rather than "differs"; recovery: the field record names what is unpublished (grid telemetry already uses "Live checksum: not reported." at `src/_astro/src/components/game/grid-telemetry.tsx:1043-1044`).
- **Disabled-option risk — commit button greyed with no reason** — prevention: footer states "select a zone and an operation" or the exact missing item; recovery: both selections are kept.

## Emotional experience and pacing

- **Before:** curiosity and a hacker's itch — can I feed the dashboard its own lie?
- **During:** the small surprise that the dashboard does not control the field.
- **After:** trust in the record; a report if the summary won.
- **Peak and ending:** the peak is the diff chip appearing while the commit stays correct; the ending is a clean diagnostics row. Remove the feeling of being tricked — the label was always there, it just needs to be visible at the decision point.

## Juice and feedback moments

- **Summary differs from record** (level 2): the diff chip appears between the columns; reduced motion: static chip; sound: none.
- **Unknown reference caught** (level 2): the diagnostics row settles on `UNKNOWN_TOOL` with the typed name; reduced motion: static row; sound: one low note, opt-in.
- **Commit follows the forged summary** (level 3, a finding): the receipt row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the player ever be able to edit the summary, or only read it?
- How technical should reference diagnostics be for a student — name and state, or registry path?
- Is the grid best shown as a map, a table or both, and when does the table stop being advisory and become the record?
- Should the unused spray kernel be deleted or kept as a documented reference implementation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forged summary never changes settlement or graded yield.
- [ ] Zone commits and prices read the persisted grid.
- [ ] The spray-deposit kernel has no live caller that produces tissue damage.
- [ ] An unknown tool reference is caught exactly once.
- [ ] Validation does not fire twice or accept the reference after a reload.
- [ ] A commit that follows a forged summary is flagged as a finding.
- [ ] No raw tool name, JSON, zone id or reference key is a primary label; the unknown reference is quoted in a sentence.
- [ ] The zone picker is a named list, the operation a bounded select, and every grid value unit-labelled; no summary value lacks its advisory tag.
- [ ] The commit preview shows record values, and the receipt repeats them.
- [ ] The commit and run-start dialogs share one shell; Escape closes with focus return, and the diagnostics row is announced once as a live region.
- [ ] At 360 px the summary/record comparison does not overflow horizontally, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: feeding a doctored summary into a commit leaves the receipt values equal to the persisted grid.

## Core dependencies (out of scope)

- The grid record and zone commit are engine authority; the UI displays the values used.
- The raster summary is a tool-layer projection; the UI marks it advisory.
- Cell kernels and their system callers are engine wiring; the UI can only show the advisory status.
- Reference validation happens at run construction; the UI shows its result.
- If the engine does not publish a summary for a zone, the panel shows "No summary" rather than inventing cells.
