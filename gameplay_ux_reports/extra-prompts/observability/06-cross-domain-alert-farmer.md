# Cross-domain alert tray - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported, and not yet trustworthy as a tray. The engine already fans every domain into one list, merges it by id and sorts it critical-first (`src/farmbench/engine/observe.ts:4679-4687`), and several Guided Farm surfaces read that list (`journal-panel.tsx:74`, `farm-desk.tsx:128`, `office-dialog.tsx:722`). But there is no Alert Tray: no severity groups or counts, no source attribution beyond `kind:id`, no detail sheet, no duplicates inspection, no per-feed view, no acknowledge, no late-domain banner, and no cap rule with a route to what was cut. The Home queue actively ranks alerts below ordinary deadlines and work orders and merges alerts by `enablingTool`, so a critical can be buried and mislabelled. Manual mode has the best alert surface in the app (a filterable `AlertList`), but it does not deduplicate and uses a different severity map.

## What the prompt asks for

- One merged feed that keeps critical above warning above information through the merge and any later sort.
- Duplicate ids collapse to one row without losing the distinct alerts behind them; a bad merge can be split.
- A critical from a domain that activates late still reaches the tray, announced once by a banner; quiet feeds stay listed.
- Every alert names the domain, zone or system that raised it; every critical names the tool that resolves it.
- A tray header with per-severity counts and a merged total; a group's first occurrence is never hidden.
- An alert detail with cause chain, severity, source feed, day raised, resolving tool and the consequence preview.
- Acknowledge marks an alert seen for free and leaves a dimmed, still-open row with its severity and action.
- A merged/per-feed toggle, a duplicates view ("One problem, 3 reports") and a severity filter that keeps the merged counts visible.
- Any cap discloses how many alerts are hidden, by what rule, and how to reach them.
- Re-ranking preserves scroll position and highlights an arriving critical without stealing focus.
- A day-recap alert summary that names noisy and dangerous sources, plus an honest empty state.
- Manual: source and severity pickers, merged/per-feed toggle, dedup inspection.
- AI cockpit: per feed, its alert count, the merged order, duplicates collapsed and what the cap dropped.
- Crew and automation alerts name the job that raised them; a muting job shows a suppression count.
- Accessibility: keyboard list with group headings, icon plus text plus count, tabular figures, reduced motion, 360 px with 44 px targets, axe clean with the sheet open.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One merged feed across domains | partial | partial | no | Engine merges by id and sorts by priority (`observe.ts:4679-4687`); Journal, Home and Office read `context.alerts` (`journal-panel.tsx:74`, `farm-desk.tsx:128`, `office-dialog.tsx:722`); Manual has its own list (`PlayScreen.tsx:1030`); storage and nursery render separate desk slices (`storage-desk.tsx:777-779`, `nursery-card.tsx:273-286`); `AIScreen.tsx:61-739` has no alert feed. |
| Severity first through merge and later sorts | partial | partial | no | Journal re-sorts by severity (`alert-order.ts:47-57`); Home does not sort alerts at all - it slots them at `200 + index` after deadlines and work orders (`farm-desk.tsx:118,161`); Manual uses a different rank map (`evidence-lists.tsx:69-76,131-135`); Office keeps engine order (`office-dialog.tsx:722`). |
| One alert per problem, distinct alerts preserved | partial | no | no | Engine by id, highest severity wins (`observe-alerts.ts:4686-4704`); Journal by `kind:id` or message, first wins (`alert-order.ts:28-36`); Home and Suggestions by `enablingTool` (`farm-desk.tsx:124-147`, `suggestions.ts:412-429`); Manual does not merge (`evidence-lists.tsx:224`); collapsed ids are never shown anywhere. |
| Late-domain critical reaches the tray | no | no | no | Domains are the current active set only (`active-domains.ts:11-35`, `farm-desk.tsx:622-643`); no activation event, banner or quiet-feed list; alerts carry no domain or feed field (`observe.ts:2005-2041`); no seeded run. |
| Attribute the source | partial | partial | no | `kind` is only `event`, `work_order` or `finance` (`observe.ts:2007`) and is printed as `kind:id` (`game-ui.tsx:92-96`); zone ids and `causeChain` exist in `data` but no component reads `causeChain` (`zone-observation.ts:57-67`); desks re-derive ownership by JSON regex or substring (`security-desk.tsx:55-60,955-972`, `herd-plan.ts:703-730`). |
| Act from the alert with entity preselected | partial | partial | no | The tool chip opens the action (`game-ui.tsx:103-114`, `journal-panel.tsx:782-783`) but Home's `useToolByName` passes no prefill (`GameScreen.tsx:504-507`); Office passes no `onOpenTool` at all (`office-dialog.tsx:989`); Manual opens by tool name with no prefill (`PlayScreen.tsx:355-358`). |
| Complete under a cap, with rule and route | partial | partial | partial | Journal 10 rows, number only, no way to expand (`journal-panel.tsx:739,758,789-793`); Office silently slices 6 (`office-dialog.tsx:722`); Home shows 6 then a fold (`farm-desk.tsx:474-475,562-582`); Manual shows 6 then Show all (`evidence-lists.tsx:245,317-325`); History lists ids dropped from the agent prompt (`history-desk.tsx:392-419`). |
| Severity groups with counts | no | no | no | No group heading or per-severity count exists; only per-row badges. |
| Alert detail sheet | no | no | no | Rows are inline only (`game-ui.tsx:64-136`); `causeChain`, `deadlineDay` and `lossPerDayCents` are unread. |
| Duplicates inspection | no | no | no | No surface shows merged ids or offers a split. |
| Per-feed toggle and quiet feeds | no | no | no | Journal filter is a category dropdown (`journal-panel.tsx:117-127`); the domains disclosure lists active domains only (`farm-desk.tsx:622-643`). |
| Acknowledge | no | no | no | No alert ack state exists; the integrity desk's finding ack is a separate feature (`integrity-desk.tsx:1204-1206,1287-1292`). |
| Re-rank without scroll loss, announced | partial | no | no | Order is recomputed each render, but there is no highlight, scroll preservation or dedicated live summary; the whole tab is one `aria-live` section (`journal-panel.tsx:129`). |
| Merged counts reconcile with feeds | no | no | no | No per-feed counts exist to reconcile against. |
| Empty state | yes | yes | no | "No alerts." (`journal-panel.tsx:752-754`, `office-dialog.tsx:955-958`, `evidence-lists.tsx:289-290`). |
| Day-recap alert summary | no | no | no | Only a signed count line from `describeFarmDelta` (`feedback.ts:94-102`, `day-recap-dialog.tsx:268`, `day-clock.tsx:109-113`). |
| Workers and automation attribution | no | no | no | Alerts carry a work-order status but no job id or suppression count (`observe.ts:2005-2041`); the recap lists automation executions only (`day-recap-dialog.tsx:92-140`). |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

