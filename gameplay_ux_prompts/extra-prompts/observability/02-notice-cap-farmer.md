# Notice-cap farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/02-notice-cap-farmer.md`. Focus: the inbox experience of an honest notice feed - a capped, id-sorted view beside a truthful total, with no severity field pretending to prioritize what survives.

## Player fantasy

You are the farmer reading the day's inbox. The feed can get loud - a burst of harvest, weather and market notices - and you want to trust it: the count tells you how many notices really exist, the visible list is stable rather than reshuffled between phases, and when something is dropped you are told, because the one dropped notice might have been the one carrying your next action.

## Goals

- **Honest totals**: the inbox reports the total number of notices while showing only the capped list, and never claims an undercount.
- **Stable order**: the visible slice is sorted by notice id so the same notices stay in the same place across phases.
- **No silent loss of action**: when a notice carrying an enabling tool falls out of the cap, the player can still find it.
- **No false priority**: notices have no severity field, so the inbox never implies that critical notices are ranked above routine ones.
- **Clean identity**: distinct events never collapse into one notice, and one event never fans out into misleading duplicates.
- **A path to the rest**: the player can read older or dropped notices without leaving the inbox.

## Where it appears

- **Guided Farm:** the Journal inbox and its notice feed, the count badge, the "older notices" summary row, the notice detail popover, and the day-recap notice total.
- **Guided Farm:** a burst banner when the unread count jumps by more than a handful in one phase.
- **Manual:** the notice filter form - id range, entity picker, "only notices with an action" - and a page-size control capped at the feed limit.
- **AI cockpit:** the job view shows the raw notice count, the visible slice size, and any notice that was dropped while carrying an enabling tool.

## Core loop

1. **Notice** the count badge: "37 notices, showing the latest 37" or "143 notices, showing the latest 100".
2. **Scan** the id-sorted list; each row names the event, its day and - if it has one - its action.
3. **Open** a notice to read the full event and jump to the enabling tool.
4. **Filter** to actionable notices when the feed is noisy.
5. **Read back** through the older-notices summary for anything dropped.
6. **Act** on the notice that matters, then watch it resolve rather than vanish.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open inbox | Journal tab | - | Id-sorted notice list with total and visible count |
| Open a notice | Notice row | Notice id | Detail with event, day, entity and enabling action |
| Jump to action | Notice detail | - | Opens the matching tool with the entity preselected |
| Filter | Inbox toolbar | Entity, action-only, id range | Narrows the list without changing the total |
| Show older notices | Inbox footer | - | Expands the dropped range as a grouped summary |
| Copy notice id | Notice row menu | - | Copies the id for a report or support note |

- The filter form's entity picker is a select fed from the served context, the id range is two bounded whole-number fields (min 0, max the notice total, low <= high), and the page size is a select capped at the feed limit with its maximum stated - the default is "actionable only: off, page size: the cap".
- The "only notices with an action" filter is a labelled checkbox, not an icon toggle, and clearing filters restores the full id-sorted feed in one action.

## Screens and panels

- **Count header:** "143 notices - showing the latest 100, sorted by id." The total and the visible number are always separate.
- **Notice row:** id chip, event text, day, entity and an action chip when one exists; no severity color because there is no severity field.
- **Notice detail:** full text, day and phase, related entity, enabling action, and "why it was kept in the feed" when the player asks.
- **Older-notices summary:** grouped by day, with a count per group and an "includes actions" marker when a dropped notice had one.
- **Burst banner:** "24 new notices this phase." with a link to the action-only filter.
- **Empty state:** "No notices yet. Events appear here as the farm runs." with a link to the farm desk.

## Feedback and consequences

- **Before commitment:** a notice action opens the usual preview - cost, entity, expected result - so the inbox never acts as a shortcut past confirmation.
- **After commitment:** the notice resolves to a done state with a journal line, and the total drops by exactly one.
- **At the cap:** the header says the list is capped and the summary row exposes what fell out; the count never silently equals the visible length when it does not.
- **Dedup:** a merged duplicate shows "one event, reported twice" with both ids in the detail, rather than hiding the merge.
- **Never hide:** the cap, a dropped actionable notice, an id collision, or a notice with no enabling action when one is expected.
- **Trust:** the count is the engine's total, not the length of the visible list, and the player can always reconcile the two.

- **In-place receipt:** acting from a notice ends with the notice itself turning to a done state that stays in the list - "Harvest crew assigned - resolved day 13" - with the id still visible and a link to the journal line, rather than the row vanishing.
- **The deal is visible before commitment:** the notice detail's action chip shows the tool, the entity and the cost or round before it is pressed; the inbox is never a shortcut past the usual preview.

## Progression and unlocks

- **New player:** a short feed with every notice visible; the count header is simply the list length.
- **First busy day:** the cap engages and the "showing latest 100" language appears with the summary row.
- **Mid season:** filters, the action-only view and id copy unlock as the feed grows.
- **Later:** the player can compare phases and see that the same ids keep the same order, turning the inbox into a stable record rather than a live ticker.

## Failure and recovery

