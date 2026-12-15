# Zone-strip-geometry farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md`. Focus: the Guided Farm experience of seeing that a 70/30 field really is 70/30 on the map.

## Player fantasy

You draw zones with very different acreage and the map answers in rows: the big zone takes most of the field, the small zone takes a sliver, and the strip between them is headland nobody farms. When a zone is too small to get even one row, the map says so calmly instead of dropping it or skewing the average.

## Goals

- **See the strips**: each zone's acres, the grid dimensions and its strip row range are visible before the player acts.
- **Map acreage proportionally**: with 70/30 acres the row counts track the shares rather than splitting cells evenly.
- **Keep the remainder**: the final zone takes the leftover rows so no cell is dropped or duplicated.
- **Exclude headland**: when zone acres total less than field acres, leftover rows are headland, excluded from every strip and never double-counted.
- **Stay neutral at zero**: a squeezed zone contributes zero cells and stays neutral in rollups instead of crashing or skewing the field mean.
- **Address correctly**: strip row and column ranges index the right cells, and the layer hash covers them.
- **Reach the close**: Night close and zone means actually consume the strips.
- **Leave evidence**: a season report with pass, fail or unavailable for proportions, headland, zero rows and settlement.

## Where it appears

- **Guided Farm:** the Farm map's Zone strip overlay with a Headland hatch, the zone list with acres and rows, the "zone too small for a cell" notice and the Season report's Strip geometry evidence card.
- **Manual:** the grid status read and the field layout form.
- **AI cockpit:** the job view shows strip row ranges and covered-cell counts.

## Core loop

1. **Notice** the strip overlay and the zone list with acres and rows.
2. **Choose** a zone to inspect and read its row range.
3. **Confirm** a layout change in setup after the preview draws the new strips.
4. **See** the updated strips, the headland hatch and a zero-row chip if a zone could not fit.
5. **Plan** the field layout for next season with the totals reconciled.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the strip overlay | Farm map > Layers | Field | Zone bands with row ranges and headland |
| Inspect zone rows | Zone list | Zone | Acres, share, rows, cells and strip range |
| Preview a layout change | Field setup | Zone acres | Before and after strips with totals |
| Confirm the layout | Field setup > Save | - | New strips with a balanced total |
| Read the zero-row notice | Zone list | Zone | Why the zone has no cells and what to do |
| Open Strip geometry evidence | Season report > Strip geometry evidence | Season | Pass, fail or unavailable per guarantee |
| Edit zone acres | Field setup | Acres | A bounded number per zone with units, the remaining acreage shown, and the total clamped to the field |
| Read a strip range | Zone list | Zone | "Rows 1-17, columns 1-12" in text with the covered cell count |

## Screens and panels

- **Strip overlay:** colored bands per zone with row ranges, and a cross-hatch for headland.
- **Zone table:** zone, acres, share, rows, cells and strip range, sortable by share.
- **Layout preview:** before and after strips, with "strips + headland = field cells" beneath.
- **Zero-row chip:** "Zone D is too small for a cell at this detail; it contributes nothing."
- **Coverage total:** the sum of strip cells plus headland equals the field cell count.
- **Evidence card:** proportional rows, remainder, headland, zero-row neutrality, addressing and settlement rows.

## Feedback and consequences

- **Before commitment:** "70/30 acres will get 17 and 7 rows; 2 rows are headland."
- **After commitment:** "Zone strips updated: A 17 rows, B 7 rows, headland 2 rows. No cell counted twice."
- **Warnings:** "This zone has no rows at 1 m; raise detail or enlarge the zone."
- **Never hide:** headland rows or zero-row zones; both appear in the totals and the list.
- **Deal before commitment:** the layout preview states the row split, the headland rows and any zero-row zones with "strips + headland = field cells" before Save.
- **In-dialog receipt:** after Save setup keeps the balanced-total receipt (A 17 rows, B 7 rows, headland 2 rows, no cell twice) with "Adjust" and "Start season".

## Progression and unlocks

- **New player:** even zones and a simple strip view.
- **Mid game:** unequal zones with the strip overlay.
- **Later:** headland handling, zero-row guidance and the evidence card.

## Failure and recovery

