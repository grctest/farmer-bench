# Zone observability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/08-zone-observability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already produces zone alerts with cause chains and severity and already paginates zone detail and zone alerts at a 25-row cap with validated cursors, but the dashboard has no Zone Board, no cause-chain detail, no paged field table or range line, no page controls and no fidelity badge; the only visible trace is a flattened alert string in a flat list.

## What the prompt asks for

- Every zone alert carries a cause chain and a severity, not a bare "problem in zone B4".
- The cause chain and severity survive into the farm briefing the player reads.
- A page-size cap is enforced, and limit or cursor input is validated before a read.
- Walking every page shows each cell exactly once, in a stable order - no drops, no duplicates.
- Zone cause chains and paged reads are additive Realism features; Standard observations stay unchanged.
- The player can act on a zone alert through a real tool and settle it.
- A Zone Board, a paged field table with page controls, a cause-chain detail and a briefing card that repeats zone alerts exist.
- A fidelity badge - "Standard" or "Realism" - appears wherever zone detail is shown.
- Manual has zone, grid and herd pickers, a limit field and a cursor field for expert paging.
- The AI job view lists each paged read with cursor, limit, returned count and whether the page set covered the zone without gaps.
- A cursor that cannot advance says why, and a failed page read keeps the previous page on screen.
- A page-size request above the maximum is clamped and the applied value is shown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cause chain and severity per zone alert | partial | partial | no | `buildZoneAlerts` emits `causeChain`, `severity`, `requires` and `enablingTool` (`zone-observability.ts:544-716`, type at `473-495`); `zoneBriefingAlerts` joins the chain into one message string and maps severity to high/medium/low (`zone-observation.ts:38-60`); no UI renders the steps |
| Cause chain survives the briefing | partial | partial | no | The chain is inside `message` in the merged alerts (`observe-views.ts:4389`, `4412`), shown as plain text in the journal tab (`journal-panel.tsx:346-360`) and Manual's `AlertList` (`evidence-lists.tsx:143-231`) |
| Page-size cap enforced | no | partial | no | `OBS_PAGE_MAX = 25` (`zone-observability.ts:16`) with `pagingError` validation (`63-81`) and `BATCH_TOO_LARGE` above it (`get_zone_detail`, `observability.ts:1226-1240`); only the generic generated tool form can send cursor/limit |
| Validated limit or cursor with a plain reason | no | partial | no | The engine returns `{ reason: 'cursor/limit invalid or limit > 25' }` (`observability.ts:1231-1238`); the raw code reaches the player with no friendly explanation |
| Every cell exactly once, stable order | no | no | no | The engine pages a deterministic array by numeric offset (`zone-observability.ts:39-61`, `observability.ts:1322-1334`); no UI walks pages or shows a range line |
| Range line and page controls | no | no | no | No component renders "Showing 1-25 of 213 cells" or next/previous |
| Fidelity badge | no | no | no | The Hud hardcodes "Standard · scored" (`farm-summary.tsx:39`) although every run is `realism_v1` (`run-config.ts:241`); no badge distinguishes what zone detail came from |
| Realism additive, Standard unchanged | no | no | no | The engine module documents empty slices without zones (`zone-observation.ts:1-7`); the UI has no way to show or compare fidelity |
| Act on a zone alert | partial | partial | no | `ZONE_STRESS_ALERT` names `scout_field`, pen health names `manage_livestock`, withdrawal names `get_herd_status` (`zone-observability.ts:498-527`); Manual's `ToolChip` opens it (`evidence-lists.tsx:124-141`); Guided suggestions are inert (`suggestions.ts:291-305`) |
| Zone board on the map | no | no | no | The farm map draws field rectangles from acres, plus herds and buildings (`farm-board.tsx:118-330`); no zone division or highlight |
| Zone alert list with affected cells | partial | partial | no | Zones are listed per field as id/acres/stage/status in the observation (`observe.ts:1008-1016`); stress levels appear only in the alert message |
| Paged read in the AI job view | no | no | no | The AI screen streams logs and a timeline only (`AIScreen.tsx:806-838`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/farm-board.tsx:118-330` has no zone layer, so a zone alert cannot point at a place on the map even though `ZoneAlert` carries `zoneId` and `fieldId` (`zone-observability.ts:473-495`).
- `src/farmbench/engine/realism/zone-observation.ts:38-60` discards `zoneId`, `fieldId` and the structured `causeChain`, keeping only a joined message - the briefing flattens exactly what the prompt says must survive.
- `src/_astro/src/components/game/journal-panel.tsx:346-360` is the only Guided zone surface: ten flat strings, no severity, no day, no tool, no detail.
- `src/_astro/src/components/play/evidence-lists.tsx:92-115` guesses a category from the message text instead of reading the zone alert type that the engine already knows.
- No component reads `TurnContext.fields[].zones` (`observe.ts:1008-1016`), so even the zone inventory is invisible.
- The generic tool form can send `zoneId`, `cursor` and `limit` to `get_zone_detail` (the registry tool declares no hand-written schema, `observability.ts:1226-1240`), but there is no zone picker, no range line, no page controls and no applied-limit echo.
- `src/_astro/src/components/game/farm-summary.tsx:39` asserts "Standard · scored" in every Guided header, contradicting the single realism ruleset and any observability lens - a fidelity badge that can lie is worse than none.
- No surface shows `get_zone_alerts`'s `total`/`nextCursor` (`observability.ts:1556-1569`), so the 25-row cap on zone alerts is invisible.
- The AI cockpit's job view has no per-read accounting of cursor, limit or returned count.

## Proposed UX

- **Zone Board** on the Farm Map: one card per zone with a severity chip (icon plus word), a one-line cause, the cell count and the assigned crew, opening a detail sheet. Zones without alerts stay quiet, not empty.
- **Cause-chain detail:** numbered steps - condition, consequence, affected area - each a plain sentence ("Overgrazed pasture -> thin residue -> erosion risk in the north strip"), with the stress percentages in the engine's own numbers, the last scouted date, and the enabling verb as a button.
- **Paged table** for a zone's cells: "Showing 26-50 of 213 cells · ordered by cell index", page size selector (10/25, clamped to the engine's 25 maximum with an "applied 25" note), previous/next by cursor, and a jump-to-zone picker. A failed read keeps the last good page on screen with an inline reason.
- **Fidelity badge:** "Realism" or "Standard" beside every zone surface, with a tooltip of what each adds; the Hud's hardcoded "Standard · scored" is replaced by the real ruleset and lens.
- **Briefing card:** the day recap repeats the zone alert with the same numbered chain, not a generic warning, and expands into the full detail.
- **Act on zone:** the detail sheet offers Rest, Scout, Treat or Repair as the engine names them, with the standard preview and confirmation; after settlement the chain updates or collapses to "resolved".
- **Empty state:** "No zone alerts. Realism adds zone cause chains." with a link to the fidelity explanation.
- **Primary flow:** map -> zone card -> cause chain -> affected cells -> page through -> act -> chain resolves -> table refreshes.
- **Manual:** zone, grid and herd pickers plus limit and cursor fields become a labelled form section, with the last range line kept visible.
- **AI cockpit:** job view lists each paged read - cursor, limit, returned count, total - and a "covered without gaps" check computed from the page set.

## Data and server needs

- Type `TurnContext.alerts` zone entries with `type`, `severity` (info/warn/critical), `causeChain: string[]`, `zoneId`, `fieldId`, `requires` and `enablingTool` instead of `readonly unknown[]` (`protocol.ts:1197`).
- Keep `zoneId`/`fieldId` in `zoneBriefingAlerts` (`zone-observation.ts:38-60`); do not translate critical to high before the UI can show the original label.
- Add a zone board projection or a `desks.zone` view with per-zone severity, cause, cell count and assigned crew; the raw `FarmState.zones` is not in `TurnContext`.
- Expose `get_zone_detail`'s `cells`, `cellsTotal`, `nextCursor`, `grid` and `sensor` note through a typed route or desk so the table never re-derives totals (`observability.ts:1360-1385`).
- Expose `get_zone_alerts`'s `total`/`nextCursor` (`observability.ts:1556-1569`) so a capped alert list is disclosed.
- Carry the applied fidelity/ruleset label in `TurnContext.session` or the manifest view rather than hardcoding it (`farm-summary.tsx:39`, `run-config.ts:241`).
- The AI job view needs paged-read accounting in the job event stream, not scraped from logs.

## Accessibility

- The paged table is a keyboard grid with a visible focus cell; Page Up/Down move by page and Home/End by first/last.
- Severity and fidelity are icon plus text, never colour alone.
- Cell coordinates, counts and page ranges use tabular figures with units.
- Reduced motion removes page transitions; rows swap in place (`global.css:216-226`).
- Cause chains use short sentences and give a zone id a friendly name on first use.
- The detail sheet traps focus and restores it to the zone card (`useFocusTrap`), and a failed page read announces politely.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm is divided into zones and that a large table can have pages.
- **Likely misconception:** "The page I see is the whole zone." The range line and page controls teach that it is one slice of a total, and the stable order makes the rest predictable.
- **First success:** following a cause chain from an alert to the exact cells and acting on them.
- **Teaching order:** zone alert -> cause chain -> paged table -> page-size cap -> fidelity badge -> full-zone audit.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); paging and changing page size there never change the farm.

## Usability risks

- **A page drops or duplicates cells** - prevention: a stable order and a range line checked against the engine total; recovery: the duplicate or gap is highlighted and reported, and the zone action stays available.
- **A cause chain is flattened in the briefing** - prevention: the briefing card renders the same numbered chain as the detail; recovery: expand from the briefing to the full detail.
- **Realism detail is read as Standard** - prevention: a truthful fidelity badge on every zone surface; recovery: switch the comparison view.
- **Trust risk: the page total is a UI guess** - prevention: the total always comes from the engine's paged read; recovery: the range line shows the returned count beside it and a mismatch files a report.

## Emotional experience and pacing

- **Before:** curiosity about a corner of the farm the player rarely visits.
- **During:** the satisfying order of a table that never loses its place.
- **After:** understanding - the player knows why, not just where.
- **Peak and ending:** the peak is tracing a cause chain to its root and fixing it; the ending is a clean zone board. Remove the feeling of a map that hides its own cells.

## Juice and feedback moments

- **Cause chain resolves** (level 2): the numbered steps collapse into one "resolved" line; reduced motion: instant collapse; sound: soft tick, opt-in.
- **Page turn** (level 1): the range line updates and the first row takes focus; reduced motion: instant; sound: none.
- **Zone clears** (level 3): the zone card empties and the map settles; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Is a 25-cell page (the engine maximum) the right size for a student, or should the UI offer a smaller default?
- Should cause chains appear in Standard as a generic hint, or stay entirely Realism-only?
- How can a player verify "every cell exactly once" without auditing by hand - a coverage check, a checksum, both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every zone alert shows a cause chain and a severity in Realism, and the briefing preserves both without flattening them.
- [ ] Page size is clamped to the published maximum and an invalid limit or cursor is refused with a plain reason and the applied value.
- [ ] Walking every page of a large zone shows each cell exactly once in a stable order, with the range line matching the rows.
- [ ] Standard observations are unchanged whether or not the Realism module is present, and the fidelity badge states which mode produced the detail.
- [ ] A zone alert names the tool that can act on it and opens it with the zone preselected.
- [ ] A failed page read keeps the previous page visible.

## Core dependencies (out of scope)

- Zone boundaries, cells and cause-chain construction are engine-owned.
- The page-size cap, cursor math and limit clamping are engine contract.
- Which zones exist only in Realism is engine simulation.
- If Standard changes when the Realism module is present, that is an engine isolation fix, not a UI toggle.
- Per-zone stress, health and withdrawal truth stay engine state; the UI only displays what the observation publishes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/farm-board.tsx:118-330` has no zone layer, so a zone alert cannot point at a place on the map even though `ZoneAlert` carries `zoneId` and `fieldId` (`zone-observability.ts:473-495`).
  - `src/farmbench/engine/realism/zone-observation.ts:38-60` discards `zoneId`, `fieldId` and the structured `causeChain`, keeping only a joined message - the briefing flattens exactly what the prompt says must survive.
  - `src/_astro/src/components/game/journal-panel.tsx:346-360` is the only Guided zone surface: ten flat strings, no severity, no day, no tool, no detail.
  - `src/_astro/src/components/play/evidence-lists.tsx:92-115` guesses a category from the message text instead of reading the zone alert type that the engine already knows.
  - No component reads `TurnContext.fields[].zones` (`observe.ts:1008-1016`), so even the zone inventory is invisible.
  - The generic tool form can send `zoneId`, `cursor` and `limit` to `get_zone_detail` (the registry tool declares no hand-written schema, `observability.ts:1226-1240`), but there is no zone picker, no range line, no page controls and no applied-limit echo.
  - `src/_astro/src/components/game/farm-summary.tsx:39` asserts "Standard · scored" in every Guided header, contradicting the single realism ruleset and any observability lens - a fidelity badge that can lie is worse than none.
  - No surface shows `get_zone_alerts`'s `total`/`nextCursor` (`observability.ts:1556-1569`), so the 25-row cap on zone alerts is invisible.
  - The AI cockpit's job view has no per-read accounting of cursor, limit or returned count.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