- "The feed is capped: 12 older notices are not shown." -> the summary row lists them and marks any with actions.
- "This notice was dropped from the feed." -> its action is still reachable from the entity's card and the summary group.
- "Two events share one notice." -> the detail shows both source events and a report action; the player is never asked to guess.
- "This notice has no action." -> the row says so and links to the closest tool that can help.
- Every failure keeps the notice and its id visible; nothing is deleted to make the feed look clean.

## Workers and automation

A crew or automation event produces a notice like any other; the inbox shows which job emitted it and links to the job's run detail. Automation never gets a private, uncounted channel - if a job emits a notice, it is in the total.

## Accessibility and comfort

- The feed is a keyboard list: arrow to move, Enter to open, Escape to close, and the filter toolbar is reachable first.
- Ids and counts use tabular figures; the id chip is selectable text, not an image.
- Action chips are icon plus text, never color alone.
- Reduced motion removes row entry animation; new rows simply appear in id order.
- Plain-language notice text; ids are shown but never required to act.

- Keyboard path: the filter toolbar is first in tab order, arrows move through the feed, Enter opens a notice, Escape closes the detail and returns focus to the row, and the id chip is copyable with a keyboard shortcut.
- 360 px: the notice row wraps event text under the id chip with no horizontal overflow; rows, chips and filter controls are 44 px; axe is clean for serious/critical issues on the inbox and the detail popover; the count header's accessible name is the same sentence a sighted player reads ("143 notices - showing the latest 100, sorted by id").

## Player mental model and learnability

- **Prerequisites:** the student knows events accumulate in the journal and that an old list can be long.
- **Likely misconception:** "The inbox shows everything." The count header and the cap line teach that the visible list can be shorter than the total, and the summary row shows what is missing.
- **First success:** filtering to action-only and clearing the one notice that was blocking a chore.
- **Teaching order:** count versus visible -> id order -> action chips -> the cap -> older notices -> dedup, each taught by the feed's own labels.
- **Safe practice:** practice mode with a seeded notice burst; opening and filtering never change the farm.

## Usability risks

- **The visible list is mistaken for the whole feed** - prevention: total and visible count always shown together; recovery: the older-notices summary with per-day groups.
- **A dropped notice carried the only action** - prevention: an "includes actions" marker on the summary and an action-only filter that searches the whole feed; recovery: the entity card still exposes the action.
- **Duplicate notices crowd out distinct ones** - prevention: dedup by event with both ids kept in the detail; recovery: a report action from the merged notice.
- **Trust risk: the inbox implies severity it does not have** - prevention: no critical color or "important" sort, and copy that says the list is id-ordered; recovery: the action-only filter is the honest prioritization the player controls.

- **The count badge shows the visible length and hides the cap** - prevention: total and visible are separate numbers in the header, and the badge tooltip repeats both; recovery: the older-notices summary expands the difference.
- **An id range filter silently excludes the actionable notice** - prevention: the range fields show the total bounds and an empty result says "no notices in this range" with a clear-filters action; recovery: one click restores the full feed.

## Emotional experience and pacing

- **Before:** mild inbox dread on a busy morning.
- **During:** the pleasure of a stable, scannable list - nothing jumps around while the player reads.
- **After:** reassurance that the count is honest, even when the feed is long.
- **Peak and ending:** the peak is finding the one actionable notice inside a burst; the ending is the inbox settling to a short, quiet list. Remove the suspicion that the game is hiding something.

## Juice and feedback moments

- **Cap engages** (level 1): the header line changes to "showing the latest 100" with a quiet underline; reduced motion: same; sound: none.
- **Actionable notice cleared** (level 2): the row resolves to done and the action chip fades; reduced motion: instant state change; sound: soft tick, opt-in.
- **Burst settles** (level 3): the count stops climbing and the day recap shows the final total; reduced motion: static total; sound: quiet chime, opt-in.

## Open questions

- Should the inbox ever let the player raise the cap for one session, or is a fixed 100 the right honesty?
- Is id order intuitive to students, or does it need a plain-language label like "oldest first"?
- When a dropped notice had an action, should the inbox always surface it, or only when the player filters?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The header states the total notice count and the visible count separately whenever they differ.
- [ ] The visible slice is id-sorted and keeps the same order across phases.
- [ ] A notice dropped by the cap that carried an action is findable from the summary or the entity card.
- [ ] Distinct events do not collapse into one notice, and one event does not appear as duplicates.
- [ ] The inbox never labels or sorts notices by severity, since no severity field exists.
- [ ] The total matches the engine's notice count, never the length of the capped list.
- [ ] Resolving a notice leaves a visible done row with its id and a journal link - a receipt, not a disappearance.
- [ ] The filter's id range is bounded by the total and the page size is capped with its maximum stated; no raw id is needed to act.
- [ ] At 360 px rows wrap without overflow, targets are 44 px, and axe is clean for serious/critical issues on the inbox and popover.
- [ ] A test names the cap: with more notices than the cap, the header shows both numbers and the same ids keep the same order across two phases.

## Core dependencies (out of scope)

- The notice cap, its exact value and the last-N slicing are engine-owned.
- Notice id construction and uniqueness are engine-owned; the UI displays the ids it is given.
- The absence of a severity field is an engine contract; the UI must not invent one.
- The notice count is engine state; the UI displays it and never recomputes it from the visible slice.