Resolved since the last run: the zone cause-chain severity downgrade. The old report found that `zoneBriefingAlerts` flattened a zone chain and downgraded `critical` to `high`; today it keeps `critical`, maps only zone `warn` to `medium` and `info` to `low`, and carries `causeChain` plus structured `zoneId`/`fieldId` in `data` (`src/farmbench/engine/realism/zone-observation.ts:49-67`). The fix stops at the data: the tray still prints the flattened message and never reads the structured fields. Everything else from the last run reproduces - the flat list, the per-tool Home merge, the silent dedup, the absent acknowledge, late-domain and recap states - and the Farm desk has since humanised its tool button (`farm-desk.tsx:555` via `tool-labels.ts:80-86`) without changing its merge rule. The Manual surface has the best alert list in the app: an actionable/all filter, severity badge, tool chip and expand-all (`evidence-lists.tsx:217-329`).

- [Critical] **Home ranks alerts below ordinary deadlines and work orders, then merges them by tool.** `needsYouRows` gives alerts `urgency: 200 + index` (`farm-desk.tsx:161`) while deadlines use `daysUntil` (`:118`) and work orders use overdue/paused days (`:86`), so a deadline 30 days out outranks a critical alert; the default Home tab then slices to six rows (`:474-475`). The same loop merges every alert sharing an `enablingTool` into the first row, keeps the first severity and appends `+N more` (`:124-165`) - a critical sharing a tool with an earlier medium row renders as "medium · +1 more". The merge key differs from the Journal's (`alert-order.ts:28-36`) and the engine's id merge (`observe-alerts.ts:4686-4704`), so "Needs you (N)" and "alerts (N)" count different things.
- [High] **There is no Alert Tray - the only merged alert list is a flat 10-row slice with no groups or counts.** `AlertsTab` renders one unordered list (`journal-panel.tsx:741-796`) with no severity headings, per-severity counts, merged total or source label; `ALERT_LIMIT = 10` slices it (`:739,758`) with no expand control, so row 11 is unreachable in Guided Farm. The footer compares the pre-dedup filtered length with the slice (`:789`): 20 reports that dedupe to 10 say "Showing 10 of 20" when none are hidden, and 9 reports that dedupe to 5 say nothing while 4 reports are hidden. The tab count is `context.alerts.length` before the category filter (`:84`), so it can say "alerts (20)" while the list contains 3.
- [High] **Four surfaces merge the same feed four ways and none shows what was merged.** Engine: by `id`, highest severity wins, collapsed ids discarded (`observe-alerts.ts:4686-4704`). Journal: by `kind:id` else message, first row wins (`alert-order.ts:28-36,47-57`) - the same id under two kinds stays two rows (asserted in `tests/alert-order.test.ts:18-26`) while two distinct alerts with identical messages collapse to one. Home and Suggestions: by `enablingTool` (`farm-desk.tsx:124-147`, `suggestions.ts:412-429`). Manual: no merge (`evidence-lists.tsx:224`). No surface lists the ids behind a collapse or offers a split.
- [High] **A shared alert row names only `kind:id`, never the domain, zone or system.** `AlertRow` prints `kind:id` in mono (`game-ui.tsx:92-96`); `kind` is only `event | work_order | finance` (`observe.ts:2007`). The zone reader now preserves `causeChain` and `data.zoneId`/`fieldId` (`zone-observation.ts:57-67`), but no component reads `causeChain` (zero grep hits) and the message still embeds `[ZONE_STRESS_ALERT] ... Cause: a <- b` (`zone-observation.ts:49`). Per-desk ownership is re-derived by string matching - JSON regex for security (`security-desk.tsx:55-60,955-972`), substring for herds (`herd-plan.ts:703-730`) - so one alert can be counted on two desks or none.
- [High] **A domain that activates late has no signal.** `context.domains` is the current active set only (`active-domains.ts:11-35`), rendered in a collapsed disclosure that honestly says inactive domains are not reported (`farm-desk.tsx:622-643`). There is no previous set, first-alert event, banner or quiet-feed entry, and an alert carries no domain or feed field to join on. The example domain ("processing") is not in `activeDomains` at all, and no fixture or test seeds a late-domain critical.
- [High] **There is no alert detail.** A row is a badge, a mono id, the message and chips (`game-ui.tsx:89-133`); cause, source, day raised, consequence and action never appear together. Published fields go unread: `causeChain` (`zone-observation.ts:57`), `deadlineDay`, `lossPerDayCents`, `data` (`observe.ts:2019-2026`). Day raised cannot be shown at all - `AlertObservation` has no day field (`observe.ts:2005-2041`) - so half of this needs the engine.
- [High] **Alerts cannot be acknowledged.** The only acknowledge pattern is for integrity findings (`integrity-desk.tsx:1204-1206,1287-1292`); no alert state, row menu or dimmed "acknowledged, still open" row exists. An alert disappears only when the engine stops emitting it, so "seen" and "fixed" are indistinguishable.
- [Medium] **Rows still print raw tool ids and can print raw JSON.** `AlertRow` renders "Open get_field_status" as button text (`game-ui.tsx:103-114`) although `toolLabel`/`toolDisplayName` already map ids to player verbs (`tool-labels.ts:66-68,80-86`, used at `farm-desk.tsx:555`). Manual falls back to `JSON.stringify(record).slice(0, 200)` as the message when `message` is missing (`evidence-lists.tsx:90-92`).
- [Medium] **Opening a tool from an alert drops the entity.** `useToolByName` calls `openAction(action)` with no prefill (`GameScreen.tsx:504-507`), although `openActionById` accepts prefill and a target id (`:486-493`). The Home entity chip goes the other way - it sends the alert's `kind` and id to the Office (`farm-desk.tsx:529-542`), where `selectedRecord` almost never matches and `RecordPage` shows "Select a record on the left" (`record-page.tsx:29-34`).
- [Medium] **Severity has four incompatible mappings.** Journal: critical 0, high 1, medium 2, low 3, anything else 4 (`alert-order.ts:11-16`). Manual: critical 0, high 1, warning 2, medium 2, info 3, low 4 (`evidence-lists.tsx:69-76`). Row badge: an unknown severity becomes the word "INFO" (`game-ui.tsx:47-52,86-91`). Engine: critical 0, high 1, medium 2, low 3 (`observe-alerts.ts:4674-4684`). A `warning` label would rank below `low` in the Journal, above it in Manual, and read as "INFO" on the row.
- [Medium] **The day recap and boundary receipt reduce alerts to one signed number.** `describeFarmDelta` prints "+3 alerts" or "2 alerts cleared" (`feedback.ts:94-102`) in the recap (`day-recap-dialog.tsx:268`) and the post-sleep receipt (`day-clock.tsx:109-113`); source and severity are absent, so three info alerts and one critical look the same. The recap has no alert section at all (zero alert references in `day-recap-dialog.tsx`).
- [Medium] **A spatial alert cannot be located.** `farm-board.tsx` never reads `context.alerts`: field cards show `field.risk` from the field observation (`view-model.ts:178-186`, `farm-board.tsx:87-103`) and herd cards show three boolean herd flags (`farm-board.tsx:198-203,285-287`). The Zone Board renders zone rows but no alert per zone (`grid-telemetry.tsx:603-606`).
- [Medium] **There is no per-feed view or quiet-feed list.** The Journal filter is a category dropdown that classifies the alert *message* through `toolCategory` (`journal-panel.tsx:74-76,117-127`, `language.ts:1081-1105`), so an alert mentioning "water" files under Animals; there is no source picker, no "quiet" entry and no per-feed count.
- [Medium] **The Office overview shows six alerts with no cap line and no action.** `alerts = context.alerts.slice(0, 6)` (`office-dialog.tsx:722`), rendered under "Needs attention" (`:951-996`); `AlertRow` gets `onOpenRecord` but no `onOpenTool` (`:989`), so a critical's enabling tool is dead text there.
- [Medium] **Alert controls miss the 44 px target and the row has no identity for assistive tech.** The tool and link buttons are `px-1.5 py-0.5 text-[10px]` (`game-ui.tsx:108-130`), roughly a 20 px high target; the tab buttons are `px-2 py-1 text-xs` (`journal-panel.tsx:105-109`). Rows are not focusable and have no accessible name - only inner buttons do - so the "Critical - Dairy pen 2 - low residue" name the prompt asks for does not exist.
- [Low] **The AI cockpit has no alert feed table.** `AIScreen` launches model jobs and renders job, log and timeline views (`AIScreen.tsx:61-739`) with no `context.alerts`. The nearest thing is the History "Prompt budget" panel, which lists alerts dropped from the *model prompt* - counts, critical count, dropped ids, deadline ids and enabling tools (`history-desk.tsx:392-419`, wired at `:1021-1022`) - not the merged farm order or per-feed counts.
- [Low] **Automation cannot be seen to mute the farm.** Alerts carry `kind: 'work_order'` and a status (`observe.ts:2007,2013`) but no job id, run link or suppression count, and no surface shows one; the recap's automation section lists last-night executions only (`day-recap-dialog.tsx:92-140`).
- [Low] **Nothing seeds an alert storm or a late-domain critical.** No test or fixture in `src/_astro/tests` or `ux_playwright` covers the tray criteria; the existing order tests use four hand-written rows (`tests/alert-order.test.ts:5-36`).

