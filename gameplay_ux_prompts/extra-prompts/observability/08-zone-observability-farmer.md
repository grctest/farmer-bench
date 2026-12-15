# Zone-observability farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/08-zone-observability-farmer.md`. Focus: the Zone Board experience of cause-chain alerts and paged reads in Realism, while Standard stays untouched.

## Player fantasy

You are walking the farm map one page of fields at a time. Every zone alert explains itself - "overgrazed pasture -> thin residue -> erosion risk in the north strip" - so you know not just that something is wrong but why. When the farm is large, you page through it and nothing is lost between pages: each field appears exactly once, in a stable order. And if you play Standard, none of the realism extras leak into your world.

## Goals

- **Explain the cause**: every zone alert carries a cause chain and a severity, not a bare "problem in zone B4".
- **Keep it through the briefing**: the cause chain and severity survive into the farm briefing the player reads.
- **Page safely**: a page size cap is enforced, and limit or cursor input is validated before a read.
- **Lose nothing**: walking every page shows each cell exactly once, in a stable order - no drops, no duplicates.
- **Respect fidelity**: zone cause chains and paged reads are additive Realism features; Standard observations stay unchanged.
- **Act on a zone**: the player can act on a zone alert through a real tool and settle it.

## Where it appears

- **Guided Farm:** the Farm Map zone board, the zone alert list, the paged field table, the page controls, the cause-chain detail, and the briefing card that repeats zone alerts.
- **Guided Farm:** a fidelity badge - "Standard" or "Realism" - wherever zone detail is shown.
- **Manual:** the zone read form with zone, grid and herd pickers, a limit field, and a cursor field for expert paging.
- **AI cockpit:** the job view lists each paged read with its cursor, limit, returned count, and whether the page set covered the zone without gaps.

## Core loop

1. **Notice** a zone alert on the map with its severity.
2. **Open** it to read the cause chain and the affected cells.
3. **Page** through the zone table, confirming the range shown and the total.
4. **Choose** an action for the zone - rest, treat, repair - and confirm it.
5. **See** the alert update and the paged data refresh.
6. **Verify** that the next page continues where the last one ended.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open zone board | Farm map | - | Zone alerts with severity and cause chains |
| Open cause chain | Alert row | - | Step-by-step cause with the affected cells |
| Page forward / back | Zone table | Cursor | Next or previous page in a stable order |
| Change page size | Zone table | Limit | Clamped to the published maximum |
| Jump to zone | Zone picker | Zone | Opens the first page for that zone |
| Act on zone | Detail sheet | Action | Starts the zone action after the usual preview |

- Zone, grid and herd are pickers fed by the served context, never free-text ids; the page limit is a whole number from 1 to the published cap (default 50) that clamps on blur with the applied value echoed.

## Screens and panels

- **Zone board:** one card per zone with severity, a one-line cause and a cell count.
- **Cause-chain detail:** numbered steps - condition, consequence, affected area - each with a plain-language note.
- **Paged table:** "Showing 1-50 of 213 cells" with a stable order label, page controls and the page-size selector.
- **Fidelity badge:** "Standard" or "Realism" with a tooltip explaining what each adds.
- **Briefing card:** the same zone alert with its cause chain, so the briefing never flattens it to a generic warning.
- **Empty state:** "No zone alerts in this fidelity. Realism adds zone cause chains." with a link to the fidelity setting.

## Feedback and consequences

- **Before commitment:** the zone action previews cost, cells affected and the expected severity change.
- **After commitment:** the cause chain updates or clears, and the paged data refreshes from the first page.
- **Paging:** the range line always matches the rows shown; a cursor that cannot advance says why.
- **Fidelity:** switching to Standard hides the realism slices and shows the same underlying farm without them.
- **Never hide:** a dropped cell, a duplicate row, a severity downgrade, or a realism slice leaking into Standard.
- **Trust:** the cause chain is the engine's, and the page count is the engine's total, never the length of the current page.
- **Deal on the button:** the zone action's confirm reads "Treat 12 cells - $340, severity high to medium", so the price and the expected effect are read once instead of remembered from the sheet.
- **Receipt:** after acting, the detail shows a receipt - cells affected, the severity before and after, and the cost - and the table visibly resets to page 1 with its new range line.

## Progression and unlocks

- **New player:** one zone, one alert, a single page of cells.
- **First large field:** the paged table appears with page controls.
- **Mid season:** cause chains expand into multiple steps and the fidelity badge becomes meaningful.
- **Later:** the player can audit a whole zone page by page and compare Standard and Realism runs.

## Failure and recovery

