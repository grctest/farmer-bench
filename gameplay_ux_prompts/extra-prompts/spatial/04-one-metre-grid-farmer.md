# One-metre-grid farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md`. Focus: the Guided Farm experience of choosing a fine map, watching it tick across a year, and seeing when precision has to give.

## Player fantasy

You zoom in until the field becomes squares a metre wide, and every square is a decision: this row is dry, that corner is shaded, this strip was missed. The map keeps that promise for a whole year - and when a pass is too big to remember exactly, it tells you plainly instead of pretending.

## Goals

- **Know the map scale**: whether a grid exists, its cell size and its ruleset gating are visible before the player relies on cell data.
- **See honest geometry**: a 1 m field shows the expected rows, columns and total cell count.
- **Trust allocation**: the layers the map displays are really allocated for the field, not only described.
- **Trust identity**: the same cell stays the same cell across zoom, chunk layout and layer changes.
- **Feel the year**: a 365-day, four-phase season advances the grid the full 1,460 ticks and the report shows it.
- **See the limit**: a pass past the cell-mask cap degrades visibly, with a logged reason, rather than returning nothing or claiming full cover.
- **Leave evidence**: a season report with pass, fail or unavailable for geometry, allocation, addressing, cadence, the cap and settlement.

## Where it appears

- **Guided Farm:** season setup's "Map detail: 1 m / 5 m / 10 m" choice, the field map's zoom readout, the coverage brush's cap meter, the "Coverage simplified" banner and the Season report's Grid evidence card.
- **Manual:** the grid status read and the coverage form with its cell count.
- **AI cockpit:** the job view shows grid allocation, the tick count this season and any cap fallback event.

## Core loop

1. **Notice** the map detail badge: "1 m - 24 x 12 cells" plus a ruleset note when the season is Standard.
2. **Choose** a 1 m field and paint a large coverage pass.
3. **Confirm** after the cap meter warns: "This pass covers 380 cells; the cap is 256. Coverage will be simplified."
4. **See** the simplified coverage drawn with a hatch and a "72% worked" chip, plus the logged reason; full cover is never claimed.
5. **Plan** to split the pass into cap-sized pieces, or accept the fallback and read its effect in the evidence card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Choose map detail | Season setup | Field, detail | A cell size with rows, columns and cell count |
| Inspect the grid | Field map > Grid | Field | Layers allocated, ticks this season and the last tick |
| Paint a large pass | Coverage brush | Mask | A live cell count and cap meter |
| Read the cap warning | Coverage brush | Pass | A plain warning before commit |
| Confirm simplified coverage | Application dialog > Apply | Crew, time | A committed pass with a visible simplification receipt |
| Open Grid evidence | Season report > Grid evidence | Season | Pass, fail or unavailable per guarantee |
| Choose the detail rung | Season setup | 1 m / 5 m / 10 m | A labelled choice with rows x columns and the memory note per rung, defaulting to the last used |
| Split at the cap | Coverage brush | Pass | One press fills the pass into cap-sized pieces, each counted before commit |

## Screens and panels

- **Map detail card:** cell size, rows x columns, chunk size and ticks per year, with the ruleset gate stated.
- **Cap meter:** worked cells against the cap as a fill bar with both numbers, and the simplified zone marked.
- **Degradation banner:** "Coverage simplified to a bounded estimate. Your pass still applies, but cell-level detail is reduced." with a link to split the pass.
- **Grid status drawer:** layers allocated, tick count this season and the last tick time.
- **Ruleset notice:** "1 m grids are available in Realism seasons only" with a link to season setup.
- **Evidence card:** geometry, allocation, addressing, cadence, cap, visibility and settlement rows.

## Feedback and consequences

- **Before commitment:** "This pass covers 380 cells; the cap is 256. It will be simplified."
- **After commitment:** "Pass applied with simplified coverage: 72% worked. 3 chunks logged."
- **Warnings:** the cap warning, the map-detail downgrade and the ruleset gate each appear before the action they affect.
- **Never hide:** if coverage cannot be built at all, the apply action says "Coverage unavailable" and does not apply the pass as full cover.
- **Deal before commitment:** the Apply footer shows cells covered, the cap, whether the pass is simplified and the crew cost together, and Apply says "simplified coverage" in words when it will degrade.
- **In-dialog receipt:** the dialog keeps the simplification receipt - worked percentage, chunks logged, cap - with "Split the pass" and "Close", instead of only a journal line.

## Progression and unlocks

- **New player:** the default detail with a simple brush.
- **Mid game:** 1 m detail unlocks with the cell count readout.
- **Later:** the cap meter, split-pass planning and the evidence card.

## Failure and recovery

- "Coverage could not be built for this pass." -> the pass is not applied; split it or reduce the area.
- "This season does not simulate a grid." -> switch to Realism or use whole-field tools.
- "Map detail was reduced to fit memory." -> the badge explains it and offers a smaller field.
- "The tick count is lower than expected." -> the report shows ticks per phase; keep it and file a finding.

## Workers and automation

A crew applies the pass, and the crew card shows the simplified coverage they will walk. Automation may split a large pass into cap-sized chunks, but the split is shown before commit so the player can cancel it.

## Accessibility and comfort

- Cell size and cap are written in plain units, and the cap meter carries text ("380 of 256"), not just a bar.
- Degradation uses an icon, a label and a hatch pattern, never color alone.
- Keyboard: plus/minus zooms, arrows paint, and the cap warning is announced when it appears.
- Reduced motion removes chunk pop-in; the map changes in one step.
- "Cell mask cap" is explained as "the most cells one pass can remember exactly".
- At 360 px the detail card, cap meter and receipt stack without horizontal overflow, and the zoom, paint and rung controls are 44 px targets.
- Axe is clean with the brush open, and the cap meter's accessible name reads "380 of 256 cells" to match its visible text.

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
- **The pass is painted before the cap is noticed** - prevention: the remaining headroom is shown, not only the two numbers; recovery: "Split at the cap" keeps the drawn mask in cap-sized pieces.
- **Changing the detail rung silently rescales the mask** - prevention: the change is previewed with the new cell count; recovery: undo restores the previous rung and mask.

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

- Grid geometry, raster allocation, tick cadence and the mask cap are engine-owned.
- The UI displays the cap and the fallback; it never invents a coverage mask.
- Unavailable coverage is shown as unavailable, not as an estimate.