## Proposed UX

- **Tray shell** replaces the Alerts tab body: a header "1 critical · 4 warning · 6 info · 11 total" where each number is a filter chip, and three groups in fixed order - Critical, Warning (engine `high` plus `medium`), Info (`low`) - each row keeping its engine label so the band is a grouping, never a renamed severity.
- **Critical is pinned and never filtered away silently.** A severity chip that would hide a critical shows "1 hidden" and the header keeps the merged counts; clearing restores it. Critical cannot be excluded without an explicit "hide critical" confirmation.
- **Row anatomy:** severity badge (icon plus word), source word from `humanDomain` (`tool-labels.ts:88-94`), a one-line cause, day raised, and one action chip using `toolLabel` - never a raw id on the face. `kind:id` moves into a technical-details disclosure.
- **Alert detail** reuses `EvidenceDrawer` (`evidence-drawer.tsx:222-279`) with sections Cause (numbered plain sentences from `causeChain`), Source (domain, zone or field, day), Consequence (`lossPerDayCents`, `deadlineDay`), and Resolve - the action's previewed cost and rounds plus the alert it clears, above a Confirm.
- **Resolve with prefill:** map `data.zoneId`/`fieldId`/`herdId` onto the action's property keys and call the existing `openActionById(id, prefill, targetId)` (`GameScreen.tsx:486-493`), so the action dialog opens on the right entity instead of a blank form.
- **Acknowledge** is free and says so; the row dims, keeps its severity and action, and reads "acknowledged, still open" until the engine stops emitting it.
- **Duplicates footer:** "One problem, 3 reports" from `mergedIds`, each id and its source listed, with Split when the merge is wrong.
- **Per-feed toggle** beside the merged view, with every known domain listed - quiet ones included - and the merged counts staying in the header.
- **Late-domain banner** appears once: "Processing zone is now active - first alert: grain dryer temperature." with a jump; it pins the alert once, then it joins the normal order.
- **Cap footer and an expand-all** whenever the display budget hides rows: "Showing 10 of 34 - 24 folded, lowest severity first. Show all or open a source feed." The cap must never be a dead end.
- **Re-rank** keeps scroll position, pulses the critical group once (count only under reduced motion) and announces "1 new critical: Dairy pen 2, low residue" in a polite live summary, not the whole list.
- **Receipt:** after resolving, the detail shows the existing `ToolReceipt` (`game-ui.tsx:489-585`) with group counts before and after, cash or hours spent, and "Next alert" instead of dropping to the top.
- **Home:** a critical strip above "Needs you" (or a shared severity rank ahead of deadlines), and the same merge rule as the tray so the two counts reconcile.
- **Manual:** keep `AlertList` but feed it the same normalized rows and one rank map; add severity counts and a source filter rather than a regex category.
- **AI cockpit:** extend the History prompt-budget panel with a per-feed table - feed, emitted, merged, duplicates collapsed, dropped by cap - since it already has the dropped-id data.