- "That page limit is above the maximum." -> the limit is clamped and the applied value is shown.
- "The cursor is no longer valid." -> the table returns to the first page with a note and keeps the last good range visible.
- "A cell appears on two pages." -> the duplicate is highlighted and reported; the player can still act on the zone.
- "This zone alert has no cause chain in Standard." -> the card explains that cause chains are a Realism feature.
- Every failed page read keeps the previous page on screen.

## Workers and automation

A crew can work a zone while the player pages elsewhere; the zone card shows the assigned worker and the hours. Automation reads zones through the same paged surface, so a job cannot quietly see cells the player cannot.

## Accessibility and comfort

- The paged table is a keyboard grid with a visible focus cell; Page Up/Down move by page.
- Severity and fidelity use icon plus text, never color alone.
- Cell coordinates and counts use tabular figures.
- Reduced motion removes page transitions; rows swap in place.
- Cause chains use short sentences, and zone ids get a friendly name on first use.
- At 360 px the zone board is one card per row and the paged table scrolls inside its own container without page-level horizontal overflow; page controls keep 44 px targets.
- Axe is clean (no serious/critical) with the cause-chain detail open; the fidelity badge's accessible name is "Fidelity: Realism" and matches its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm is divided into zones and that a large table can have pages.
- **Likely misconception:** "The page I see is the whole zone." The range line and the page controls teach that it is one slice of a total, and the stable order makes the rest predictable.
- **First success:** following a cause chain from an alert to the exact cells and acting on them.
- **Teaching order:** zone alert -> cause chain -> paged table -> page size cap -> fidelity badge -> full-zone audit.
- **Safe practice:** practice mode; paging and changing page size never change the farm.

## Usability risks

- **A page drops or duplicates cells** - prevention: a stable order and a range line checked against the total; recovery: the duplicate or gap is highlighted and reported.
- **A cause chain is flattened in the briefing** - prevention: the briefing card renders the same chain as the detail; recovery: expand from the briefing to the full detail.
- **Realism data leaks into Standard** - prevention: the fidelity badge and a separate slice; recovery: switch to Standard to compare.
- **Trust risk: the page total is a UI guess** - prevention: the total comes from the engine's paged read; recovery: the range line shows the returned count beside it.
- **An invalid cursor silently restarts at page 1** - prevention: the cursor field keeps the last good value and the range line until a read; recovery: the note keeps the last good page on screen and offers "back to first page" explicitly.
- **A clamped page size looks accepted** - prevention: the applied value is echoed beside the input ("Limit 200 applied as 50"); recovery: the published maximum is linked from the help text.

## Emotional experience and pacing

- **Before:** curiosity about a corner of the farm the player rarely visits.
- **During:** the satisfying order of a table that never loses its place.
- **After:** understanding - the player knows why, not just where.
- **Peak and ending:** the peak is tracing a cause chain to its root and fixing it; the ending is a clean zone board. Remove the feeling of a map that hides its own cells.

## Juice and feedback moments

- **Cause chain resolves** (level 2): the steps collapse into a single "resolved" line; reduced motion: instant collapse; sound: soft tick, opt-in.
- **Page turn** (level 1): the range line updates and the first row takes focus; reduced motion: instant; sound: none.
- **Zone clears** (level 3): the zone card empties and the map settles; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Is a 50-cell page the right size for a student, or should it follow the screen?
- Should cause chains be shown in Standard as a generic hint, or stay entirely Realism-only?
- How does a player verify "every cell exactly once" without doing the audit by hand?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every zone alert shows a cause chain and a severity in Realism, and the briefing preserves both.
- [ ] Page size is clamped to the published maximum and an invalid limit or cursor is refused with a plain reason.
- [ ] Walking every page of a large zone shows each cell exactly once in a stable order.
- [ ] Standard observations are unchanged whether or not the Realism module is present.
- [ ] A zone alert names the tool that can act on it.
- [ ] The fidelity badge states which mode produced the zone detail.
- [ ] The page-size input is bounded 1..published cap, defaults to 50, and echoes the applied value after clamping.
- [ ] Zone, grid and herd are pickers from the served context; no free-text id is required to page or act.
- [ ] At 360 px the zone board and paged table have no page-level horizontal overflow, and page controls keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the cause-chain detail open, and the fidelity badge's name matches its visible text.
- [ ] After a zone action the receipt names cells affected, cost and the severity change, and the table resets visibly to page 1.

## Core dependencies (out of scope)

- Zone boundaries, cells and cause-chain construction are engine-owned.
- The page size cap, cursor math and limit clamping are engine contract.
- Which zones exist only in Realism is engine simulation.
- If Standard changes when the Realism module is present, that is an engine isolation fix, not a UI toggle.
