# Observation-delta-integrity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`. Focus: the "Since you last looked" experience of a change summary that reports only real notice, work-order and cash movements and reconciles to the full view.

## Player fantasy

You come back to the farm after a long night and the desk offers a short note: three notices arrived, one work order finished, cash moved by exactly this much. You want that note to be the truth - not a phantom charge, not a missing harvest, not a count that disagrees with the list beside it. When it says nothing changed, you want to believe it, and when a new day starts, you want the full picture rather than a diff of a diff.

## Goals

- **Report real changes only**: a delta appears only when a notice, work order or cash figure actually moved.
- **Reconcile counts**: the notice and work-order deltas match the added and removed ids in the visible change list.
- **Reconcile money**: the finance delta equals the before and after finance fields exactly - cash, debt and net worth.
- **No phantom movement**: an undefined value on one side never fabricates a delta.
- **Handle no-change**: an unchanged view yields no deltas, and a new day yields the full view instead of a stale diff.
- **Make it inspectable**: every delta expands to the rows behind it.

## Where it appears

- **Guided Farm:** the "Since you last looked" card on the farm desk, the Journal change summary, the finance delta chip, the work-order delta chip, and the notice delta chip.
- **Guided Farm:** the day-boundary moment where the summary is replaced by the full morning view.
- **Manual:** the observation form with a "compare with previous read" toggle and the raw before/after panels.
- **AI cockpit:** the job view lists each delta field, its before and after values, the ids added and removed, and whether the summary reconciled with the full observation.

## Core loop

1. **Notice** the change card when returning to the farm.
2. **Scan** the three lines: notices, work orders, money.
3. **Open** a line to see the ids or amounts behind it.
4. **Reconcile** against the full view with one tap.
5. **Act** on the changed item if it needs the player.
6. **Dismiss** the card, or let the new day replace it with the full view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open change card | Farm desk | - | Notice, work-order and finance deltas |
| Expand a delta | Change card | Delta kind | The added/removed ids or the before/after amounts |
| Reconcile with full view | Change card | - | Opens the full observation beside the summary |
| Jump to item | Delta row | Id | Opens the notice or work order it refers to |
| Dismiss | Change card | - | Hides the card until the next real change |
| Compare raw reads | Manual toolbar | Before, after | Shows the two observations the delta came from |

- Each delta row is a button over a real id from the visible change list, so the player never types an id; the manual compare defaults to the two most recent observations and lets the player pick any earlier one from the run's history.

## Screens and panels

- **Change card:** three lines - "Notices +3 / Work orders -1 / Cash +$420" - each with an expand affordance.
- **Delta detail:** added ids in green-plus text, removed ids in red-minus text, and the before/after amounts for money.
- **Reconcile view:** the summary on the left and the full observation on the right, with mismatched fields highlighted.
- **No-change state:** "Nothing changed since your last look." with the timestamp of that look.
- **New-day state:** the full morning view replaces the card, with a one-line "New day - full view" note.
- **Empty state:** "No previous look yet. This is your first full view." on a fresh run.

## Feedback and consequences

- **Before commitment:** acting from a delta opens the same preview as acting from the full view - the delta is a shortcut, not a bypass.
- **After commitment:** the card updates with the new movement and the journal records the action.
- **Counts:** a count delta always lists the ids that explain it; an unexplained count shows "not reconciled" rather than a confident number.
- **Money:** a delta with one side undefined shows "unknown - not zero", never a fabricated movement.
- **Never hide:** an unreconciled count, an unknown finance side, a capped notice list behind the count, or a stale diff from yesterday.
- **Trust:** the delta is derived from the same observation the player can open, and the reconcile view proves it.
- **Deal identical:** the preview's cost and consequence lines are the same from a delta as from the full view; the delta only saves the navigation.
- **Receipt:** acting from a delta ends in the same receipt as acting from the full view, and the change card re-reads the movement it caused; a receipt that disagrees with the new delta is marked "not reconciled" rather than shown as balanced.

## Progression and unlocks

- **New player:** the card shows only cash changes.
- **First busy night:** notices and work orders join the summary.
- **Mid season:** the reconcile view and raw comparison unlock.
- **Later:** the player can review a season of change summaries as a timeline.

## Failure and recovery

- "The notice count says +3 but only 2 ids are listed." -> the card shows "not reconciled" and explains the capped list; the missing id is reported.
- "Cash moved by an amount neither side supports." -> the amount is marked unknown and the before/after values are shown.
- "This summary is from yesterday." -> the card is stamped and a "show full view" action replaces it.
- "The delta says no change but the full view differs." -> the reconcile view highlights the difference and files a report.
- Every mismatch stays visible until the player dismisses it or it is resolved.