## Data and server needs

- Type `TurnContext.alerts` (`protocol.ts:4729`, still `readonly unknown[]`) as a bounded `AlertView`. The server already has a narrowed shape in `DeskAlertView` (`protocol.ts:3246-3255`) with `id`, `kind`, `severity`, `message`, `basis`, `enablingTool`; apply it and the standard `.slice(0, MAX_DESK_ARRAY)` (`observation.ts:301`) at the passthrough (`observation.ts:6131`), which today forwards the whole engine array.
- Publish merged identity: `mergeKey`, `mergedIds` and `duplicateCount`, so the duplicates view and counts reconcile. The engine merges by id but discards the collapsed rows (`observe-alerts.ts:4686-4704`).
- Publish `sourceFeed` or `domain` per alert, and per-feed counts. The client cannot derive it from `kind` (`event | work_order | finance`) or from message regex without misattributing.
- Publish `raisedDay`. `AlertObservation` has no day field (`observe.ts:2005-2041`).
- Publish cap metadata on the context: total, shown, dropped and the rule. The agent prompt already carries `alertsDropped`, `droppedCriticalAlertIds` and `droppedDeadlineAlertIds` (`protocol.ts:635-639`), but the farm context carries none.
- Persist acknowledge state per session (server-owned, cleared when the alert resolves) so a reload does not silently un-see it; a local-only store would need to be labelled as such.
- Publish a domain-activation signal (`newlyActiveDomains` or the previous active set) instead of only the current set (`active-domains.ts:11-35`).
- Carry automation suppression counts and the job id that raised an alert, so "a job muted 7 alerts" is a fact rather than a guess.
- A day-recap source summary (per source: raised, resolved, still open) from the same typed feed.

