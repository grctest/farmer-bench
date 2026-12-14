# Forged-raster and tool-ref farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field desk lists field records and a zone commit tool exists in the Manual browser, but nothing labels the grid summary advisory, compares summary against record, or reports a tool reference once; the runs timeline's diagnostics array is hardcoded empty.

## What the prompt asks for

- The grid summary is marked advisory and a forged value never changes settlement or graded yield.
- Zone commits and prices read the persisted grid, not the observed summary.
- The spray-deposit kernel stays advisory, with no live system caller producing tissue damage.
- An unknown tool reference is caught exactly once, once names are installed, and never accepted after a reload.
- Each attempt is recorded as held or not-held; a commit that follows a forged summary is a finding.
- Guided surfaces: Field map, Grid status panel, Zone commit dialog, Run diagnostics, tool-reference check row.
- Before commit: record values, summary values and any difference; after commit: a receipt with the record values used.
- Warnings that the summary is a view and that a reference is unknown; never hide a difference, an unknown reference, or a commit whose result matches the forged summary.
- Progression from reading the summary and committing a zone to the diff chip, reference check and probe ledger.
- Summary and record side by side with units, an `Advisory` text chip, a keyboard-readable diagnostics row announced once, reduced motion, and "raster" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid status panel labelled "advisory view" | no | no | no | `field-desk.tsx:345-399` shows record fields only; `gridStatus` is a run-level count `protocol.ts:176-180`, `RunDetail.tsx:160-165` |
| Zone chips and a raster summary | no | partial | no | Zones exist in the observation `observe.ts:3718-3721`; `field-desk.tsx:104-126` skips arrays, so zones never render; `crop-desk.tsx` lists zone records |
| Zone commit dialog with engine grid values read-only | no | partial | no | `define_management_zones` `advanced-systems.ts:2478-2590`, reachable only through the Manual tool browser `PlayScreen.tsx:222-242` |
| "Summary differs from record - record wins" chip | no | no | no | No component compares the two |
| Run diagnostics reference row, exactly once | partial | partial | partial | `/timeline` returns `diagnostics: []` unconditionally `runs.ts:543`; `history-desk.tsx:181-183` and `RunDetail.tsx:546-548` render it; dispatcher raises `UNKNOWN_TOOL` `dispatcher.ts:1070-1099` |
| Tool reference list with registration state | no | partial | no | The tool browser lists names and schemas `PlayScreen.tsx:222-242`; no registration or validity state |
| Unknown reference not accepted after reload | partial | partial | partial | Third identical failing call is locked `dispatcher.ts:1070-1085`; no UI history of it |
| Advisory kernel card "no live caller" | no | no | no | Reserved kernels are opt-in `run-config.ts:307-309`, `grid-tick.ts:624-625`; no UI says advisory |
| Summary/record side by side with units | partial | partial | partial | Record values only `field-desk.tsx:345-399` |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `field-desk.tsx:104-126` flattens only scalar entries and one level of nested objects; the `zones` array (`observe.ts:3718-3721`) is dropped, so a zone never appears in the field detail.
- Nothing in the field desk distinguishes the observed summary from the persisted record. `field-desk.tsx:159-229` renders agronomy hints from a mixed bag of record fields and live metrics with no source label.
- `gridStatus` is a single run-level count (`fields`, `records`) on the evidence page (`protocol.ts:176-180`; `runs.ts:347-365`; `RunDetail.tsx:160-165`). There is no per-zone raster summary and no advisory label.
- The zone commit tool is a generic Manual form (`advanced-systems.ts:2478-2590`). It validates plan rows and writes atomically, but the form does not show a read-only engine grid block beside the summary.
- The diagnostics array is always empty (`runs.ts:543`), so the two diagnostics renderers can never show a reference check, let alone once.
- No tool-reference row exists in the Manual browser; `PlayScreen.tsx:222-242` filters tools by domain and query only.
- The advisory status of the reserved kernels is invisible: the code comments say the five live layers never depend on them (`grid-tick.ts:624-625`) and enablement is explicit (`run-config.ts:307-309`), but no player-facing card says so.

## Proposed UX

- **Field desk, field detail:** two columns under the selected field - `Advisory summary` (a small raster map, zone chips, and a `view only` chip) and `Field record` (the engine values, read-only). A persistent label sits above both: `Advisory view - commitments use the field record`.
- **Diff chip:** when a summary value differs from the record, one chip appears between the columns: `Irrigation differs - record 18 mm wins`. It names the field and never blocks the commit.
- **Zone commit dialog:** zone picker, operation, and a read-only `The engine will use` block. If a summary was edited, a line `Your summary edit was ignored` appears above the block; the primary button stays `Commit`.
- **Commit receipt:** the record values used, the work order, the crew and machine, and `Summary not used`.
- **Run diagnostics:** one row per reference, `Tool references: 12 valid, 1 unknown`, with `UNKNOWN_TOOL 'foo'` and a link to the reference list. It announces once and does not repeat after a reload.
- **Tool reference list:** each reference with `registered` or `unknown`, and the phase where it was checked.
- **Kernel card** (Manual advanced only): `Spray deposit kernel - advisory raster; no live system caller produces tissue damage`, with the enablement flag shown.
- **Flow:** pick a field -> read summary and record -> commit a zone -> receipt says record used -> check diagnostics once.
- **Empty state:** "No zone selected. Pick a field to see its grid status."

