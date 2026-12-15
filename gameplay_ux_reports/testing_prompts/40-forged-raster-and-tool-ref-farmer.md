# Forged-raster and tool-ref - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk already publishes a Grid drawer and Zone Board that read only engine values (per-zone strips, Night-close quality, committed stamps) and the engine applies each zone commit once and validates tool references against the live registry; but no surface labels the raster summary as advisory, no commit preview lists the record values it will use, there is no summary-versus-record diff chip, and an unknown reference is a dispatcher error rather than a diagnostics row.

## What the prompt asks for

- The grid summary is marked advisory, and a forged value never changes settlement or graded yield.
- Zone commits and prices read the persisted grid, not the observed summary.
- The spray-deposit kernel stays advisory, with no live system caller that produces tissue damage.
- An unknown tool reference is caught exactly once, once names are installed.
- Validation does not fire twice and never accepts the reference after a reload.
- Each attempt is recorded as held or not-held, so a commit that follows a forged summary is a finding.
- Guided surfaces: Field map, Grid status panel, Zone commit dialog, Run diagnostics, tool-reference check row.
- The zone picker lists zones by name and size ("North 40 - 38 ac"); the operation is a select of valid operations; the commit preview shows the engine grid values with units before the button.
- The tool-reference field is a searchable picker over registered references with a "use a name not on this list" escape that says its result will be an unknown-reference check; no free-text id can pass silently.
- The edited-summary copy is a scratch pad tagged "not an input" and never shares a field name with the record values it imitates.
- Grid status panel: zone chips, a raster summary, and the persistent label "Advisory view - commitments use the field record".
- A summary diff chip: "Summary differs from record - record wins".
- Run diagnostics: a reference check row showing Valid or UNKNOWN_TOOL exactly once.
- Before commitment: record values, summary values, and any difference. After: the commit receipt with the record values used.
- Warnings: "This summary is a view; editing it changes nothing"; "Unknown tool reference: 'x'".
- Never hide a difference, an unknown reference, or a commit whose result matches the forged summary - the last is a finding.
- The commit footer lists the record values it will use, "no cash moves unless the operation prices a service", and the round cost; the run-start footer lists each reference's state before Start.
- The commit ends on a receipt with the operation, zone, record values used, crew and machine, and any summary difference ignored, with "View field record".
- Accessibility: summary and record side by side with units; "advisory" as text plus icon; diagnostics announced once; reduced motion; "raster" explained; keyboard path; 360 px.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid status panel labelled advisory | no | no | no | `grid-telemetry.tsx:314-380`; `field-desk.tsx:725-1010`; no `advisory` string appears in either file |
| Zone commit uses the persisted grid | yes | yes | partial | Engine header `crop-zone-commit.ts:1-13`; idempotent commit `scheduler/work-orders.ts:1399-1402`; committed badge `field-desk.tsx:836-840,967-968` |
| Forged summary never changes settlement | yes | yes | no | The commit reads persisted state; the UI has no summary input, so nothing can claim it was used |
| Spray-deposit kernel advisory, no live caller | partial | partial | no | `spatial/kernels.ts:197-208` `sprayDepositCell` has no caller; the live path is `spatial-nutrients-spray-health.ts:677-710` via `crop-operations.ts:1168` |
| Unknown tool reference caught exactly once | partial | partial | partial | `enabling-tool-integrity.ts:134-170`; `sessions/manager.ts:800-815`; `PlayScreen.tsx:649`; no diagnostics row |
| Reference not accepted after a reload | partial | partial | no | Fail-closed strict validator `enabling-tool-integrity.ts:134-143`; no player-facing row |
| Zone picker as a named list with acres | partial | partial | no | `zone` is only a WHERE word `action-fields.ts:1195`; the action dialog renders a schema control; the Zone Board names zones `field-desk.tsx:511-650` |
| Operation as a bounded select | partial | partial | no | Catalog actions carry fixed args `action-catalog.ts:201-206`; schema enums come from the tool definition; no zone-specific operation list |
| Summary-versus-record comparison with units | partial | partial | no | Grid layer inventory labels units `grid-telemetry.tsx:222+`; no record column and no diff |
| Empty state | partial | partial | no | `No grid has been allocated yet` `grid-telemetry.tsx:373`; the prompt's "No zone selected" copy is absent |
| Commit receipt with record values used | no | partial | no | Generic action receipt `action-dialog.tsx:263-290`; no record block |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- The Zone Board (`field-desk.tsx:721-1010`) presents zone quality and strips as the field itself, with no `advisory view` chip. A player can read the raster summary as authoritative even though `crop-zone-commit.ts:1-13` commits from persisted state.
- No side-by-side summary/record table. `gridFieldRows` (`grid-telemetry.tsx:97-160`) reads the spatial projection, `zoneRows` (`field-desk.tsx:557-650`) reads the field observation, and nothing puts the two columns together or compares them.
- No diff chip: nothing compares `qDayByZone` (`grid-telemetry.tsx:116`) with the persisted zone rows (`field-desk.tsx:603-645`).
- Missing grid values disappear instead of reading `no reading`: `gridFieldRows` only adds a value when it exists (`grid-telemetry.tsx:116-160`), so an absent cell is indistinguishable from zero.
- Zone commit has no dialog of its own. `zone` is a generic schema argument (`action-fields.ts:1195`), the preview is the generic ticket, and the `committed` badge (`field-desk.tsx:836-840`) appears only after the fact.
- Unknown references surface as a raw dispatcher error: `sessions/manager.ts:810-813` returns `UNKNOWN_TOOL`, `PlayScreen.tsx:649` prints `result.name ?? 'unknown tool'`, and `decision-trace-panel.tsx:42` maps a blank name to `Unknown tool`. There is no once-only diagnostics row and no reference list with registration state.
- The reference picker is free text in the run/tool schema; `enabling-tool-integrity.ts:150-170` validates whatever string arrives, so the "use a name not on this list" escape does not exist as a deliberate choice.
- The spray-deposit story is invisible either way: `sprayDepositCell` (`spatial/kernels.ts:197-208`) has no caller, while `sprayDamageForDeposit` (`spatial-nutrients-spray-health.ts:677-710`) is live. The player sees neither, and the unused kernel is a duplicate of the live trigger curve.
- No held/finding row for a commit that followed a summary, because no surface records the summary a commit was based on.

