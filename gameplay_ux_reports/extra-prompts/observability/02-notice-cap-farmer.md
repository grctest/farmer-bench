# Notice feed and inbox cap - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/02-notice-cap-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the journal's Notices tab shows the engine's total beside the visible slice, sorted by id, with dropped and actionable counts, and the engine prioritizes actionable notices inside its 100-notice cap; but the UI adds its own 10-row cap with no path to the rest, and there is no older-notices summary, no action-only or entity filter, no notice detail, no burst signal and nothing in the AI job view.

## What the prompt asks for

- **Honest totals**: the inbox reports the total notice count while showing a capped list, and never claims an undercount.
- **Stable order**: the visible slice stays sorted by notice id across phases.
- **No silent loss of action**: a notice carrying an enabling tool that falls out of the cap is still findable.
- **No false priority**: no severity field exists, so the inbox never implies critical notices are ranked above routine ones.
- **Clean identity**: distinct events never collapse into one notice, and one event never fans out into duplicates.
- **A path to the rest**: older or dropped notices can be read without leaving the inbox.
- Notice rows show the event, day, entity and action; a detail popover carries the full text and "why it was kept".
- An older-notices summary grouped by day, with an "includes actions" marker.
- A burst banner when the unread count jumps in one phase, and a day-recap notice total.
- Filters: id range, entity picker, "only notices with an action", and a page size capped at the feed limit.
- Resolving a notice leaves a visible done row with its id and a journal link, not a disappearance.
- The AI job view shows the raw notice count, the visible slice size, and any dropped notice that carried an action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Total and visible count shown separately | yes | no | no | Header sentence in `journal-panel.tsx:673-685` from `noticeCount` and the kept slice (`observation.ts:5005-5008`) |
| Id-sorted, stable visible slice | yes | yes | no | Engine sorts by id after slicing (`observe-views.ts:5251-5255`); the header states "sorted by id" (`journal-panel.tsx:677`) |
| Actionable notices kept inside the cap | partial | partial | no | Engine keeps all actionable before passive (`observe-views.ts:5211-5256`); the count is shown (`journal-panel.tsx:681-683`) but the extra priority keeps are not explained |
| No severity implication | yes | yes | no | `NoticeView` has no severity (`protocol.ts:3500-3508`) and the row shows none (`journal-panel.tsx:691-720`) |
| Notice row with id, event, day, entity and action | partial | partial | no | Id, message, day/phase and tool render (`journal-panel.tsx:694-716`); no entity, and the tool is raw mono text |
| Notice detail popover | no | no | no | No detail view; the row is the whole surface |
| Older-notices summary | no | no | no | Only a one-line count of dropped notices (`journal-panel.tsx:678-680`) |
| Path to dropped notices | partial | partial | no | Secondary consumers read `context.notices` (`manure-desk.tsx:890-982`, `equipment-desk.tsx:367`, `coverage-receipt.tsx:184`); no inbox path |
| Filter by entity, action-only, id range, page size | no | partial | no | Journal filter is a category select (`journal-panel.tsx:102-112`); `get_notices` accepts only cursor/limit (`observe.ts:474-494`) |
| Burst banner | no | no | no | Nothing renders a burst |
| Day-recap notice total | no | no | no | `day-recap-dialog.tsx:271-330` has no notice line |
| Resolve a notice in place | no | no | no | Acting opens the tool (`journal-panel.tsx:702-715`); the notice row never changes state |
| Dedup explanation | no | no | no | No merged-duplicate display |
| Copy notice id | partial | no | no | The id is selectable text (`journal-panel.tsx:695-697`) but there is no copy shortcut or menu |
| AI job view of the notice slice | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- Two caps stack: the engine keeps 100 (`observe-views.ts:30`, `5211-5256`) and the UI shows 10 (`journal-panel.tsx:644`, `670`); the footer says "Showing 10 of N kept notices; the engine holds T in total" (`721-726`) but offers no way to read the other kept notices.
- No older-notices summary grouped by day, and no "includes actions" marker: the dropped count is a bare number (`journal-panel.tsx:678-680`), even though a dropped notice can carry the only action.
- No action-only filter: the actionable count is printed (`journal-panel.tsx:681-683`) but cannot narrow the list, and the journal's category filter does not know about actions (`102-112`).
- No entity picker or bounded id-range fields; `get_notices` exposes cursor/limit only (`observe.ts:474-494`), so there is no way to reach a specific id from the UI.
- No notice detail: the row has no full text, entity, phase history or "why it was kept" (`journal-panel.tsx:691-720`).
- The enabling tool is shown as a raw tool name in a mono chip or as the button label (`journal-panel.tsx:702-715`), which breaks the no-raw-tool-name standard.
- There is no burst signal and no day-recap total; nothing tells the player a phase produced 24 new notices (`day-recap-dialog.tsx`).
- Acting on a notice is not a resolution: the notice row stays as it was, with no done state, id retention or journal link (`journal-panel.tsx:691-720`).
- The AI job view has no notice count, slice size or dropped-actionable line (`RunDetail.tsx:667-668`).
- The engine prioritizes actionable notices in the cap, but the UI never explains that ordering, so id order can look arbitrary when a low id is missing.