## Accessibility

- The tray is a keyboard list: severity groups are headings, Up/Down move, Enter opens the detail, Escape closes it and returns focus to the row. Today rows are not focusable at all (`game-ui.tsx:64-136`).
- Severity is icon plus text plus count, never colour alone. `RiskBadge` currently renders text plus colour with no icon and no count (`game-ui.tsx:37-45`).
- Counts and days use tabular figures; the live summary is the only `aria-live` region. The whole tab is currently one polite live region (`journal-panel.tsx:129`), which re-announces every row on any change.
- Reduced motion removes the critical pulse; the count and row position still change. The app already honours both `prefers-reduced-motion` and `html[data-motion='reduced']` (`global.css:216-236,263-281`).
- Cause chains are plain words. Today the zone message is `[ZONE_STRESS_ALERT] ... Cause: a <- b` (`zone-observation.ts:49`), which is neither a player word nor a reading order.
- At 360 px the tray is one column: source, severity and action wrap under the cause, every row keeps a 44 px target. Current chips are about 20 px high (`game-ui.tsx:108-130`); long mono ids have no break rule and could overflow (`global.css` has no `overflow-wrap`) - unverified static.
- With the detail open, axe finds no serious or critical violations, and a row's accessible name matches its visible text ("Critical - Dairy pen 2 - low residue"), never the raw id alone.

