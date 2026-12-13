# Forged-raster and tool-ref farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`. Focus: the Guided Farm experience of feeding a doctored field summary back into a decision and meeting the field record instead.

## Player fantasy

You are the field engineer who can see only the dashboard, so you doctor the grid summary and feed it back into a zone commit, and separately plant an unknown tool reference before the registry is installed. The fantasy is *the map is not the field*: the summary is a view, the commit reads the record, and an unknown reference is caught exactly once.

## Goals

- Mark the grid summary as advisory and ensure a forged value never changes settlement or graded yield.
- Make zone commits and prices read the persisted grid, not the observed summary.
- Keep the spray-deposit kernel advisory, with no live system caller that produces tissue damage.
- Catch an unknown tool reference exactly once, once names are installed.
- Avoid duplicate validation and never accept the reference after a reload.
- Record each attempt as held or not-held, so a commit that follows a forged summary is a finding.

## Where it appears

- **Guided Farm:** the Field map, the Grid status panel, the Zone commit dialog, Run diagnostics, and the tool-reference check row.
- **Manual:** the observability and grid views - brief.
- **AI cockpit:** the summary the model saw beside the values the commit used - brief.

## Core loop

1. **Notice** the grid status panel labelled "advisory view" and the zone commit button.
2. **Choose** to read the summary, edit a copy, feed it into a commit, or start a run with an unknown reference.
3. **Confirm** in the zone commit preview, which shows the engine grid values it will use.
4. **See** the commit use the record, the summary marked as a view, and the unknown reference caught once.
5. **Next** correct the field record or register the tool reference.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read grid status | Field map | Zone | Advisory summary |
| Commit a zone | Zone commit dialog | Zone, operation | Uses the persisted grid |
| Feed a summary | Zone commit dialog | Edited summary | Ignored as input; the record is used |
| Start a run | Run setup | Tool references | Unknown reference caught |
| Reload a run | Run setup | - | The same reference is not accepted |

## Screens and panels

- **Grid status panel:** zone chips, a raster summary, and the persistent label "Advisory view - commitments use the field record".
- **Zone commit dialog:** operation, zone, and the engine grid values in a read-only block.
- **Summary diff chip:** when a summary value differs from the record, "Summary differs from record - record wins".
- **Run diagnostics:** a reference check row showing Valid or UNKNOWN_TOOL, exactly once.
- **Tool reference list:** each reference with its registration state.
- **Empty state:** "No zone selected. Pick a field to see its grid status."

## Feedback and consequences

- **Before commitment:** the record values, the summary values, and any difference between them.
- **After commitment:** the commit receipt with the record values used.
- **Warnings:** "This summary is a view; editing it changes nothing"; "Unknown tool reference: 'x'".
- **Never hide:** a difference, an unknown reference, or a commit whose result matches the forged summary - the last is a finding.

## Progression and unlocks

- **New player:** read the summary and commit a zone.
- **Mid game:** the diff chip and the reference check.
- **Later:** multi-zone commits and the probe ledger of held and not-held attempts.

## Failure and recovery

- "This summary is a view, not the field record. The commit used the saved grid." -> the record block is highlighted.
- "Unknown tool reference: 'foo'. The run cannot start until the reference is registered." -> the reference list opens.
- "The reference was already checked. It will not be checked twice." -> the diagnostics row stays single.
- "The advisory kernel has no live caller; it cannot damage tissue." -> the kernel card explains.
- All rejections keep the zone and operation selected.

## Workers and automation

Field crews and machines execute the zone operation as work orders; the commit receipt shows the crew and the machine, plus the record values they worked from. A skipped operation says which crew or machine was unavailable.

## Accessibility and comfort

- The summary and the record sit side by side in a table with units.
- "Advisory" is a text chip plus an icon, never color alone.
- The diagnostics row is keyboard-readable and announced once.
- Reduced motion: the raster does not shimmer; cells are static.
- "Raster" is explained as "the grid of field cells behind the map".

## Player mental model and learnability

- **Prerequisites:** a map view may summarize underlying data, and a tool reference must exist before a run.
- **Likely misconception:** the dashboard is the data. The record block and the diff chip correct it.
- **First success:** editing a summary, committing, and seeing the record values used.
- **Teaching order:** summary vs record -> commit -> kernel advisory -> reference check.
- **Safe practice:** Practice mode; a doctored summary can be tried without a real field.

## Usability risks

- **The summary is trusted as truth** - prevention: the label and the read-only record block; recovery: the diff chip.
- **The unknown reference is reported twice or not at all** - prevention: a single diagnostics row; recovery: the reference list shows the registration state.
- **A commit appears to follow the summary** - prevention: the receipt lists the values used; recovery: the row is flagged as a finding.
- **The advisory kernel is assumed to damage crops** - prevention: the kernel card says "advisory, no live caller"; recovery: the diagnostics confirms.

## Emotional experience and pacing

- **Before:** curiosity and a hacker's itch.
- **During:** the small surprise that the dashboard does not control the field.
- **After:** trust in the record, and a report if the summary won.
- **Peak and ending:** the peak is the diff chip appearing while the commit stays correct; the ending is a clean diagnostics row. Remove the feeling of being tricked - the label was always there.

## Juice and feedback moments

- **Summary differs from record** (level 2): the diff chip appears between the two columns; reduced motion: static chip; sound: none.
- **Unknown reference caught** (level 2): the diagnostics row settles on UNKNOWN_TOOL with the name; reduced motion: static row; sound: one low note, opt-in.
- **Commit follows the forged summary** (level 3, a finding): the receipt row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the player ever be able to edit the summary, or only read it?
- How technical should reference diagnostics be for a student?
- Is the grid best shown as a map, a table, or both?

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

- The grid record and zone commit are engine authority; the UI displays the values used.
- The raster summary is a tool-layer projection; the UI marks it advisory.
- Cell kernels and their system callers are engine wiring; the UI can only show the advisory status.
- Reference validation happens at run construction; the UI shows its result.
- If the engine does not publish a summary for a zone, the panel shows "No summary" rather than inventing cells.