## Proposed UX

- **Count header**: "143 notices - showing the latest 100 kept, sorted by id." The total and the kept/visible numbers are always separate sentences, and the badge tooltip repeats both.
- **Notice row**: id chip (copyable), event text, day and phase, entity link when one exists, and an action chip with a human label plus its tooltip - never a raw tool name as the chip.
- **Notice detail popover**: full text, day and phase, related entity, enabling action, "why it was kept in the feed" on request, and a copy-id control.
- **Older-notices summary**: a grouped list by day with a count per group and an "includes actions" marker on any group whose dropped notices carried a tool; expanding a group lists ids and actions.
- **Filters**: a labelled "only notices with an action" checkbox, an entity select fed from served context, two bounded id fields (min 0, max the total, low <= high) and a page-size select capped at the feed limit with its maximum stated; clearing restores the full id-sorted feed in one action.
- **Burst banner**: "24 new notices this phase." with a link to the action-only filter.
- **Resolve in place**: acting from a notice leaves a done row - "Harvest crew assigned - resolved day 13" - with the id still visible and a journal link, rather than deleting it.
- **Dedup**: a merged duplicate reads "one event, reported twice" with both ids in the detail.
- **Empty state**: "No notices yet. Events appear here as the farm runs." with a link to the farm desk.
- **Primary flow**: open the Journal -> Notices -> read the count header -> filter to actions -> open one notice -> act through the usual preview -> the row resolves in place -> clear filters.

## Data and server needs

- `NoticeView` already carries id, code, message, day, yearIndex, phase and enablingTool (`protocol.ts:3500-3508`); add optional `entityRefs` and `actionLabel` so the row can link an entity and name the action in plain words.
- Expose the full kept slice or a paging cursor on the context; today the UI must choose between the 10-row cap and the 100-row slice it already receives.
- Add `entity`, `actionOnly` and `idFrom`/`idTo` parameters to `get_notices` (`observe.ts:474-494`) and mirror them in the filter form.
- If notices can resolve, publish a resolution state and the journal entry id so the done row is engine truth rather than a UI guess.
- Publish a per-day summary of dropped notices with an actionable flag, or let the client group the full kept slice itself.
- Keep the cap and id construction engine-owned; the UI displays the numbers it is given (`observe-views.ts:30`, `5251-5255`).

## Accessibility

- The feed is a keyboard list: the filter toolbar is first in tab order, arrows move, Enter opens a notice, Escape closes the detail and returns focus to the row.
- Ids and counts use tabular figures; the id chip is selectable text with a keyboard copy shortcut, never an image.
- Action chips are icon plus text, never colour alone, and the count header's accessible name is the same sentence a sighted player reads.
- Reduced motion removes row entry animation; new rows simply appear in id order.
- 360 px: the row wraps event text under the id chip with no horizontal overflow; rows, chips and filter controls are 44 px; axe clean on the inbox and the popover.
- Plain-language notice text, 8th-grade copy; ids are shown but never required to act.

## Player mental model and learnability

- **Prerequisites:** events accumulate in the journal and an old list can be long.
- **Likely misconception:** "The inbox shows everything." The count header and the kept line must teach that the visible list can be shorter than the total.
- **First success:** filtering to action-only and clearing the one notice that was blocking a chore.
- **Teaching order:** count versus visible -> id order -> action chips -> the cap -> older notices -> dedup, each taught by the feed's own labels.
- **Safe practice:** practice mode with a seeded notice burst; opening and filtering never change the farm.

## Usability risks

- **The visible list is mistaken for the whole feed** - prevention: total and visible count always shown together; recovery: the older-notices summary with per-day groups.
- **A dropped notice carried the only action** - prevention: an "includes actions" marker on the summary and an action-only filter that searches the whole feed; recovery: the entity card still exposes the action.
- **Duplicate notices crowd out distinct ones** - prevention: dedup by event with both ids kept in the detail; recovery: a report action from the merged notice.
- **Trust risk: the inbox implies severity it does not have** - prevention: no critical colour and no "important" sort, with copy that says the list is id-ordered; recovery: the action-only filter is the honest prioritization the player controls.
- **An id range silently excludes the actionable notice** - prevention: the range fields show the total bounds and an empty result says "no notices in this range" with a clear-filters action; recovery: one click restores the full feed.

## Emotional experience and pacing

- **Before:** mild inbox dread on a busy morning.
- **During:** the pleasure of a stable, scannable list - nothing jumps around while the player reads.
- **After:** reassurance that the count is honest, even when the feed is long.
- **Peak and ending:** the peak is finding the one actionable notice inside a burst; the ending is the inbox settling to a short quiet list. Remove the suspicion that the game is hiding something.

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