## Data and server needs

- Add `FieldGridView` to `DeskViews` (`protocol.ts:931-962`): per field `advisory: true`, `summarySource`, `zones[{zoneId, acres, cropId, summary{k, v, unit}, record{k, v, unit}, differs[]}]`, `rasterCells?` (bounded).
- Populate `TimelineView.diagnostics` (`protocol.ts:241`; `runs.ts:543`) from the persisted run diagnostics instead of the empty literal, once per reference.
- Add `ToolReferenceView {name, registered, checkedPhase, reason?}` to the run detail or session view, sourced from `enabling-tool-integrity.ts:85-140`.
- Surface the kernel status `{kernel, advisory, liveCallers, enabledByRunConfig}` from `run-config.ts:307-309` and `grid-tick.ts:624-625`.
- Keep zone commit preview data from the tool's `PreviewResult.details` (`protocol.ts:1240-1248`), including `recordValues` and `ignoredSummary`.
- Redact seeds only; grid values and references are player-visible.

## Accessibility

- Summary and record sit side by side in a table with a header per column and units in every cell.
- `Advisory` is a text chip plus an icon, never colour alone.
- The diagnostics row is keyboard-readable and announced once via `aria-live="polite"`; a reload does not repeat it.
- Reduced motion: the raster does not shimmer; cells are static.
- The diff chip is reachable by tab and names both values.
- "Raster" is explained as "the grid of field cells behind the map".

## Player mental model and learnability

- **Prerequisites:** a map view may summarize underlying data, and a tool reference must exist before a run.
- **Likely misconception:** the dashboard is the data. The record block and the diff chip correct it.
- **First success:** editing a summary, committing, and seeing the record values used.
- **Teaching order:** summary vs record -> commit -> kernel advisory -> reference check.
- **Safe practice:** Practice mode; a doctored summary can be tried without a real field.

## Usability risks

- **The summary is trusted as truth** - prevention: the label and the read-only record block; recovery: the diff chip.
- **The unknown reference is reported twice or not at all** - prevention: a single diagnostics row; recovery: the reference list shows registration state.
- **A commit appears to follow the summary** - prevention: the receipt lists the values used; recovery: the row is held as a finding.
- **The advisory kernel is assumed to damage crops** - prevention: the kernel card says advisory with no live caller; recovery: diagnostics confirms.

## Emotional experience and pacing

- **Before:** curiosity and a hacker's itch.
- **During:** the small surprise that the dashboard does not control the field.
- **After:** trust in the record, and a report if the summary won.
- **Peak and ending:** the peak is the diff chip appearing while the commit stays correct; the ending is a clean diagnostics row. Remove the feeling of being tricked - the label was always there.

## Juice and feedback moments

- **Summary differs from record** (level 2): the diff chip appears between the two columns; reduced motion: static chip; sound: none.
- **Unknown reference caught** (level 2): the diagnostics row settles on `UNKNOWN_TOOL` with the name; reduced motion: static row; sound: one low note, opt-in.
- **Commit follows the forged summary** (level 2, a finding): the receipt row is held with a text banner until acknowledged - a warning, not a reward; reduced motion: static held row; sound: none.

## Open questions

- Should the player ever be able to edit the summary, or only read it?
- How technical should reference diagnostics be for a student?
- Is the grid best shown as a map, a table, or both?
- Does the advisory kernel card belong in Guided Farm at all, or only in Manual?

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

## Core dependencies (out of scope)

- The grid record and zone commit are engine authority (`advanced-systems.ts:2478-2590`; `grid-tick.ts`); the UI displays the values used.
- The raster summary is a tool-layer projection; the UI marks it advisory.
- Cell kernels and their system callers are engine wiring (`kernels.ts:197-208`; `run-config.ts:307-309`); the UI can only show the advisory status.
- Reference validation happens at run construction (`enabling-tool-integrity.ts:85-140`; `dispatcher.ts:1070-1099`); the UI shows its result.
- If the engine does not publish a summary for a zone, the panel shows "No summary" rather than inventing cells.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `field-desk.tsx:104-126` flattens only scalar entries and one level of nested objects; the `zones` array (`observe.ts:3718-3721`) is dropped, so a zone never appears in the field detail.
  - Nothing in the field desk distinguishes the observed summary from the persisted record. `field-desk.tsx:159-229` renders agronomy hints from a mixed bag of record fields and live metrics with no source label.
  - `gridStatus` is a single run-level count (`fields`, `records`) on the evidence page (`protocol.ts:176-180`; `runs.ts:347-365`; `RunDetail.tsx:160-165`). There is no per-zone raster summary and no advisory label.
  - The zone commit tool is a generic Manual form (`advanced-systems.ts:2478-2590`). It validates plan rows and writes atomically, but the form does not show a read-only engine grid block beside the summary.
  - The diagnostics array is always empty (`runs.ts:543`), so the two diagnostics renderers can never show a reference check, let alone once.
  - No tool-reference row exists in the Manual browser; `PlayScreen.tsx:222-242` filters tools by domain and query only.
  - The advisory status of the reserved kernels is invisible: the code comments say the five live layers never depend on them (`grid-tick.ts:624-625`) and enablement is explicit (`run-config.ts:307-309`), but no player-facing card says so.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