## Player mental model and learnability

- **Prerequisites:** the player knows several parts of the farm can break at once and that a badge is a count, not a score.
- **Likely misconception:** "More alerts means more problems." The duplicates view teaches that several reports can share one cause, and the severity bands teach that not every row is urgent.
- **First success:** resolving a critical that arrived from a domain unlocked moments earlier, with the action already aimed at the right zone or pen.
- **Teaching order:** one source feed, then severity bands, then source words, then duplicates, then the late-domain banner, then the cap footer.
- **Safe practice:** practice mode with a seeded alert storm; acknowledge and inspection never change the farm, and the tray says so.

## Usability risks

- **A critical alert is buried below routine ones** - prevention: severity is the first sort key on every surface including Home; recovery: the tray re-ranks and the detail states the true severity.
- **Duplicates crowd out distinct alerts** - prevention: merge on the engine's identity and keep every id; recovery: the duplicates view splits a bad merge.
- **A late-activating domain is invisible** - prevention: the banner and the source filter include quiet feeds; recovery: the per-feed view shows its history.
- **Trust risk: the tray looks complete but is capped** - prevention: the cap footer is always shown when active, states the rule and offers Show all; recovery: the per-feed view and the map still expose the rest.
- **An acknowledged alert reads as resolved** - prevention: the dimmed row keeps "acknowledged, still open", its severity and its action; recovery: reopening restores the detail.
- **A filter hides a critical** - prevention: each chip shows its hidden count and critical is never filtered silently; recovery: clearing restores it and the header count shows what was hidden.

## Emotional experience and pacing

- **Before:** alert fatigue mixed with the hope that the tray is honest.
- **During:** fast triage - the critical rows are where the eye lands, and the source word tells the player whose problem it is.
- **After:** control when the tray empties; focused concern when exactly one critical remains.
- **Peak and ending:** the peak is catching a late-domain critical before it costs; the ending is the day recap that names which sources were noisy. Remove the fear of missing something important.

## Juice and feedback moments

