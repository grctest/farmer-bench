# Cross-domain-alert-farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md`. Focus: the Alert Tray experience of one merged feed that keeps severity order, collapses duplicates without losing distinct alerts, and surfaces a critical alert from a domain that only activates late.

## Player fantasy

You are the farmer watching a storm of alerts from every corner of the farm - animals, crops, machines, money, zones - and you need the tray to behave like a good foreman: the critical one is at the top, the same problem does not appear six times, and a warning from the corner of the farm you only started using last week still reaches you. You want to trust that nothing critical is buried because it arrived late or because a routine alert shouted first.

## Goals

- **Severity first**: critical alerts outrank warnings, and warnings outrank information, through the merge and any later sort.
- **One alert per problem**: duplicate ids collapse into one row without losing distinct alerts.
- **Late domains still reach you**: a critical alert from a domain that activates late in the season still appears in the merged tray.
- **Attribute the source**: every alert names the domain, zone or system that raised it.
- **Act from the alert**: each critical alert names the tool that can resolve it.
- **Stay complete under a cap**: if the merged tray is capped, the player knows what was cut and can still reach it.

## Where it appears

- **Guided Farm:** the Alert Tray on the farm desk, the severity groups, the alert detail sheet, the zone map highlight for spatial alerts, and the day-recap alert summary.
- **Guided Farm:** a quiet banner when a newly active domain raises its first alert.
- **Manual:** the alert form with source and severity pickers, a "show merged / show per-feed" toggle, and a dedup inspection view.
- **AI cockpit:** the job view lists each source feed, its alert count, the merged order, duplicates collapsed and any alert dropped by the cap.

## Core loop

1. **Notice** the tray badge and the top alert.
2. **Scan** by severity group - critical, warning, info - with source labels.
3. **Open** an alert to see its cause, its source and the enabling action.
4. **Choose** to act, acknowledge or merge-related.
5. **Confirm** the action after the usual preview.
6. **See** the alert resolve and the tray re-rank.
7. **Plan** from the day recap which sources are noisy and which are dangerous.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open tray | Farm desk | - | Severity-grouped merged alerts with source labels |
| Open alert | Alert row | - | Detail: cause, source, severity, enabling action |
| Act on alert | Detail sheet | - | Opens the resolving tool with the entity preselected |
| Acknowledge | Alert row menu | - | Marks it seen without resolving it |
| Inspect duplicates | Tray footer | - | Shows merged ids and the distinct alerts behind them |
| Toggle per-feed | Tray toolbar | Source | Shows one feed at a time beside the merged view |
| Filter by severity | Tray toolbar | Critical / warning / info (multi-select, defaults to all) | Narrows the list; the header keeps the merged counts so a filtered-out critical is never mistaken for absent |
| Filter by source | Tray toolbar | Source picker of the known feeds | Narrows to one feed; a feed that has not raised anything yet is listed as "quiet", never missing |

## Screens and panels

- **Tray header:** counts by severity - "2 critical, 5 warnings, 9 info" - with the merged total.
- **Critical group:** always first, each row with source, one-line cause and an action chip.
- **Warning and info groups:** collapsible but never hidden by default on the first occurrence.
- **Alert detail:** cause chain ("low residue -> erosion risk -> zone B4"), severity, source feed, day raised, and the resolving tool.
- **Late-domain banner:** "Processing zone is now active - first alert: grain dryer temperature." with a jump to the alert.
- **Duplicates view:** "One problem, 3 reports" listing each id and its source.
- **Empty state:** "No alerts. The tray will fill as the farm runs." with a link to the farm map.

## Feedback and consequences

- **Before commitment:** the detail previews the cost and consequence of the resolving action; an acknowledge is free and says so.
- **After commitment:** the alert resolves, the group count drops, and the journal records the cause and the fix.
- **Re-ranking:** when a critical arrives, the tray re-ranks in place with a short highlight; the player's scroll position is preserved.
- **Cap:** if the merged tray is capped, a footer line states how many alerts are not shown and by what rule.
- **Never hide:** a critical below a warning, a duplicate merge, a late-domain alert, or a dropped alert.
- **Trust:** the severity label is the source feed's, and the merged count always equals the sum of the groups minus merged duplicates.
- **Deal before the button:** the resolving action's cost, the round it uses and the alert it clears sit on one line above Confirm, so the player never confirms from the row alone.
- **Receipt:** after acting, the detail shows a receipt - what resolved, the group counts before and after, and the cash or hours spent - with "next alert" instead of dropping back to the top of the tray.

