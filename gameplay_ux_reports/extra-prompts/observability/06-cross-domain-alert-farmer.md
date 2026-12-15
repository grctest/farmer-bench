# Cross-domain alert tray - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already fans every domain into one severity-ordered list and the Guided Farm orders and de-duplicates it in the journal, but there is no Alert Tray: no severity groups with counts, no source attribution beyond `kind`, no duplicates inspection, no late-domain banner, no per-feed view, no acknowledge, and no cap rule beyond "Showing 10 of N".

## What the prompt asks for

- One merged feed keeps severity order through the merge and any later sort: critical above warning above information.
- Duplicate ids collapse to one row without losing the distinct alerts behind them.
- A critical alert from a domain that activates late in the season still reaches the merged tray.
- Every alert names the domain, zone or system that raised it.
- Every critical alert names the tool that resolves it.
- A capped tray discloses what was cut and how to reach it.
- Severity groups with per-severity counts and a merged total; a group's first occurrence is never hidden.
- An alert detail with cause chain, severity, source feed, day raised and resolving tool.
- A late-domain banner for the first alert of a newly active domain, with a jump to it.
- A duplicates view ("One problem, 3 reports") listing each merged id and its source, able to split a bad merge.
- A merged/per-feed toggle beside the merged view.
- Acknowledge marks an alert seen for free without resolving it; the dimmed row stays.
- Re-ranking preserves scroll position and highlights an arriving critical without stealing focus.
- Crew and automation alerts use the same feeds, name their job, and a muting job shows a suppression count.
- An empty state and a day-recap alert summary complete the loop.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One merged feed across domains | partial | partial | no | Engine merges domain builders and sorts by `alertPriority` then id (`src/farmbench/engine/observe-views.ts:5005-5008`, `src/farmbench/engine/observe-alerts.ts:4689-4692`); journal Alerts tab renders it (`journal-panel.tsx:485-542`); no AI-surface alert feed exists |
| Severity order preserved | partial | partial | no | `orderAlerts` re-sorts by severity band and keeps engine order within a band (`alert-order.ts:43-60`); the Farm desk's "Needs you" instead orders alerts by arrival index `200 + index` (`farm-desk.tsx:154`), so a critical arriving late can sit below routine rows |
| One alert per problem | partial | partial | no | `orderAlerts` de-duplicates by `kind:id` or message and keeps the first row (`alert-order.ts:24-32,43-53`); the merged ids behind a collapse are discarded, not inspectable |
| Late-domain alert reaches the tray | partial | no | no | Zone alerts are recomputed each turn and merged (`zone-observation.ts:38-56`); active `domains` is published (`farm-desk.tsx:608-629`) but there is no activation event or banner |
| Source attribution | partial | partial | no | `AlertObservation.kind` is only `event | work_order | finance`; the row shows `kind:id` in mono (`game-ui.tsx:92-95`); zone `zoneId`/`fieldId` are dropped when the cause chain is flattened into the message (`zone-observation.ts:38-56` vs `zone-observability.ts:473-495`) |
| Act from the alert | partial | yes | no | Journal `AlertRow` opens the enabling tool when present (`journal-panel.tsx:516-530`, `GameScreen.tsx:1090`); the tool chip is hidden when `enablingTool` is absent |
| Complete under a cap | partial | partial | no | Journal slices to `ALERT_LIMIT = 10` and says "Showing 10 of N" (`journal-panel.tsx:485,504,535-539`); the Office overview slices to six with no cap line (`office-dialog.tsx:636`); Farm desk shows six then "more waiting" (`farm-desk.tsx:464,550-570`) |
| Severity groups with counts | no | no | no | Only a flat list; no per-severity group or merged total exists |
| Alert detail sheet | no | no | no | A row is a badge, message, tool chip and links; there is no detail surface with cause, source, day and action together |
| Duplicates inspection | no | no | no | Nothing shows which ids were merged or offers a split |
| Per-feed toggle | no | no | no | The journal filter is category-based (all/crops/animals/money) (`journal-panel.tsx:102-112`), not source-feed based |
| Acknowledge | no | no | no | No acknowledge state exists; a row disappears only when the engine stops emitting it |
| Re-rank without scroll loss | partial | no | no | Severity ordering is recomputed on each render, but there is no highlight, no scroll preservation and no live-region announcement |
| Merged counts reconcile with feeds | no | no | no | No per-feed counts exist to reconcile against |
| Empty state | yes | yes | no | "No alerts." (`journal-panel.tsx:498-500`); the Office has the same (`office-dialog.tsx:880-884`) |
| Day-recap alert summary | no | no | no | The recap shows only a count delta line from `describeFarmDelta` (`day-recap-dialog.tsx:248-337`, `feedback.ts:93-101`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/journal-panel.tsx:485-542` is a flat list, not a tray: no severity groups, no per-severity counts, no source labels, no detail sheet. Its cap line states the number but not the rule, and the tab count (`:69`) is the pre-dedup length while the list is post-dedup.
- `src/_astro/src/components/game/farm-desk.tsx:121-158` merges alerts by `enablingTool` into "Needs you" rows with `+N more`, which is a different merge rule from `alert-order.ts` - two surfaces can disagree about what "one alert" is.
- `src/_astro/src/game/alert-order.ts:24-32` keys duplicates by `kind:id` or message and drops the other ids silently; there is no way to see the 3 reports behind one row.
- `src/_astro/src/components/common/game-ui.tsx:58-120` renders `kind:id` as the only identity and never the source domain, day raised or cause.
- `src/farmbench/engine/realism/zone-observation.ts:38-56` flattens a zone cause chain into `[type] message Cause: a <- b` and downgrades `critical` to `high`, so a zone critical can never win the tray's top band.
- `src/_astro/src/components/game/day-recap-dialog.tsx:248-337` has no alert summary: the player ends the day without seeing which sources were noisy or dangerous.
- `src/_astro/src/components/game/farm-board.tsx:481-585` has no alert overlay, so a spatial alert cannot be located on the map.
- No acknowledge, suppression-count or late-domain state exists anywhere in the client.

## Proposed UX

- **Alert Tray** replaces the flat Alerts tab content above the journal: a header - "2 critical · 5 warnings · 9 info · 16 total" - where each count is a filter chip, and three groups in fixed order.
- **Critical group** is always expanded and first; each row shows a source glyph and word (Animal, Crop, Machine, Money, Zone), a one-line cause, the day, and one action chip with a player verb ("Scout field B4", never `scout_field`).
- **Warning and info groups** collapse only after their first occurrence; a collapsed group keeps its count and a one-line latest item.
- **Alert detail sheet** opens on row click: severity as icon plus word, source feed, day raised, the cause chain as numbered plain sentences, the resolving action's previewed cost and effect, and Resolve (opens the mapped action with the entity preselected) and Acknowledge.
- **Acknowledge** is free and says so; the row dims and stays labelled "acknowledged, still open" with its severity and action intact.
- **Duplicates view** in the footer groups by cause: "One problem, 3 reports", each id and source listed, with Split when the merge is wrong.
- **Per-feed toggle** filters to one source while the merged counts stay in the header, and a feed with nothing yet is listed as "quiet", never missing.
- **Late-domain banner** appears once when a previously inactive domain raises its first alert - "Processing zone is now active - first alert: grain dryer temperature." - with a jump link, then the alert joins the normal order.
- **Cap footer** whenever the display budget hides rows: "Showing 20 of 34 - older info alerts are folded. Open All alerts or a source feed."
- **Re-rank** keeps scroll position, pulses the critical group once and announces the new count in a polite live region.
- **Primary flow:** tray badge -> severity scan -> open a critical -> read cause and source -> resolve with the standard preview -> the row clears, counts drop, the day recap names the source.
- **Manual:** keep the flat list for speed, add merged/per-feed toggle, a duplicates inspector, and a severity filter that keeps header counts.
- **AI cockpit:** the job view gets a per-feed table - feed, emitted, merged, collapsed duplicates, dropped by cap - so the operator can audit the merge.

## Data and server needs

- Type `TurnContext.alerts` (currently `readonly unknown[]`, `protocol.ts:4183`) as an `AlertView` with `id`, `sourceFeed`, `severity`, `message`, `causeChain?`, `enablingTool?`, `raisedDay`, `zoneId?`, `fieldId?`, `herdId?`, `mergeKey?`, `mergedIds?`, `suppressedCount?`.
- Keep the engine's `alertPriority` order as the delivered order; the UI must never re-sort by arrival.
- Publish per-feed counts and the merge key from the engine so the tray reconciles without re-parsing messages.
- Carry structured `zoneId`/`fieldId` and the original severity through `zoneBriefingAlerts` instead of folding them into the message.
- Publish a domain-activation signal (first-alert event or previous-active set) for the late-domain banner.
- Carry the cap reason (slice limit, notice cap) as a field rather than only a rendered sentence.

## Accessibility

- The tray is a keyboard list: severity groups are headings, Up/Down move, Enter opens, Escape closes the sheet and returns focus to the row.
- Severity is icon plus text plus count, never colour alone; the source glyph has a text label.
- Counts and days use tabular figures; the header count is an `aria-live="polite"` region so a re-rank is announced without stealing focus.
- Reduced motion removes the critical pulse; the count and the row position still change.
- At 360 px the tray is one column with no horizontal scroll, the source, severity and action chip wrap under the cause line, and every row keeps a 44 px target.
- With the detail sheet open, axe should find no serious or critical violations and a row's accessible name should read "Critical - Dairy pen 2 - low residue", never the raw alert id alone.

## Player mental model and learnability

- **Prerequisites:** the player knows several parts of the farm can have problems at once and that a badge is a count, not a score.
- **Likely misconception:** "More alerts means more problems." The duplicates view teaches that several reports can share one cause, and the severity groups teach that not every row is urgent.
- **First success:** resolving a critical that arrived from a domain the player just unlocked.
- **Teaching order:** one source feed -> severity groups -> source labels -> duplicates -> late-domain banner -> cap footer.
- **Safe practice:** practice mode with a seeded alert storm; acknowledge and inspection never change the farm.

## Usability risks

- **A critical alert is buried below routine ones** - prevention: severity is the first sort key on every surface, including "Needs you"; recovery: the tray re-ranks and the detail states the true severity.
- **Duplicates crowd out distinct alerts** - prevention: merge by cause with all ids retained; recovery: the duplicates view splits them.
- **A late-activating domain is invisible** - prevention: the banner and the source filter include quiet feeds; recovery: the per-feed view shows its history.
- **Trust risk: the tray looks complete but is capped** - prevention: the cap footer is always shown when active and states the rule; recovery: the per-feed view and the map still expose the rest.
- **An acknowledged alert reads as resolved** - prevention: the dimmed row keeps "acknowledged, still open", its severity and its action; recovery: reopening restores the detail.
- **A severity filter hides a critical** - prevention: each chip shows its hidden count and critical cannot be filtered away silently; recovery: clearing the filter restores it and the header count shows what was hidden.

## Emotional experience and pacing

- **Before:** alert fatigue mixed with the hope that the tray is honest.
- **During:** fast triage - the critical rows are where the eye lands, and the source word tells the player whose problem it is.
- **After:** control when the tray empties; focused concern when exactly one critical remains.
- **Peak and ending:** the peak is catching a late-domain critical before it costs; the ending is the day recap that names which sources were noisy. Remove the fear of missing something important.

## Juice and feedback moments

- **Critical arrives** (level 2): the critical group takes one short pulse and its count increments; reduced motion: count only; sound: one low note, opt-in.
- **Alert resolved** (level 2): the row clears and the group count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Quiet day** (level 3): the tray shows a calm empty state inside the day recap; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- How many alerts can the tray show before a player stops reading it, and does that differ between a student and an operator?
- Should acknowledging ever hide an alert, or only dim it until it resolves?
- Do students read "critical" as "the farm is dying", and does the copy need to be softer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Critical alerts always appear above warnings, which appear above information, on every surface.
- [ ] Duplicate ids collapse into one row and the distinct alerts behind them remain inspectable.
- [ ] A critical alert from a domain that activates late appears in the merged tray in a seeded run.
- [ ] Every critical alert names its resolving tool.
- [ ] Any cap on the merged tray is disclosed with the number and rule of what was cut.
- [ ] The merged counts reconcile with the per-feed counts.
- [ ] A filtered tray still shows the merged severity counts, so a hidden critical is never mistaken for a resolved one.
- [ ] An acknowledged-but-unresolved alert stays visible as a dimmed row with its severity and its action.
- [ ] The detail sheet shows a receipt with before/after group counts and the cost of the resolving action.
- [ ] No raw alert id, feed id or JSON appears in a row; ids live only in a technical-details disclosure.
- [ ] At 360 px the tray has no horizontal overflow, rows keep 44 px targets, and axe is clean with the detail sheet open.

## Core dependencies (out of scope)

- Each source feed and its severity labels are engine-owned.
- The fan-in order, sort and any cap applied after merging are engine contract.
- Zone alert cause chains come from the zone observability engine.
- If a critical alert never reaches the merged list, that is an engine fix, not a UI re-sort.