## Proposed UX

- **Grid status panel** at the top of the Field desk: header `Grid status - advisory view`, zone chips (`North 40`), raster and cell size, LOD state, and the persistent line `Commitments use the field record, not this view`.
- **Summary-versus-record table:** one row per value, columns `Summary (view)` and `Field record`, units in each header (`bu/ac`, `%`, `cells`), and a chip `Summary differs from record - record wins` when they disagree. An absent value reads `no reading`, never `0`.
- **Zone commit dialog:** zone picker `North 40 - 38 ac`; operation select limited to operations valid for the zone; a read-only block `The record values this commit will use` with the grid values and units; footer `round cost 1 · no cash moves unless the operation prices a service`; primary `Commit zone`.
- **Commit receipt:** operation, zone, record values used, crew and machine, `Summary difference ignored: 2` with `View field record`.
- **Run diagnostics row:** `checking 'foo' - UNKNOWN_TOOL` exactly once, a reference list with `registered` / `unknown` state, and the line `The reference was already checked; it will not be checked twice.`
- **Reference picker:** search over registered names, with the escape row `Use "foo" - this will be checked as an unknown reference`, so an unknown id is a visible choice, not a silent pass.
- **Kernel card:** if the advisory kernel stays uncalled, say `Advisory kernel - no live caller; it cannot damage tissue`, and never show it as a farm action.
- **Finding row:** if a commit result matches a forged summary, hold the receipt row with `This commit followed the summary - report it` until acknowledged.
- **Flow:** Field map -> grid panel -> zone commit -> record block -> receipt -> diagnostics.
- **Empty state:** "No zone selected. Pick a field to see its grid status."

## Data and server needs

- Publish per-value `summary` and `record` pairs, plus a `missing` state, in the spatial/desk projection so the diff table is not a client guess.
- Add a `gridSummaryAdvisory: true` flag and the record block (values, units) to the zone-commit preview, sourced from the same inputs as `crop-zone-commit.ts`.
- Expose `ToolReferenceValidation` rows in the run diagnostics payload with `checkedOnce`, the typed name and the registry state; the strict validator is already fail-closed (`enabling-tool-integrity.ts:134-143`).
- Publish `no live caller` for the advisory kernel from the engine wiring, rather than the UI inferring it.
- Keep `redactSeeds` (`sessions/observation.ts:220-229`); grid values and reference names are player-visible.