## Progression and unlocks

- **New player:** one source feed - animals - with a single severity level.
- **First machine:** a second feed appears and the tray teaches the severity groups.
- **Mid season:** the zone map highlight and the duplicates view unlock.
- **Later:** per-feed inspection and the noise summary in the day recap.

## Failure and recovery

- "This critical alert is below a warning." -> the tray re-sorts and the detail shows both; the ordering bug is reported, not hidden.
- "Two different problems share one row." -> the duplicates view separates them and offers a split.
- "This alert came from a domain that just activated." -> the late-domain banner pins it to the top once, then it joins the normal order.
- "This alert has no action." -> the row says so and links to the closest tool that can help.
- Every acknowledged but unresolved alert stays in the tray as a dimmed row.

## Workers and automation

Crew and automation jobs raise alerts through the same feeds; the tray shows which job raised each one and links to its run detail. A job that suppresses alerts shows a suppression count, so automation cannot quietly mute the farm.

## Accessibility and comfort

- The tray is a keyboard list; severity groups are headings, Enter opens, Escape closes.
- Severity is icon plus text plus count, never color alone.
- Source names and ids use tabular figures where numeric.
- Reduced motion removes the re-rank animation; rows settle into their new order.
- Cause chains are written in plain words; zone ids are shown but never required to understand the alert.
- At 360 px the tray is one column with no horizontal scroll; the source, severity and action chip wrap under the cause line, and every row keeps a 44 px target.
- Axe reports no serious or critical violations with the detail sheet open; a row's accessible name matches its visible text ("Critical - Dairy pen 2 - low residue"), never the raw alert id alone.

## Player mental model and learnability

- **Prerequisites:** the student knows different parts of the farm can have problems at once.
- **Likely misconception:** "More alerts means more problems." The duplicates view teaches that several reports can be one cause, and the severity groups teach that not every row is urgent.
- **First success:** acting on a critical alert that arrived from a brand-new domain.
- **Teaching order:** one feed -> severity groups -> source labels -> duplicates -> late-domain banner -> cap footer.
- **Safe practice:** practice mode with a seeded alert storm; acknowledge and inspection never change the farm.

## Usability risks

- **A critical alert is buried below routine ones** - prevention: severity is the first sort key and the critical group is pinned; recovery: the tray re-ranks and the detail shows the true severity.
- **Duplicates crowd out distinct alerts** - prevention: dedup by cause with all ids kept; recovery: the duplicates view can split them.
- **A late-activating domain is invisible** - prevention: the late-domain banner and the source filter include it; recovery: per-feed view shows its history.
- **Trust risk: the tray looks complete but is capped** - prevention: the cap footer is always shown when active; recovery: per-feed view and the map still expose the rest.
- **An acknowledged alert reads as resolved** - prevention: acknowledged rows stay dimmed with an "acknowledged, still open" label and keep their severity; recovery: the row reopens into its detail with the action still offered.
- **A severity filter hides a critical** - prevention: the filter chip shows the hidden count per severity and the critical group is never filtered out silently; recovery: clearing the filter restores it and the header count shows what was hidden.

## Emotional experience and pacing

- **Before:** alert fatigue mixed with the hope that the tray is honest.
- **During:** fast triage - the critical rows are where the eye lands.
- **After:** control when the tray empties; focused concern when one critical remains.
- **Peak and ending:** the peak is catching a late-domain critical before it costs; the ending is the day recap that shows which sources were noisy. Remove the fear of missing something important.

## Juice and feedback moments

- **Critical arrives** (level 2): the critical group takes one short pulse and a count increments; reduced motion: count only; sound: one low note, opt-in.
- **Alert resolved** (level 2): the row clears and the group count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Quiet day** (level 3): the tray shows a calm empty state in the day recap; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- How many alerts can the tray show before a player stops reading it?
- Should acknowledging an alert ever hide it, or only dim it until it resolves?
- Do students read "critical" as "the farm is dying", and does the copy need to be softer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Critical alerts always appear above warnings, which appear above information.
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