- "Zone D has no cells at this detail." -> show the neutral chip and suggest raising detail or enlarging the zone.
- "The strips cover more rows than the field." -> block the layout and highlight the overlap.
- "A cell belongs to two zones." -> highlight it and file a finding.
- "Strip rows do not match the acreage share." -> show expected and actual, and file a finding.

## Workers and automation

A crew works strip by strip, and the crew card shows the zone strips it will cover. Automation follows the same strips; it never reassigns headland or a zero-row zone to a crew.

## Accessibility and comfort

- Zone strips use pattern, label and color together.
- Row ranges are written in text, and the zone table is the accessible alternative to the overlay.
- The headland hatch has a legend entry with its acreage.
- Keyboard cycles zones and reads each range.
- Reduced motion: strips appear instantly rather than sliding.
- At 360 px the layout preview stacks before and after and the zone table becomes rows with no horizontal overflow; the acre inputs and Save are 44 px targets.
- Axe is clean on field setup, and each strip's accessible name reads "Zone A, 17 rows, 68 acres" to match the visible band label.

## Player mental model and learnability

- **Prerequisites:** the student knows a zone is a part of a field measured in acres and that cells are small squares.
- **Likely misconception:** "Every zone gets the same number of rows." The strip overlay shows rows following the acreage share.
- **First success:** seeing 70/30 acres become visibly uneven strips.
- **Teaching order:** acres, rows, headland, zero-row handling.
- **Safe practice:** the layout preview happens in setup and is not committed until the season starts.

## Usability risks

- **Headland is double-counted** - prevention: the totals line "strips + headland = field"; recovery: the layout is blocked.
- **A tiny zone silently disappears** - prevention: the zero-row chip; recovery: adjust the zone or the detail.
- **Trust risk: strips look even while acres differ** - prevention: rows and share columns side by side; recovery: the evidence card.
- **Strips overlap** - prevention: an overlap check in the preview; recovery: the overlap is highlighted.
- **An acre field accepts a negative or over-field value** - prevention: clamping on blur with the remaining acreage shown; recovery: "Reset to even split" restores valid totals.
- **A layout is saved while a zone still has zero rows** - prevention: the zero-row chip sits beside Save with its consequence; recovery: raise detail or enlarge the zone.

## Emotional experience and pacing

- **Before:** designing a field.
- **During:** reading the strips and reconciling totals.
- **After:** confidence that the map matches the acres.
- **Peak and ending:** the totals reconciling is the peak; the ending is a layout that fits. Remove doubt about hidden cells.

## Juice and feedback moments

- **Strips settle** (level 1): bands snap to rows; reduced motion: instant; sound: none.
- **Headland hatch** (level 1): the hatch draws once; reduced motion: static; sound: none.
- **Zero-row zone** (level 2): a small neutral chip with a reason; reduced motion: static; sound: one soft note.
- **Layout confirmed** (level 2): the totals stamp balanced; reduced motion: static; sound: a warm tick.

## Open questions

- Should headland be visible by default or on demand?
- What minimum zone size should get at least one cell?
- Is a zero-row zone acceptable, or should setup warn earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Strip rows follow acreage shares and the last zone takes the remainder.
- [ ] Headland rows are excluded from every strip and shown in the totals.
- [ ] A zero-row zone is neutral in rollups and visibly labelled.
- [ ] No cell belongs to two zones, and the total equals the field.
- [ ] Strip ranges and covered cells are readable before the end of the phase.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Zone acres are bounded number inputs with units and a visible remaining total, and the sort is a select with a current value.
- [ ] The preview's deal (rows per zone, headland, zero-row zones, totals) is visible before Save, and Save ends in a balanced-total receipt.
- [ ] No zone id or cell index appears on the strip overlay; the table carries names, acres and ranges in text.
- [ ] At 360 px there is no horizontal overflow, the acre inputs and Save are 44 px, and axe is clean on setup.
- [ ] A test names the behaviour: a 70/30 field yields proportional row counts whose cells plus headland equal the field count.

## Core dependencies (out of scope)

- Zone geometry, strip building and cell addressing are engine-owned.
- Acreage definitions and headland rules are engine-owned.
- When a zone has no cells, the UI shows a neutral state rather than a guess.