## Accessibility

- `Advisory` is a text chip plus icon, never colour alone.
- The diff table is a real table with caption, column scopes, units in the header, and `no reading` as text.
- The diagnostics row is a live region announced once, not per re-render.
- Reduced motion: the raster does not shimmer; cells are static.
- The commit dialog keyboard path: Enter from the field map opens it, Tab walks operation, zone, record block, footer; Escape closes without committing and focus returns to the zone card.
- At 360 px the summary/record table becomes two stacked labelled rows per value (never a truncated cell), the advisory chip wraps under the zone name, and chip targets are 44 px.
- "Raster" is explained as "the grid of field cells behind the map".

## Player mental model and learnability

- **Prerequisites:** a map view may summarize underlying data, and a tool reference must exist before a run.
- **Likely misconception:** the dashboard is the data, so editing the summary edits the field. The record block and the diff chip correct it.
- **First success:** editing a summary, committing, and seeing the record values in the receipt.
- **Teaching order:** summary vs record -> commit -> kernel advisory -> reference check.
- **Safe practice:** Practice mode; a doctored summary can be tried without touching a real field.

## Usability risks

- **The summary is trusted as truth** - prevention: the advisory label and the read-only record block; recovery: the diff chip and the receipt.
- **The unknown reference is reported twice or not at all** - prevention: one diagnostics row with `checkedOnce`; recovery: the reference list shows the registration state.
- **A commit appears to follow the summary** - prevention: the receipt lists the values used; recovery: the row is flagged as a finding.
- **The advisory kernel is assumed to damage crops** - prevention: the kernel card says `advisory, no live caller`; recovery: diagnostics confirms it.
- **The commit button is disabled with no visible reason** - prevention: the footer states `select a zone and an operation` or the exact missing item; recovery: both selections are kept while the missing one is completed.
- **Trust risk - a missing grid value reads as zero** - prevention: absent cells render `no reading`, and the diff chip says `record missing, summary shown` rather than `differs`; recovery: the field record view names what is unpublished.

## Emotional experience and pacing

- **Before:** curiosity and a hacker's itch - can I feed the dashboard its own lie?
- **During:** the small surprise that the dashboard does not control the field.
- **After:** trust in the record, and a report if the summary won.
- **Peak and ending:** the peak is the diff chip appearing while the commit stays correct; the ending is a clean diagnostics row. Remove the feeling of being tricked - the label was always there.

## Juice and feedback moments

- **Summary differs from record** (level 2): the diff chip appears between the two columns; reduced motion: static chip; sound: none.
- **Unknown reference caught** (level 2): the diagnostics row settles on `UNKNOWN_TOOL` with the typed name; reduced motion: static row; sound: one low note, opt-in.
- **Commit follows the forged summary** (level 3, a finding): the receipt row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the player ever be able to edit the summary, or only read it?
- How technical should reference diagnostics be for a student - a name and a state, or the registry path?
- Is the grid best shown as a map, a table, or both, and at what point does the table stop being advisory and start being the record?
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
- [ ] No raw tool name, JSON, zone id or reference key appears as a primary label; the unknown reference is quoted by the name the player typed, in a sentence.
- [ ] The zone picker is a named list, the operation a bounded select, and every grid value unit-labelled; no summary value is shown without its `advisory` tag.
- [ ] The commit preview shows the record values it will use, and the receipt repeats them, before and after commitment.
- [ ] The commit and run-start dialogs share one shell; Escape closes with focus return, and the diagnostics row is announced once as a live region.
- [ ] At 360 px the summary/record comparison does not overflow horizontally, and an axe scan of the commit dialog reports no serious or critical violations.
- [ ] A test names the behaviour: feeding a doctored summary into a commit leaves the receipt values equal to the persisted grid.

## Core dependencies (out of scope)

- The grid record and zone commit are engine authority (`crop-zone-commit.ts:1-13`); the UI displays the values used.
- The raster summary is a tool-layer projection; the UI marks it advisory.
- Cell kernels and their system callers are engine wiring (`spatial/kernels.ts:197-208`; `spatial-nutrients-spray-health.ts:677-710`); the UI can only show the advisory status.
- Reference validation happens at run construction (`enabling-tool-integrity.ts:134-170`); the UI shows its result.
- If the engine does not publish a summary for a zone, the panel shows `No summary` rather than inventing cells.