## Workers and automation

Overnight crew and automation produce most deltas; each line can be expanded to the job that caused it. An automated change is never summarized differently from a manual one - the same counts, the same ids, the same reconcile.

## Accessibility and comfort

- The card is keyboard readable; each delta row expands with Enter.
- Additions and removals use plus/minus text, not color alone.
- Money uses tabular figures, the farm's currency unit, and an explicit sign.
- Reduced motion removes the count-up; the settled number appears directly.
- "Delta" is explained as "what changed" on first use.
- At 360 px the change card and the reconcile view stack (summary above full view) with no horizontal overflow, and each delta row keeps a 44 px target.
- Axe is clean (no serious/critical) with the reconcile view open; a delta row's accessible name reads "Notices, up 3" and matches its visible text plus sign.

## Player mental model and learnability

- **Prerequisites:** the student understands that a summary of changes is not the same as the full farm.
- **Likely misconception:** "No delta means nothing happened." The no-change state is timestamped, and the new-day full view teaches that the summary only covers since the last look.
- **First success:** expanding a cash delta and matching it to the journal entries that caused it.
- **Teaching order:** cash -> notices -> work orders -> reconcile -> no-change -> new day.
- **Safe practice:** practice mode; dismissing the card changes nothing, and the full view is always one tap away.

## Usability risks

- **A phantom delta drives an action** - prevention: every delta expands to its rows and the reconcile view proves the source; recovery: the mismatch is highlighted and reported.
- **A real change is suppressed** - prevention: counts derive from the full observation and the reconcile view compares both; recovery: the full view shows the change.
- **A capped notice list hides an id behind the count** - prevention: the count line says it comes from the total while ids come from the visible slice; recovery: the notice inbox shows the cap.
- **Trust risk: an unknown value is displayed as zero** - prevention: "unknown - not zero" copy and no fabricated movement; recovery: the before/after panel shows which side is missing.
- **The new-day full view looks like another delta** - prevention: the card is replaced, not appended, and carries the "New day - full view" note; recovery: the previous summary stays reachable from the journal timeline.

## Emotional experience and pacing

- **Before:** the returning-player question - what happened while I was away?
- **During:** quick, satisfying reconciliation of a short list.
- **After:** trust when the numbers line up; focused suspicion when they do not.
- **Peak and ending:** the peak is a clean reconcile on a busy night; the ending is dismissing the card into the full morning view. Remove the feeling of having to audit the game manually.

## Juice and feedback moments

- **Delta card appears** (level 1): the three lines settle in with their signs; reduced motion: instant; sound: none.
- **Reconcile succeeds** (level 2): the two columns align and mismatches clear with a check; reduced motion: static check; sound: soft tick, opt-in.
- **New day full view** (level 3): the card folds away and the morning desk opens; reduced motion: instant swap; sound: quiet chime, opt-in.

## Open questions

- Should the change card persist until dismissed, or expire at the next phase?
- How much detail belongs in the card before it becomes a second journal?
- Do students trust a delta more or less than the full view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Notice and work-order count deltas match the added and removed ids in the change list.
- [ ] The finance delta equals the before and after finance fields exactly, including cash, debt and net worth.
- [ ] An undefined value on one side shows "unknown", never a fabricated zero movement.
- [ ] An unchanged observation yields no deltas, and a new day yields the full view.
- [ ] Every delta expands to the rows behind it and can be reconciled against the full observation.
- [ ] Acting from a delta uses the same preview and confirmation as acting from the full view.
- [ ] The change card is replaced by the full morning view at a day boundary, never stacked as another diff.
- [ ] Each delta row is a button over a real id and expands with Enter; no id is typed by the player.
- [ ] Acting from a delta shows the same preview and receipt as the full view, and the receipt reconciles with the updated card.
- [ ] At 360 px the card and reconcile view have no horizontal overflow and rows keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the reconcile view open; up/down signs are text, not color alone.

## Core dependencies (out of scope)

- The delta computation, its field set and the notice/work-order count semantics are engine-owned.
- The notice cap and the full-count asymmetry are engine contract.
- Finance fields and settlement are engine outputs; the UI displays them and never recomputes a delta.
- If the delta helper has no live caller outside tests, that is an engine wiring fix, not a UI feature.
