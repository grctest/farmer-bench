# Cross-domain alert - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already fans every domain into one severity-ordered alert list and Manual's `AlertList` shows severity badges, a category and resolving-tool chips, but the Guided Farm has no Alert Tray with severity groups, source attribution, duplicate inspection, a late-domain notice or cap disclosure, and no alert can be acknowledged or acted on in place.

## What the prompt asks for

- One merged feed keeps severity order through the merge and any later sort: critical above warning above information.
- Duplicate ids collapse into one row without losing the distinct alerts behind them.
- A critical alert from a domain that only activates late still reaches the merged tray.
- Every alert names the domain, zone or system that raised it.
- Every critical alert names the tool that resolves it.
- If the merged tray is capped, the player knows what was cut and can still reach it.
- The tray groups by severity with per-severity counts and a merged total, and never hides a group's first occurrence.
- An alert detail shows the cause chain, severity, source feed, day raised and resolving tool.
- A late-domain banner announces the first alert from a newly active domain with a jump to it.
- A duplicates view ("One problem, 3 reports") lists each merged id and its source and can split a bad merge.
- A per-feed toggle shows one source feed beside the merged view.
- Acknowledge is free, marks an alert seen without resolving it, and a dimmed acknowledged row stays until it resolves.
- The cap footer states how many alerts are not shown and by what rule.
- Re-ranking preserves scroll position and highlights an arriving critical instead of stealing focus.
- Crew and automation alerts arrive through the same feeds, name the job that raised them, and a suppressing job shows a suppression count.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One merged feed across domains | partial | partial | no | The engine merges roughly forty domain builders into `allAlerts` (`observe-views.ts:4386-4458`); Guided renders it in the journal Alerts tab (`journal-panel.tsx:346-360`); Manual renders it in `AlertList` (`evidence-lists.tsx:143-231`); the AI screen has only logs and a timeline (`AIScreen.tsx:806-838`) |
| Severity order preserved | partial | partial | no | The engine sorts by `alertPriority` then id (`observe-views.ts:4475-4481`, `observe-alerts.ts:4065-4075`); Manual re-sorts with its own rank (`evidence-lists.tsx:172-176`); Guided shows no severity label at all |
| One alert per problem | no | no | no | No cause-based dedup anywhere; the merged list is one row per emitted id |
| Late-domain alert reaches the tray | partial | partial | no | Zone alerts are recomputed from state each turn and appended (`observe-views.ts:4389`, `zone-observation.ts:23-37`); no banner or activation concept is surfaced, though `domains` is published (`observe.ts:2282`, `3668`) |
| Source attribution | partial | partial | no | `AlertObservation.kind` is only `event | work_order | finance` (`observe.ts:1692-1730`); Manual infers a category from message text (`evidence-lists.tsx:92-115`); zone alerts drop their structured `zoneId`/`fieldId` in the mapping (`zone-observation.ts:38-60`, while `zone-observability.ts:473-495` carries them) |
| Act from the alert | partial | yes | no | Manual renders an `enablingTool` chip that opens the tool (`evidence-lists.tsx:124-141`, `216`); Guided suggestions create "Handle <tool>" with no `actionId`, so the row is inert (`suggestions.ts:291-305`) |
| Complete under a cap | no | partial | no | Guided slices to ten silently (`journal-panel.tsx:352`) and the Office to six (`office-dialog.tsx:375`); Manual shows six then "Show all N" (`evidence-lists.tsx:178`, `224-231`); the engine itself caps nothing |
| Severity groups with counts | no | no | no | Only a flat list; Manual's subtitle counts total and actionable (`evidence-lists.tsx:200-207`) |
| Alert detail sheet | no | no | no | No detail component; a row is a message plus badges |
| Duplicates inspection | no | no | no | No merged-id view or split affordance exists |
| Per-feed toggle | no | no | no | No source-feed filter; Manual filters actionable/all only (`evidence-lists.tsx:154-170`) |
| Empty state | yes | yes | no | "No alerts." (`journal-panel.tsx:348`, `evidence-lists.tsx:199`) |
| Merged counts reconcile with feeds | no | partial | no | No per-feed counts exist; Manual reports total and actionable (`evidence-lists.tsx:202-206`) |
| Zone map highlight for spatial alerts | no | no | no | The farm map draws fields, herds and buildings only (`farm-board.tsx:118-330`); herd tiles show heat/bedding/withdrawal text (`farm-board.tsx:102-108`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/journal-panel.tsx:346-360` renders alerts as bare `summaryOf(alert)` strings, sliced to ten (`:352`) while the tab count is the full length (`:65`) - an undisclosed cap with no severity, source, day or tool.
- `src/_astro/src/components/game/office-dialog.tsx:375` slices alerts to six for the overview and `:615-635` repeats the same flat text.
- Nothing in the client reads `AlertObservation.requires`, `deadlineDay`, `lossPerDayCents`, `expiresAtTick` or `data`; only message, severity and enablingTool survive (`evidence-lists.tsx:73-90`).
- `zoneBriefingAlerts` (`src/farmbench/engine/realism/zone-observation.ts:38-60`) flattens the cause chain into the message string and drops `zoneId`/`fieldId`, so the tray cannot highlight the zone even though `ZoneAlert` carries them (`zone-observability.ts:473-495`).
- `src/_astro/src/game/suggestions.ts:291-305` turns an alert into "Handle <tool>" without an `actionId`; the panel can only open an action by id, so the suggestion does nothing.
- No acknowledge state exists; an alert disappears only when the engine stops emitting it.
- No late-domain activation signal reaches the client, though `domains` exists in the observation (`observe.ts:2282`, `3668`).
- The farm map has no alert overlay: a zone or field alert is not spatially located anywhere (`farm-board.tsx:118-330`).

## Proposed UX

- **Alert Tray** becomes the primary alert surface above the journal: a header line - "2 critical · 5 warnings · 9 info · 16 total" - where each count is a filter chip, and a body of severity groups.
- **Critical group** is always expanded and first; each row carries a source glyph (animal, crop, machine, money, zone), a one-line cause, the day and an action chip naming the resolving verb ("Scout field", not `scout_field`).
- **Warning and info groups** are collapsible only after their first occurrence; collapsing leaves the count visible.
- **Alert detail sheet** opens on row click: severity as icon plus word, source feed, day raised, the cause chain as numbered plain sentences, the resolving action's cost and consequence from the existing preview, and a primary Resolve button that opens the mapped action with the entity preselected.
- **Acknowledge** in the row menu dims the row and keeps it in place until it resolves; it is free and says so, and the acknowledged set is per session.
- **Duplicates view** in the tray footer groups rows by cause and shows "One problem, 3 reports" with each id and source; a Split action separates them when the merge is wrong.
- **Per-feed toggle** in the toolbar filters to one source while the merged counts stay in the header.
- **Late-domain banner** appears once when a domain that was inactive last turn raises its first alert - "Processing zone is now active - first alert: grain dryer temperature." - with a jump link, then the alert joins the normal order.
- **Cap footer** whenever the display budget hides rows: "Showing 20 of 34. Older info alerts are folded - open All alerts."
- **Empty state:** "No alerts. The tray will fill as the farm runs." with a link to the farm map.
- **Primary flow:** tray badge -> severity scan -> open a critical -> read cause and source -> resolve with preview -> the row clears, counts drop, and the day recap reports the source's noise.
- **Manual:** keep `AlertList`, add a merged/per-feed toggle and a duplicates inspector beside the existing actionable/all filter.
- **AI cockpit:** job view gets a per-feed table - feed, count, merged order, duplicates collapsed and any alert dropped by a cap.

## Data and server needs

- Type `TurnContext.alerts` (currently `readonly unknown[]`, `protocol.ts:1197`) as `AlertView { id, kind, severity, message, enablingTool?, requires?, deadlineDay?, expiresAtTick?, data?, source?, zoneId?, fieldId?, herdId?, raisedDay? }`.
- Keep the engine's `alertPriority` order as the delivered order (`observe-views.ts:4475-4481`); the UI must never re-sort by message length or insertion.
- Publish a stable per-feed count and a cause/merge key from the engine so the tray reconciles without re-parsing messages.
- Carry `zoneId`, `fieldId` and the herd id through `zoneBriefingAlerts` (`zone-observation.ts:38-60`) instead of only inside the message text.
- Disclose any cap the engine applies, and the full count beside the visible slice; today the cap is frontend-only and silent.
- If acknowledge must survive a reload or be visible to the AI, it needs a server field; a client-only localStorage set is acceptable only while it is labelled as such.
- Reuse `POST /api/sessions/:sessionId/preview` and `/turn` (`routes/sessions.ts:94-133`) for acting from an alert.

## Accessibility

- The tray is a keyboard list with severity headings, Enter to open, Escape to close the sheet, and focus that survives a re-rank.
- Severity is icon plus word plus count, never colour alone; the source glyph is decorative and the source name is text.
- Cause chains are plain sentences; ids appear in mono but are never required to understand the row.
- Counts and money use tabular figures; the header count is `aria-live="polite"` and announces only the delta, not the whole tray.
- Reduced motion removes the re-rank pulse; rows settle into their new order (`global.css:216-226`).
- The detail sheet traps focus and restores it to the originating row (`useFocusTrap`).

## Player mental model and learnability

- **Prerequisites:** the student knows different parts of the farm can have problems at once and that an alert is a report, not a verdict.
- **Likely misconception:** "More alerts means more problems." The duplicates view and the severity groups teach that several reports can be one cause and that not every row is urgent.
- **First success:** resolving a critical alert that arrived from a domain the player just started using.
- **Teaching order:** one feed -> severity groups -> source labels -> resolve action -> duplicates -> late-domain banner -> cap footer.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); a seeded alert storm there plus free acknowledge, filtering and inspection teaches the tray without changing the farm.

## Usability risks

- **A critical alert is buried below routine ones** - prevention: the critical group is pinned and the engine order is preserved; recovery: the row re-ranks in place and the detail states the true severity, with an ordering report if the source disagrees.
- **Duplicates crowd out distinct alerts** - prevention: dedup by cause with every id retained; recovery: the duplicates view splits them and the split is journaled.
- **A late-activating domain is invisible** - prevention: the late-domain banner and the per-feed list include it from its first alert; recovery: the per-feed history shows the domain's earlier silence.
- **Trust risk: the tray looks complete but is capped** - prevention: the cap footer is always shown when active and the header shows the full total; recovery: All alerts and the per-feed view reach the rest.

## Emotional experience and pacing

- **Before:** alert fatigue mixed with hope that the tray is honest.
- **During:** fast triage - the eye lands on the critical group first, then reads source and cause.
- **After:** control when the tray empties; focused concern when one critical remains.
- **Peak and ending:** the peak is catching a late-domain critical before it costs; the ending is the day recap's noise summary. Remove the fear of missing something important.

## Juice and feedback moments

- **Critical arrives** (level 2): the critical header count ticks and the group takes one short pulse; reduced motion: count only; sound: one low note, opt-in.
- **Alert resolved** (level 2): the row collapses, the group count drops and the next row takes its place; reduced motion: instant removal; sound: soft tick, opt-in.
- **Quiet tray in the day recap** (level 3): the recap shows a calm "no alerts today" line; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- How many merged alerts can a player scan before the tray stops being read, and should the display budget be a player setting?
- Should acknowledge ever hide a row, or only dim it until it resolves?
- Do students read "critical" as "the farm is dying", and does the copy need a softer word for the zone alerts the engine maps to high?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Critical alerts always appear above warnings, which appear above information, in every rendered mode.
- [ ] Duplicate ids collapse into one row and the distinct alerts behind them remain inspectable and splittable.
- [ ] A critical alert from a domain that activates late appears in the merged tray in a seeded run, and its first arrival is announced once.
- [ ] Every critical alert names its resolving tool in player language and opens it with the entity preselected.
- [ ] Any cap on the merged tray is disclosed with the number and rule of what was cut.
- [ ] The merged counts reconcile with the per-feed counts.
- [ ] An acknowledged alert stays visible and dimmed until it resolves.

## Core dependencies (out of scope)

- Each source feed and its severity labels are engine-owned.
- The fan-in order, sort and any cap applied after merging are engine contract.
- Zone alert cause chains and the structured zone ids come from the zone observability engine.
- Crew and automation suppression accounting is engine state; the UI can only display a count the engine publishes.
- If a critical alert never reaches the merged list, that is an engine fix, not a UI re-sort.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/journal-panel.tsx:346-360` renders alerts as bare `summaryOf(alert)` strings, sliced to ten (`:352`) while the tab count is the full length (`:65`) - an undisclosed cap with no severity, source, day or tool.
  - `src/_astro/src/components/game/office-dialog.tsx:375` slices alerts to six for the overview and `:615-635` repeats the same flat text.
  - Nothing in the client reads `AlertObservation.requires`, `deadlineDay`, `lossPerDayCents`, `expiresAtTick` or `data`; only message, severity and enablingTool survive (`evidence-lists.tsx:73-90`).
  - `zoneBriefingAlerts` (`src/farmbench/engine/realism/zone-observation.ts:38-60`) flattens the cause chain into the message string and drops `zoneId`/`fieldId`, so the tray cannot highlight the zone even though `ZoneAlert` carries them (`zone-observability.ts:473-495`).
  - `src/_astro/src/game/suggestions.ts:291-305` turns an alert into "Handle <tool>" without an `actionId`; the panel can only open an action by id, so the suggestion does nothing.
  - No acknowledge state exists; an alert disappears only when the engine stops emitting it.
  - No late-domain activation signal reaches the client, though `domains` exists in the observation (`observe.ts:2282`, `3668`).
  - The farm map has no alert overlay: a zone or field alert is not spatially located anywhere (`farm-board.tsx:118-330`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
