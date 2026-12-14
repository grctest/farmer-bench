# Notice-cap farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/02-notice-cap-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already produces an actionable-first, id-sorted notice slice beside a truthful total and dropped count, and Manual can page the raw notice list, but no Guided Farm or cockpit surface renders notices, and the Journal "Inbox" is a different tool-result feed capped at 50 and shown 10 at a time with no total-versus-visible line.

## What the prompt asks for

- The inbox reports the total notice count while showing only the capped list, and never claims an undercount.
- The visible slice is sorted by notice id so the same notices stay in the same place across phases.
- A notice carrying an enabling tool that falls out of the cap is still findable.
- Notices have no severity field, so the inbox never implies critical notices are ranked above routine ones.
- Distinct events never collapse into one notice, and one event never fans out into misleading duplicates.
- The player can read older or dropped notices without leaving the inbox.
- A count header separates total from visible: "143 notices - showing the latest 100, sorted by id."
- Notice rows carry an id chip, event text, day, entity and an action chip when one exists.
- Filters cover entity, action-only and id range, with a page-size control capped at the feed limit.
- A burst banner appears when the unread count jumps by more than a handful in one phase.
- The day recap carries the notice total, and the AI job view shows raw count, visible slice and dropped actionable notices.
- The empty state explains that events appear here as the farm runs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Total count separate from the visible slice | no | partial | no | The engine publishes `noticeCount`, `noticesDropped` and `actionableNotices` (`observe-views.ts:5141-5144`); `get_notices` with cursor/limit returns `items`, `total`, `nextCursor` and `limit` (`observe.ts:131-165`, `471-491`); no Guided surface reads either |
| Id-sorted stable notice list | no | partial | no | The observation sorts the kept slice with `byId` (`observe-views.ts:4574`); `get_notices` returns stored notice order (`observe.ts:468-495`) and no UI list exists |
| Dropped actionable notice still findable | no | partial | no | Actionable notices are kept first (`observe-views.ts:4562-4571`) and counted (`5144`); no dropped-actionable id list is published, but Manual can page all retained notices |
| No false severity | partial | partial | no | `NoticeState` has no severity (`record-state.ts:33-43`) and `NoticeObservation` adds none (`observe.ts:1731-1743`); the Journal inbox shows done/refused badges instead (`journal-panel.tsx:300-305`) |
| Clean identity, no collapse or fan-out | partial | partial | no | `addNoticeOnce` dedups by notice id (`machinery-system.ts:1624-1632`); no surface ever shows two ids for a merged event |
| Read older notices without leaving the inbox | no | partial | no | `get_notices` pages with `cursor`/`limit` up to 200 (`observe.ts:468-495`); the Journal inbox cannot page |
| Count header with cap language | no | no | no | No notice header exists |
| Notice row with id chip, day, entity, action chip | no | no | no | `InboxEntryView` has `tool`, `code`, `ok`, `text`, `at`, `details`, `raw` (`protocol.ts:1179-1189`) - no notice id, day, phase, entity or enabling tool |
| Notice detail popover | no | no | no | No notice detail component exists |
| Older-notices summary | no | no | no | `noticesDropped` is published but never shown |
| Burst banner | no | no | no | The day recap counts inbox entries (`feedback.ts:54-70`), not notices |
| Entity / action-only / id-range filters | no | partial | no | `get_notices` accepts cursor and limit only (`observe.ts:477-484`) |
| Day-recap notice total | no | no | no | `day-recap-dialog.tsx:17-24` renders `describeFarmDelta` lines only |
| AI job view of counts and dropped actions | no | no | partial | `AIScreen.tsx:806-838` streams log lines and a timeline; no notice accounting |
| Empty state | partial | partial | no | The Journal Inbox tab says "Nothing yet." (`journal-panel.tsx:292-294`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/journal-panel.tsx:52-67` labels a tab "inbox", but it renders `InboxEntryView` tool results from `SessionDetail.inbox`, not engine notices; the two feeds share a word and nothing else.
- `src/_astro/src/components/game/journal-panel.tsx:297` slices inbox entries to 10 while the tab count (`64`) is the full list length, so the visible list silently undercounts; the server itself caps the list at 50 (`manager.ts:883`).
- `src/_astro/src/components/game/journal-panel.tsx:346-362` and `364-388` slice alerts and deadlines to 10 with the same silent truncation.
- No component reads `observation.notices`, `noticeCount`, `noticesDropped` or `actionableNotices`; `TurnContext` types `observation` as `unknown` (`protocol.ts:1194`) and has no notice field (`protocol.ts:1191-1216`).
- `notices`, `scheduled` and `ledger` are explicitly skipped when records are collected (`records.ts:15-27`), so the office and journal cannot reach notices through records either.
- The Farm Office "Needs attention" block lists at most six alerts (`office-dialog.tsx:375`, `611-628`), and alerts are not notices.
- There is no notice action chip, so an `enablingTool` on a notice can never be used from the UI.
- There is no unread or burst concept: the day recap's "new messages" is the change in inbox length (`feedback.ts:54-70`).
- `get_notices` is the only notice surface and it lives behind the tool index; its result is raw rows in the inbox.

## Proposed UX

- **Notice feed card** in the Journal's Inbox tab: a header "143 notices - showing the latest 100, sorted by id." with the total in strong weight and the visible count muted.
- **Notice row:** id chip (selectable monospace text), event text, day badge, entity link and an action chip when `enablingTool` exists. No severity colour is rendered because the engine has no severity field.
- **Notice detail popover:** full message, day and phase, related entity, enabling action button, and a "why it was kept" line explaining the cap policy in plain words.
- **Older-notices summary row:** grouped by day with a count per group and an "includes actions" marker when a dropped notice had a tool.
- **Burst banner:** "24 new notices this phase" with a link that turns on the action-only filter.
- **Filter bar:** entity picker, action-only toggle and id-range inputs; filtering narrows the list but never changes the total.
- **Copy id** row action with a clipboard confirmation.
- **Empty state:** "No notices yet. Events appear here as the farm runs." with a link to the farm map.
- **Keep alerts separate:** the Alerts tab stays "Alerts" and the notice card says "Notices", so the two feeds are never confused.
- **Primary flow:** open the journal -> read the count header -> scan by id -> open one notice -> jump to its tool -> the notice resolves to done and the total drops by exactly one.

## Data and server needs

- Project `notices`, `noticeCount`, `noticesDropped` and `actionableNotices` from the observation into `TurnContext` (`observe-views.ts:5141-5144`), or expose a typed helper over `TurnContext.observation`.
- Add a typed `NoticeView` to `protocol.ts` with `{ id, code, message, day, yearIndex, phase, date, enablingTool? }`, mirroring `NoticeObservation` (`observe.ts:1731-1743`).
- Preserve the engine cap and slicing; the UI must never recompute the total from the visible list.
- Add a bounded `droppedActionableIds` list from the engine (or a count plus the oldest dropped id) so the summary can mark actions without a UI guess.
- Resolution needs a server path: either a notice read/resolve tool or an inbox-style record with a stable id, so "done" survives a reload; today notices live only in `state.notices` (`record-state.ts:33-43`).
- Extend `get_notices` with entity and action-only filters if Manual is to match the prompt, since it currently accepts cursor and limit only (`observe.ts:477-484`).
- Feed the day recap a notice delta (`noticeCountDelta` already exists in the delta type, `observe.ts:4076-4078`) instead of the inbox-length delta.
- `GET /api/sessions/:sessionId` already carries `context` and `inbox` (`routes/sessions.ts:58-62`); no new route is strictly required if notices ride in `TurnContext`.

## Accessibility

- The feed is a keyboard list: the filter toolbar is reachable first, arrows move, Enter opens, Escape closes the popover.
- Ids and counts use tabular figures; the id chip is selectable text, not an image.
- Action chips are icon plus text, never colour alone.
- New rows appear in id order with no entry animation under `prefers-reduced-motion` (`global.css:216-226`).
- Plain-language notice text; the id is always available but never required to act.
- The count header is part of the list's accessible name so screen readers hear total versus visible.
- The cap line and the older-notices summary are announced politely when the feed refreshes, not assertively.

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
- **Trust risk: the inbox implies severity it does not have** - prevention: no critical colour or "important" sort, and copy that says the list is id-ordered; recovery: the action-only filter is the honest prioritization the player controls.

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

## Core dependencies (out of scope)

- The notice cap, its exact value and the last-N slicing are engine-owned (`MAX_OBSERVED_NOTICES = 100`, `observe-views.ts:31`).
- Notice id construction and uniqueness are engine-owned; the UI displays the ids it is given.
- The absence of a severity field is an engine contract; the UI must not invent one.
- The notice count is engine state; the UI displays it and never recomputes it from the visible slice.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/journal-panel.tsx:52-67` labels a tab "inbox", but it renders `InboxEntryView` tool results from `SessionDetail.inbox`, not engine notices; the two feeds share a word and nothing else.
  - `src/_astro/src/components/game/journal-panel.tsx:297` slices inbox entries to 10 while the tab count (`64`) is the full list length, so the visible list silently undercounts; the server itself caps the list at 50 (`manager.ts:883`).
  - `src/_astro/src/components/game/journal-panel.tsx:346-362` and `364-388` slice alerts and deadlines to 10 with the same silent truncation.
  - No component reads `observation.notices`, `noticeCount`, `noticesDropped` or `actionableNotices`; `TurnContext` types `observation` as `unknown` (`protocol.ts:1194`) and has no notice field (`protocol.ts:1191-1216`).
  - `notices`, `scheduled` and `ledger` are explicitly skipped when records are collected (`records.ts:15-27`), so the office and journal cannot reach notices through records either.
  - The Farm Office "Needs attention" block lists at most six alerts (`office-dialog.tsx:375`, `611-628`), and alerts are not notices.
  - There is no notice action chip, so an `enablingTool` on a notice can never be used from the UI.
  - There is no unread or burst concept: the day recap's "new messages" is the change in inbox length (`feedback.ts:54-70`).
  - `get_notices` is the only notice surface and it lives behind the tool index; its result is raw rows in the inbox.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
