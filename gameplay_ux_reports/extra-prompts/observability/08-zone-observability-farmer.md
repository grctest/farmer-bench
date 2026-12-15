# Zone observability and paged reads - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/08-zone-observability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Zone Board renders per-zone rows with quality and strip data, and `get_zone_detail` pages cells with validated cursor and limit, but cause chains never reach the board or briefing, the board has no paging controls, and no fidelity badge distinguishes Standard from Realism at the zone surface.

## What the prompt asks for

- Every zone alert carries a cause chain and a severity, not a bare "problem in zone B4".
- The cause chain and severity survive into the farm briefing.
- A page size cap is enforced and limit or cursor input is validated before a read.
- Walking every page shows each cell exactly once in a stable order - no drops, no duplicates.
- Zone cause chains and paged reads are additive Realism features; Standard observations stay unchanged.
- The player can act on a zone alert through a real tool and settle it.
- The zone board shows one card per zone with severity, a one-line cause and a cell count.
- A cause-chain detail numbers the steps (condition, consequence, affected area) with plain-language notes.
- A paged table shows "Showing 1-50 of 213 cells", the order label, page controls and page size.
- A fidelity badge says "Standard" or "Realism" with a tooltip wherever zone detail appears.
- The briefing card repeats the zone alert with its cause chain, never flattened to a generic warning.
- An empty state explains that Realism adds zone cause chains and links to the setting.
- Zone, grid and herd are pickers from served context, never free-text ids; the limit is bounded and echoes the applied value.
- After a zone action the receipt names cells affected, cost and severity change, and the table resets to page 1.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone alert with cause and severity | partial | partial | no | `ZoneAlert` carries `severity`, `causeChain`, `requires`, `enablingTool`, `zoneId`, `fieldId` (`src/farmbench/engine/zone-observability.ts:473-495`) built in `buildZoneAlerts` (`:544-712`); the UI alert path flattens it to `[type] message Cause: a <- b` and downgrades critical to high (`zone-observation.ts:38-56`) |
| Cause chain in the briefing | no | no | no | The day recap has no alert or zone section (`day-recap-dialog.tsx:248-337`); the journal Alerts tab shows the flattened message only (`journal-panel.tsx:485-542`) |
| Page cap enforced | partial | yes | no | Registry reads cap at 25 (`src/farmbench/tools/registry/observability.ts:5,198-211`, `zone-observability.ts:16`), with `pagingError` validation (`zone-observability.ts:63-81`, `observability.ts:510-524,1236-1245`); the Zone Board table is a bounded scroll (`field-desk.tsx:757-760`), not paged |
| Validated limit/cursor | no | yes | no | Validation exists only inside the tool call (`observability.ts:510-524`); no dashboard field exposes limit or cursor |
| Stable pagination, no drops/duplicates | partial | partial | no | `paginate` slices a caller-supplied rows array (`zone-observability.ts:39-61`); order stability depends on the tool's row order (`observability.ts:1209,1331`); no page-walk audit or duplicate detection exists |
| Standard unchanged by Realism | partial | partial | no | Realism readers return empty slices without zones (`zone-observation.ts:1-9`); the dashboard shows no fidelity badge for the axis, only `rulesetId` in Run details (`farm-summary.tsx:276-300`) |
| Act on a zone alert | partial | yes | no | `get_zone_detail`/`get_zone_alerts` are openable tools (`field-desk.tsx:220` matches them); the alert row offers the enabling tool (`journal-panel.tsx:516-530`); no zone action is tied to an alert |
| Zone board with severity and cause | partial | no | no | The Zone Board table lists field, zone, acres, weight, rows, cells, strip rows, stage, GDD, status, quality, nutrient (`field-desk.tsx:725-850`) - no severity or cause column |
| Cause-chain detail | no | no | no | No numbered-step component exists anywhere |
| Paged table with range line | no | partial | no | The tool returns a page and the Manual tool result shows raw data; no range line, controls or page-size selector is rendered |
| Fidelity badge at zone detail | no | no | no | The observability badge (`farm-summary.tsx:287-300`) is a different axis (full/noisy/delayed/missing); Standard/Realism is not surfaced |
| Briefing preserves the chain | no | no | no | Nothing renders zone alerts in the briefing |
| Empty state | partial | no | no | The board renders an empty table; the Realism explanation is absent (`field-desk.tsx:725-760`) |
| Pickers from served context | yes | partial | no | Zone rows come from `context.fields[].zones` (`field-desk.tsx:581-700`); the tool requires `zoneId` as a string arg (`observability.ts:1247-1253`), typed or agent-supplied in Manual |
| Receipt and reset to page 1 | no | no | no | No zone-action receipt or table reset exists |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/field-desk.tsx:725-1010` is a single wide table: no severity, no cause chain, no page controls, no range line, no fidelity badge. At 360 px it relies on an inner scroll (`:757-760`) with twelve columns.
- `src/farmbench/engine/realism/zone-observation.ts:38-56` loses `zoneId`/`fieldId` and the original severity when it maps zone alerts into the generic alert feed, so the tray and map cannot locate the zone.
- `src/farmbench/tools/registry/observability.ts:1227-1390` is a full-featured paged read, but its page size default is 25 while the prompt's UX assumes a player-facing default of 50 and a visible applied value; the dashboard never displays either.
- `src/farmbench/engine/zone-observability.ts:16` caps at 25 with no published player-facing explanation of the cap.
- No page-walk audit ("every cell exactly once") exists; `paginate` trusts the rows array and the client cannot detect a duplicate across pages.
- Standard/Realism is a ruleset fact (`src/_elysia/app/src/sessions/manager.ts:1238-1263`) but no zone surface says which mode produced what it shows.
- The Zone Board has no action entry: the player cannot select a zone row and open a zone tool with it preselected.

## Proposed UX

- **Zone Board** becomes a list of zone cards, one per zone: zone name (friendly name on first use, id in mono), acres and weight share, a severity chip when an alert exists, a one-line cause ("overgrazed pasture -> thin residue"), and a cell count with "open table".
- **Cause-chain detail** opens from a card or an alert: numbered steps, each with condition, consequence and affected area, a plain-language note, and the affected cell range. A final line names the resolving verb ("Rest the zone", "Treat 12 cells").
- **Paged table** in the detail: "Showing 1-25 of 213 cells · stable order: strip, row, cell", page size selector (default 25, cap published), previous/next, first page, and a jump-to-page field that clamps with an echo ("Limit 200 applied as 25").
- **Range reconciliation:** the range line always matches the rows shown, and the total is labelled "engine total" so a short page is never read as a shrunken zone.
- **Fidelity badge** on every zone detail: "Standard" or "Realism", with a popover listing what each adds; in Standard the chain area says cause chains are a Realism feature and links to the setting.
- **Briefing card** repeats the same alert component with the same chain, so the briefing cannot flatten it; expanding leads to the full detail.
- **Zone action** from the detail: preview cost, cells affected and expected severity change; confirm reads "Treat 12 cells - $340, severity high to medium"; the receipt names cells, cost and before/after severity and the table visibly resets to page 1.
- **Primary flow:** map or board -> zone card -> cause chain -> page through the cells -> act with preview -> receipt -> the card's severity drops and the table resets.
- **Manual:** the zone read form with zone picker, limit, cursor, and a raw before/after panel for experts.
- **AI cockpit:** the job view lists each paged read with cursor, limit, returned count, total, and a coverage verdict ("pages 1-9 cover 213 of 213 - no gap").

## Data and server needs

- Publish the engine's page total and a stable order key beside each page so the range line reconciles without the client guessing.
- Keep `ZoneAlert.zoneId`/`fieldId` and the native severity in the alert projection instead of the flattened message (`zone-observation.ts:38-56`).
- Expose a zone-alert view in the briefing projection, not only the generic alert feed.
- Publish the page cap and default as data (`OBS_PAGE_MAX` is 25 today, `zone-observability.ts:16`) so Manual and Guided agree.
- Expose the ruleset/realism flag on the session view (currently only `rulesetId` in Run details) for the fidelity badge.
- Return the zone action's receipt (cells, cost, severity before/after) in a typed result field.

## Accessibility

- The paged table is a keyboard grid with a visible focus cell; Page Up/Down move by page and Home/End go to the range edges.
- Severity and fidelity are icon plus text, never colour alone.
- Cell coordinates and counts use tabular figures; the range line is a live region so a page turn is announced.
- Reduced motion removes page transitions; rows swap in place.
- Cause chains use short sentences, and a zone id gets a friendly name on first use.
- At 360 px the board is one card per row and the table scrolls inside its own container without page-level horizontal overflow; page controls keep 44 px targets.
- With the cause-chain detail open, axe should be clean and the fidelity badge's accessible name should read "Fidelity: Realism", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the player knows the farm is divided into zones and that a large table can have pages.
- **Likely misconception:** "The page I see is the whole zone." The range line, the total and the page controls teach that it is one slice, and the stable order makes the rest predictable.
- **First success:** following a cause chain from an alert to the exact cells and acting on them.
- **Teaching order:** zone alert -> cause chain -> paged table -> page size cap -> fidelity badge -> full-zone audit.
- **Safe practice:** practice mode; paging and changing page size never change the farm.

## Usability risks

- **A page drops or duplicates cells** - prevention: a stable order and a range line checked against the engine total; recovery: a duplicate or gap is highlighted and reported.
- **A cause chain is flattened in the briefing** - prevention: the briefing renders the same component as the detail; recovery: expand from the briefing to the full detail.
- **Realism data leaks into Standard** - prevention: the fidelity badge and a separate slice; recovery: switch to Standard and compare.
- **Trust risk: the page total is a UI guess** - prevention: the total is the engine's; recovery: the range line shows the returned count beside it.
- **An invalid cursor silently restarts at page 1** - prevention: the field keeps the last good value and range until a read; recovery: the note keeps the last good page and offers "back to first page".
- **A clamped page size looks accepted** - prevention: the applied value is echoed ("Limit 200 applied as 25"); recovery: the cap is linked from the help text.
- **A zone action is untraceable** - prevention: the receipt names cells, cost and severity change; recovery: the journal keeps the action and the table resets visibly.

## Emotional experience and pacing

- **Before:** curiosity about a corner of the farm the player rarely visits.
- **During:** the satisfying order of a table that never loses its place.
- **After:** understanding - the player knows why, not just where.
- **Peak and ending:** the peak is tracing a cause chain to its root and fixing it; the ending is a clean zone board. Remove the feeling of a map that hides its own cells.

## Juice and feedback moments

- **Cause chain resolves** (level 2): the steps collapse into one "resolved" line; reduced motion: instant collapse; sound: soft tick, opt-in.
- **Page turn** (level 1): the range line updates and the first row takes focus; reduced motion: instant; sound: none.
- **Zone clears** (level 3): the zone card empties and the map settles; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Is a 25-cell page right for a student, or should the default follow the screen?
- Should cause chains appear in Standard as a generic hint, or stay entirely Realism-only?
- How can a player verify "every cell exactly once" without auditing by hand?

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
- [ ] The page-size input is bounded 1..published cap, defaulted, and echoes the applied value after clamping.
- [ ] Zone, grid and herd are pickers from the served context; no free-text id is required to page or act.
- [ ] At 360 px the zone board and paged table have no page-level horizontal overflow, and page controls keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the cause-chain detail open, and the badge's name matches its visible text.
- [ ] After a zone action the receipt names cells affected, cost and severity change, and the table resets visibly to page 1.

## Core dependencies (out of scope)

- Zone boundaries, cells and cause-chain construction are engine-owned.
- The page size cap, cursor math and limit clamping are engine contract.
- Which zones exist only in Realism is engine simulation.
- If Standard changes when the Realism module is present, that is an engine isolation fix, not a UI toggle.