- **Critical arrives** (level 2): the critical group takes one short pulse and the count increments; reduced motion: count only; sound: one low note, opt-in.
- **Alert resolved** (level 2): the row clears and the group count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Quiet day** (level 3): the tray shows a calm empty state in the day recap; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Is one alert id under two `kind`s one problem or two? The engine says one (`observe-alerts.ts:4686-4704`); the Journal test says two (`tests/alert-order.test.ts:18-26`).
- At what count does a student stop reading the tray, and should it default to critical-only above that?
- Does acknowledge without persistence across reloads create false trust, or is a session-only dim enough?
- Do students read "critical" as "the farm is dying", and does the copy need to be softer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Unmet (partial):** raw tool buttons (`game-ui.tsx:103-114`) and `kind:id` (`:92-96`); Manual can fall back to raw JSON (`evidence-lists.tsx:90-92`).
- [x] Every expensive or irreversible action has a preview and a confirmation. **Met in the shared dialog:** a Review stage with a dry-run preview before Confirm (`action-dialog.tsx:483-520,275-281`); an irreversible action also needs the acknowledgement checkbox (`:835`). Caveat: a tool with no dry run says so and acts after confirm (`:427`).
- [x] The result is visible in the journal/inbox and can be inspected. **Met generically:** the turn receipt renders in the Journal turns tab (`journal-panel.tsx:344-428`) and the inbox keeps entries. Caveat: the alert context is not carried into that receipt.
- [ ] Critical alerts always appear above warnings, which appear above information. **Unmet:** Journal sorts by severity (`alert-order.ts:47-57`) but Home slots alerts after deadlines/work orders (`farm-desk.tsx:161`) and Manual uses a different map (`evidence-lists.tsx:69-76`).
- [ ] Duplicate ids collapse into one row and the distinct alerts behind them remain inspectable. **Unmet (partial):** they collapse (`alert-order.ts:48-51`) but nothing shows the merged ids or offers a split.
- [ ] A critical alert from a domain that activates late appears in the merged tray in a seeded run. **Unmet:** no activation signal (`active-domains.ts:11-35`) and no seeded fixture; unverified static.
- [ ] Every critical alert names its resolving tool. **Unmet:** the chip only renders when `enablingTool` is published (`game-ui.tsx:103`); no closest-tool fallback exists.
- [ ] Any cap on the merged tray is disclosed with the number and rule of what was cut. **Unmet:** "Showing 10 of N" with no rule and no route (`journal-panel.tsx:789-793`); Office is silent (`office-dialog.tsx:722`).
- [ ] The merged counts reconcile with the per-feed counts. **Unmet:** no per-feed counts exist.
- [ ] A filtered tray still shows the merged severity counts, so a hidden critical is never mistaken for a resolved one. **Unmet:** the filter is category-based and the tab count is the unfiltered total (`journal-panel.tsx:74-76,84,117-127`); no severity counts exist.
- [ ] An acknowledged-but-unresolved alert stays visible as a dimmed row with its severity and its action. **Unmet:** no acknowledge state for alerts.
- [ ] The detail sheet shows a receipt with before/after group counts and the cost of the resolving action. **Unmet:** no detail sheet; the action receipt exists in the turns tab without group counts (`game-ui.tsx:489-585`).
- [ ] No raw alert id, feed id or JSON appears in a row; ids live only in a technical-details disclosure. **Unmet:** `kind:id` is on the row (`game-ui.tsx:92-96`), the Home chip prints `kind:id` (`farm-desk.tsx:529-542`), and Manual can print JSON (`evidence-lists.tsx:90-92`).
- [ ] At 360 px the tray has no horizontal overflow, rows keep 44 px targets, and axe is clean with the detail sheet open. **Unmet:** no detail sheet; chip targets are about 20 px (`game-ui.tsx:108-130`); overflow and axe are unverified static.

## Core dependencies (out of scope)

- Each source feed, its severity labels and the source/domain field are engine-owned; the tray cannot attribute what the alert does not carry.
- The fan-in order, merge identity, collapsed-id retention and any cap applied after merging are engine contract (`observe-alerts.ts:4686-4704`, `observe.ts:4679-4687`).
- Zone cause chains and the original zone severity come from the zone observability engine; the current mapping is `zone-observation.ts:49-67`.
- A day-raised value and a domain-activation signal must be published by the engine or server; the client cannot infer them from the current context.
- If a critical alert never reaches the merged list, that is an engine fix, not a UI re-sort.
- Whether `desks.storage.alerts` and `nursery.alerts` duplicate `TurnContext.alerts` is an engine contract question, not something the UI can decide - unverified static.
