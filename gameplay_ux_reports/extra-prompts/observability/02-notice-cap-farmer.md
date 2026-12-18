# Notice feed and inbox cap - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/02-notice-cap-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

The honest-total plumbing is real: the Journal's Notices tab leads with the engine's total, discloses the kept slice and the dropped count, states that the list is id-sorted, never invents a severity, and the server proves `noticeCount = notices + noticesDropped` (`src/_elysia/app/tests/observation.test.ts:809-830`). But the inbox itself is the weakest surface in the chain: it renders the *first* ten rows of an ascending id sort (`journal-panel.tsx:926`) - the head of the kept slice, not the newest notices - with no expander, no action-only or entity filter, no detail, no copy-id and no resolution receipt; the enabling tool is a raw tool name that can silently do nothing; Manual mode has no notice inbox at all; and the AI job view shows only the observation JSON. A player can trust the number and still never see the notice that mattered.

## What the prompt asks for

- **Honest totals**: the inbox reports the engine's total notice count while showing only a capped list, and never claims an undercount.
- **Stable order**: the visible slice is id-sorted so the same notices keep the same place across phases.
- **No silent loss of action**: a notice carrying an enabling tool that falls out of the cap is still findable from the inbox, the summary or the entity card.
- **No false priority**: there is no severity field, so the inbox must never imply that critical notices are ranked above routine ones.
- **Clean identity**: distinct events never collapse into one notice and one event never fans out into duplicates.
- **A path to the rest**: older and dropped notices can be read without leaving the inbox.
- The Guided inbox: count header, notice rows (id, event, day, entity, action), a detail popover, an older-notices summary grouped by day with an "includes actions" marker, a burst banner, an empty state and a day-recap total.
- The filter form: entity picker, id range bounded by the total, "only notices with an action" checkbox and a page size capped at the feed limit with its maximum stated; clearing restores the full feed.
- Resolving a notice leaves a visible done row with its id and a journal link - a receipt, not a disappearance - and the action is previewed before commitment.
- The AI cockpit job view shows the raw notice count, the visible slice size and any dropped notice that carried an enabling tool.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Total and visible count shown separately | yes | partial | partial | Header sentence at `journal-panel.tsx:929-941` from `noticeCount` and the kept slice (`observation.ts:6006-6012`); `get_notices` paging returns `total` (`registry/observe.ts:156-163`) but no merged total; cockpit has only raw JSON (`RunDetail.tsx:540-547`) |
| Id-sorted, stable visible slice | yes | no | partial | Engine sorts with `byId` (`observe-views.ts:5230-5233`); `get_notices` returns `state.notices` in insertion order (`registry/observe.ts:492`); cockpit JSON is the sorted observation, unlabeled |
| Actionable notices kept inside the cap | partial | partial | partial | Engine keeps pond/actionable first (`observe-views.ts:5200-5233`); UI shows ten head rows and never explains the priority (`journal-panel.tsx:926, 929-941`); Farm Desk lists every kept actionable notice (`farm-desk.tsx:166-176`) |
| No severity implication | yes | yes | yes | `NoticeView` has no severity field (`protocol.ts:4009-4017`); no severity colour or sort in the list (`journal-panel.tsx:947-975`) |
| Notice row with id, event, day, entity and action | partial | no | no | Id, full message, day/phase and raw tool render (`journal-panel.tsx:951-971`); no entity, no year, no action label; Manual shows raw tool JSON only; cockpit shows observation JSON only |
| Notice detail popover | no | no | no | No detail component; the row is the whole surface (`journal-panel.tsx:947-975`) |
| Older-notices summary grouped by day | no | no | no | Only header and footer counts (`journal-panel.tsx:929-941, 977-982`) |
| Path to dropped notices | partial | partial | partial | Dropped notices leave the context; counts only (`observe-views.ts:5234`); other desks read the kept slice (`farm-desk.tsx:166-176`, `manure-desk.tsx:891-914`, `equipment-desk.tsx:411`); `get_notices` can page all persisted notices (`registry/observe.ts:490-494`) |
| Filters: entity, action-only, id range, page size | no | partial | no | The shared category select is not applied to notices (`journal-panel.tsx:117-127` vs `165-175`); `get_notices` has cursor/limit only (`registry/observe.ts:482-489`) |
| Burst banner | no | no | no | Nothing in the UI consumes the notice delta the engine computes (`observe.ts:4769-4807`) |
| Day-recap notice total | no | no | no | `day-recap-dialog.tsx` has no notice line (`nightCloseRows`, `day-recap-dialog.tsx:26-71`) |
| Resolve a notice in place | no | no | no | Rows never change state (`journal-panel.tsx:947-975`); a notice has no journal link |
| Dedup explanation | no | no | no | Merge/dedup is silent (`observe-alerts.ts:4706-4715`; `invariants-notice-dedup.ts:18-78`) |
| Copy notice id | partial | no | no | Selectable text only (`journal-panel.tsx:951-953`); no copy control or keyboard shortcut |
| AI job view of the notice slice | no | no | no | Run detail shows only the observation JSON, truncated (`RunDetail.tsx:540-547`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

**Resolved since the last run:** none of the previously raised notice-feed issues is fully resolved. Re-checked against today's code, the stacked caps (engine 100 at `observe-views.ts:30`, UI 10 at `journal-panel.tsx:900`), the missing older-notices summary, action-only/entity/id-range filters, notice detail, burst banner, day-recap total, in-place resolution and the AI job-view line all still reproduce at the lines below; the header still separates the engine total from the kept slice (`journal-panel.tsx:929-941`) and the tool chip is still labelled with the raw tool name (`journal-panel.tsx:958-971`), as the previous report described. One old claim needs narrowing rather than a fix: the path to actionable notices is better than the previous report recorded - the Farm Desk's Needs-you queue reads the whole kept slice, not the ten-row inbox slice, and expands the remainder (`farm-desk.tsx:166-176, 459-475, 543-566`), though it carries no notice id and no detail.

- **[Critical] The inbox shows the oldest ten of the kept slice, so new notices cannot appear once ten exist.** `NoticesTab` renders `notices.slice(0, NOTICE_LIMIT)` with `NOTICE_LIMIT = 10` (`journal-panel.tsx:900, 926`) over `context.notices`, which the engine sorts ascending by id (`observe-views.ts:5230-5233`). The engine's kept set is the *latest* 100 in insertion order, but after the id sort its head is arbitrary and usually oldest, so a burst of 24 new notices stays invisible while the tab badge climbs, and a kept actionable notice can be unreachable from the only list that shows notice ids. The Farm Desk queue (`farm-desk.tsx:166-176`) is the only mitigation and only for actionable notices. Showing the tail, or paging newest-first, would fix it with no server change.
- **[High] No path past the ten-row UI cap.** The whole kept slice is already in the browser (`observation.ts:6009-6012`), but the footer only says "Showing 10 of 100 kept notices; the engine holds 143 in total" (`journal-panel.tsx:977-982`). There is no expansion, pager, page-size control or summary, so 90 kept notices are unreachable from the inbox even though nothing was dropped by the engine.
- **[High] No older-notices summary with per-day groups or an "includes actions" marker.** The header carries counts (`journal-panel.tsx:929-941`) but no grouped list. For engine-dropped notices the client has nothing to group: the observation sends only counts (`observe-views.ts:5234, 6036-6038`), and `actionableNotices` is a whole-feed count, not a count of dropped actionable ones.
- **[High] No notice filters, and the visible Journal filter is inert on this tab.** There is no action-only checkbox, entity picker, id-from/id-to pair or page size; the Everything/Crops/Animals/Money select (`journal-panel.tsx:117-127`) is applied to turns, inbox, alerts and deadlines (`journal-panel.tsx:69-80`) but not to notices (`journal-panel.tsx:165-175`), so it looks like a notice filter and does nothing. `get_notices` still accepts only cursor/limit (`registry/observe.ts:482-489`).
- **[High] No notice detail.** The row shows id, message, day/phase and tool (`journal-panel.tsx:947-975`); it never shows the notice code, the crop year, a calendar date, related entities, "why it was kept in the feed", or a copy-id control. `NoticeView` already carries `code` and `yearIndex` (`protocol.ts:4009-4017`) and the engine resolves a calendar `date` per notice (`observe.ts:2043-2056`) that the protocol projection drops.
- **[High] The enabling tool is a raw tool name and can be a dead end.** The chip's label is the mono tool id (`journal-panel.tsx:958-971`); clicking calls `useToolByName` (`GameScreen.tsx:504-507, 1088`), which opens the generic action dialog with no entity prefill and silently returns when no action matches (tool unavailable this phase, not in the catalog, or a placeholder). The Farm Desk does this better: it hides the button unless the tool is available and shows a human label (`farm-desk.tsx:543-557`).
- **[High] No resolution receipt.** Acting from a notice never changes the notice row: there is no done state, no retained id, no journal link (`journal-panel.tsx:947-975`). The Inbox tab already has the pattern - `done`/`refused` badges and a `Journal · Day N` link (`journal-panel.tsx:534-568`) - but the notices tab does not reuse it.
- **[High] No burst signal and no day-recap notice total.** The engine computes `noticeCountDelta` and `noticesDroppedDelta` (`observe.ts:3483, 4761-4807`) and the UI consumes neither; nothing says "24 new notices this phase". The day recap has no notice line at all (`day-recap-dialog.tsx:26-71`), and only the season recap mentions the cap, when a grid check is unavailable (`season-recap.ts:643-650, 707-719`).
- **[High] The AI job view has no notice metrics.** Run detail renders the observation as a `<details>` JSON block truncated to 20,000 characters (`RunDetail.tsx:540-547`). There is no raw notice count, visible slice size, dropped count or dropped-actionable line - and whether the notices survive the truncation depends on key order (`unverified static`).
- **[Medium] The header stacks three numbers that read as one.** "143 notices - showing 10 of 100, sorted by id; 43 dropped by the engine cap; 5 carry an action" (`journal-panel.tsx:929-941`) mixes the engine total, the kept slice, the UI cap and the whole-feed actionable count in one sentence, and the tab badge has no tooltip repeating them. A player reconciling 143 against 10 has to know that 100 is "kept" and 43 is "dropped".
- **[Medium] The cap's selection rule is invisible.** The engine favours pond notices and other actionable notices inside the 100 (`observe-views.ts:5206-5229`) and only then sorts by id, so a missing low id can look arbitrary; the UI only says "sorted by id" (`journal-panel.tsx:933`).
- **[Medium] Cross-year notices are ambiguous.** Rows show `day N · phase` without the year (`journal-panel.tsx:955-957`) although `NoticeView` carries `yearIndex` (`protocol.ts:4014`); day 3 of last year and day 3 of this year read identically.
- **[Medium] Manual mode has no notice inbox.** `PlayScreen` renders alerts and deadlines only (`PlayScreen.tsx:1030-1031`); notices are reachable only by calling `get_notices` and reading raw JSON. Worse, its total pages `state.notices` (`registry/observe.ts:492`) while the Guided inbox's total is the merged, deduped observation count (`observe-views.ts:5184-5199, 5234, 6036`), so the two modes can quote different totals for the same farm.
- **[Medium] False empty state while loading, and no way back.** `NoticesTab` gets `context?.notices ?? []` (`journal-panel.tsx:166`) and shows "No notices yet. Events appear here as the farm runs." (`journal-panel.tsx:942-945`) even when the context is still undefined; the empty state has no link to the farm desk.
- **[Medium] Touch targets are far under 44 px and the list has no keyboard semantics.** The notice tool chip is `py-0.5 text-[10px]` (`journal-panel.tsx:964-971`), the tab buttons are `px-2 py-1 text-xs` (`journal-panel.tsx:105-109`), and even the shared Button tops out at `h-9` (`button.tsx:21-30`). Rows are plain `li`s with only the tool button focusable (`journal-panel.tsx:947-975`): no arrow keys, no Enter-to-open, no Escape.
- **[Low] Copy id is only manual text selection.** The id is `select-text font-mono` (`journal-panel.tsx:951-953`) with no copy button or shortcut, while the prompt asks for a row-menu copy.
- **[Low] Tabular figures are partial.** Only the total uses `tabular-nums` (`journal-panel.tsx:930`); the day/phase and tab counts do not (`journal-panel.tsx:111, 955-957`).
- **[Low] "Notices" competes with a separate "Inbox" tab.** The tab strip has both `inbox` and `notices` (`journal-panel.tsx:39, 99-114`), where "inbox" is action receipts and "notices" is the engine feed; the prompt calls the notice feed the inbox, so the naming works against the mental model.

## Proposed UX

- **Count header, one number per label:** "143 notices · 100 kept · showing 1-10" with a "newest first" default and a "by id" toggle; a second muted line "43 dropped by the engine cap · 5 carry an action"; the tab badge tooltip repeats the same sentence. Never print a bare "of 100" next to "143".
- **Paged list with no server work:** a page-size select (10 / 25 / 50 / 100, maximum stated) with previous/next over the kept slice, defaulting to newest-first (day, then id) so a burst is visible immediately; keep an id-order toggle for the stable-record use case.
- **Filter bar on the notices tab:** a labelled "only notices with an action" checkbox, an entity select, two bounded id fields (0 to the engine total, low <= high) and a clear-filters button that restores the full feed in one click; the shared category select should be hidden on this tab rather than left inert.
- **Older-notices summary:** a collapsible footer grouped by day over the kept-but-not-shown rows, each group showing its count and an "includes actions" marker derived from `enablingTool`; engine-dropped rows appear only if the observation ever publishes them.
- **Row:** copyable id chip with a copy button, message, "day N · year Y · phase", entity links parsed from the message against `context.records` (`linkedRecordsFromText`, `office-links.ts:96-111`), and an action chip with a human label plus the tool id as tooltip.
- **Detail (popover or expander):** code, calendar date, year, entity, enabling action, "why it was kept" ("carries an action", "among the newest 100"), copy id.
- **Resolve in place:** after the usual preview and receipt, the notice row becomes "Harvest crew assigned - resolved day 13" with the id still visible and a link to the journal line; it stays until the engine drops it.
- **Burst banner:** "24 new notices this phase · 5 with actions" with a link that switches to the action-only view; the day recap adds "Notices: 24 new · 143 total".
- **Cockpit:** a Notices block in the job view with total / kept / shown / dropped / dropped-actionable and the enabling tools of dropped notices, instead of making the reader scroll JSON.
- **Recovery path:** keep the Farm Desk Needs-you queue as the cross-check, but add the notice id there too so a player can match it to the inbox.

## Data and server needs

- `NoticeView` (`protocol.ts:4009-4017`) already carries id, code, message, day, yearIndex, phase and enablingTool; add `date` (the engine already resolves it, `observe.ts:2043-2056`), optional `entityRefs` (or let the UI parse the message as the Inbox already does), and, if the engine ever publishes a resolution, `resolved` plus the journal entry id.
- `TurnContext` (`protocol.ts:4723-4736`) already carries `notices`, `noticeCount`, `noticesDropped` and `actionableNotices`; add `noticeCountDelta`/`noticesDroppedDelta` (already computed at `observe.ts:3483, 4761-4807`) for the burst banner, and a dropped-actionable count if one is published.
- The kept slice already reaches the client in full (`observation.ts:6009-6012`), so paging, grouping the kept slice, action-only/entity filters inside it and a page-size cap need no server change at all.
- `get_notices` (`registry/observe.ts:472-496`) exposes cursor/limit only and pages `state.notices` (`registry/observe.ts:492`); its total can disagree with the inbox's merged total (`observe-views.ts:5184-5199, 5234, 6036`). Adding entity/action/id-range arguments there is a tool-contract change, listed under core dependencies.
- A resolution receipt is engine truth: without a published state the UI can only keep a local done marker keyed by notice id, which would be lost on reload.

## Accessibility

- Make the feed a real keyboard list: roving tabindex, Up/Down/Home/End, Enter to open the detail, Escape to close and return focus to the row, and put the filter toolbar first in tab order. Today rows are `li`s with one focusable tool button (`journal-panel.tsx:947-975`).
- The tab strip is a row of plain buttons (`journal-panel.tsx:99-114`) with no tablist/tab semantics or arrow-key movement; either add them or keep plain buttons but move focus predictably.
- 44 px targets: the tool chip and tab buttons are roughly 20-26 px tall (`journal-panel.tsx:105-109, 964-971`); the shared Button is at most 36 px (`button.tsx:21-30`).
- Use `tabular-nums` for the day/phase, ids and tab counts, not only the total (`journal-panel.tsx:930`), and keep the id as selectable text with a keyboard copy shortcut (`journal-panel.tsx:951-953`).
- Action chips should be icon plus text and never colour alone; the current chip is text-only, which is acceptable, but a severity colour must never be added since no severity exists.
- Reduced motion: the notice list has no entry animation today; if a resolved/fade state is added, gate it on `html[data-motion='reduced']` as `global.css:266` already does for `fb-burst`.
- 360 px: the row uses `flex-wrap` (`journal-panel.tsx:950`), but the long mono id and tool name have no `break-words`; overflow is `unverified static` without a browser.
- `aria-live="polite"` sits on the whole Journal section (`journal-panel.tsx:129`), so every tab switch and refresh re-announces the full list; move it to the count/status line. The count header has no `aria-label` override, so its accessible name is the visible sentence - that part is good.
- axe cleanliness on the notices list and a detail popover is `unverified static`.

## Player mental model and learnability

- **Prerequisites:** the student knows events accumulate in the journal, that an old list can be long, and that a "notice" is a message from the farm.
- **Likely misconception:** "the inbox shows the newest notices" and "the number on the tab is unread". Neither holds: the list is the id-sorted head (`journal-panel.tsx:926`) and the badge is the engine total (`journal-panel.tsx:86`). The header must say which is which.
- **First success:** spotting an action-carrying notice, opening its tool and clearing the chore - currently easier from the Farm Desk queue (`farm-desk.tsx:166-176`) than from the Journal.
- **Teaching order:** total vs kept vs shown -> id order -> action chips -> the cap -> older notices -> dedup, each taught by the feed's own labels.
- **Safe practice:** a practice session seeded with a notice burst; opening, paging and filtering never change the farm.

## Usability risks

- **The visible list is mistaken for the whole feed** - prevention: total, kept and shown always labelled together, with a tooltip on the badge; recovery: the older-notices summary and pager.
- **A dropped notice carried the only action** - prevention: an "includes actions" marker and an action-only filter that searches the whole feed; recovery: the Farm Desk queue and the entity card, both of which currently omit the notice id.
- **The newest notice is never seen** - prevention: default newest-first or show the tail; recovery: an id-order toggle plus a pager (`journal-panel.tsx:926`).
- **Trust risk: two caps, one sentence** - prevention: say "90 kept but not shown" separately from "43 dropped by the engine cap"; recovery: expand the kept slice, which is already client-side (`observation.ts:6009-6012`).
- **An id range silently excludes the actionable notice** - prevention: bounded fields with the total as max and an empty result saying "no notices in this range" plus clear-filters; recovery: one click restores the feed.
- **The tool chip is a dead end** - prevention: hide or disable it with a reason when no action matches, and prefill the entity; recovery: the Farm Desk button does hide it when unavailable (`farm-desk.tsx:543-557`).
- **The filter select looks like it filters notices** - prevention: hide it on the notices tab or make it apply; recovery: clear-filters.

## Emotional experience and pacing

- **Before:** mild inbox dread on a busy morning, sharpened by a badge that keeps climbing while the list stays frozen on old rows.
- **During:** the pleasure of a stable, scannable list - but stability becomes suspicion when nothing new ever appears.
- **After:** reassurance that the count is honest, even when the feed is long, and that the one actionable notice was found.
- **Peak and ending:** the peak is finding the one actionable notice inside a burst; the ending is the inbox settling to a short quiet list. Remove the suspicion that the game is hiding something - currently the head slice earns that suspicion.

## Juice and feedback moments

- **Cap engages** (level 1): the header line changes to "showing 1-10 of 100 kept" with a quiet underline; reduced motion: same; sound: none. Today the only change is the count text (`journal-panel.tsx:929-941`).
- **Actionable notice cleared** (level 2): the row resolves to done and the action chip fades; reduced motion: instant state change; sound: soft tick, opt-in. Today the row does not change at all (`journal-panel.tsx:947-975`).
- **Burst settles** (level 3): the count stops climbing and the day recap shows the final total; reduced motion: static total; sound: quiet chime, opt-in. Today there is no burst surface, even though the delta exists (`observe.ts:4769-4807`).

## Open questions

- Should the inbox default to newest-first, or is id order the intended "stable record"? Is id order even intuitive to students, or does it need a plain-language label like "oldest first"?
- Is the ten-row UI cap deliberate? The turns and inbox tabs use the same `slice(0, 10)` pattern (`journal-panel.tsx:315, 658`), which suggests a shared habit rather than a notice-specific decision.
- Should the player be able to raise the cap for one session, or is a fixed 100 the right honesty?
- When a dropped notice had an action, should the inbox always surface it, or only when the player filters?
- Should the tab be renamed "Inbox" and the receipt tab something else, given the prompt's vocabulary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - **unmet**: the action affordance is the raw tool name (`journal-panel.tsx:958-971`), and Manual/cockpit notices are raw JSON (`PlayScreen.tsx:1030-1031`, `RunDetail.tsx:540-547`).
- [x] Every expensive or irreversible action has a preview and a confirmation - **met**: the notice chip opens the normal `ActionDialog` (`GameScreen.tsx:504-507`), which has a preview stage and a confirm button (`action-dialog.tsx:115, 275, 481-484`); the inbox never mutates directly.
- [ ] The result is visible in the journal/inbox and can be inspected - **partial**: the Turns tab shows a receipt (`journal-panel.tsx:344-402`) and the Inbox tab shows done/refused rows with journal links (`journal-panel.tsx:534-568`), but the notice row itself never changes (`journal-panel.tsx:947-975`).
- [x] The header states the total notice count and the visible count separately whenever they differ - **met** in Guided Farm: "143 notices - showing 10 of 100" (`journal-panel.tsx:929-941`), backed by the server test `observation.test.ts:809-830`; Manual/cockpit do not show the merged total.
- [x] The visible slice is id-sorted and keeps the same order across phases - **met for order**: the engine sorts by id (`observe-views.ts:5230-5233`) and the header says so; the engine test checks `sortedById` (`enh-w43-observation-visibility.test.ts:48-98`). Membership is not stable - the head ten churn as the cap binds.
- [ ] A notice dropped by the cap that carried an action is findable from the summary or the entity card - **unmet**: no summary; entity records explicitly skip notices (`records.ts:20-33`); the Farm Desk queue is a partial mitigation without ids (`farm-desk.tsx:166-176`).
- [ ] Distinct events do not collapse into one notice, and one event does not appear as duplicates - **partial**: the engine enforces stable ids and merges duplicates (`observe-alerts.ts:4706-4715`; `invariants-notice-dedup.ts:18-78`), but the UI never explains a merge or shows both ids.
- [x] The inbox never labels or sorts notices by severity, since no severity field exists - **met**: `NoticeView` has no severity (`protocol.ts:4009-4017`) and the list has no severity styling or sort (`journal-panel.tsx:947-975`).
- [x] The total matches the engine's notice count, never the length of the capped list - **met**: `noticeCount` is engine state (`observe-views.ts:6036-6038`) and the server test asserts it equals slice plus dropped (`observation.test.ts:809-830`).
- [ ] Resolving a notice leaves a visible done row with its id and a journal link - a receipt, not a disappearance - **unmet**: no resolution state exists on notice rows (`journal-panel.tsx:947-975`).
- [ ] The filter's id range is bounded by the total and the page size is capped with its maximum stated; no raw id is needed to act - **unmet**: there is no id range or page size (`journal-panel.tsx:117-127` is a category select, inert on notices); acting via the tool chip does not need an id.
- [ ] At 360 px rows wrap without overflow, targets are 44 px, and axe is clean for serious/critical issues on the inbox and popover - **unmet**: targets are 20-26 px (`journal-panel.tsx:105-109, 964-971`), there is no popover, and 360 px/axe are `unverified static`.
- [ ] A test names the cap: with more notices than the cap, the header shows both numbers and the same ids keep the same order across two phases - **partial**: `journal-panel.test.ts:65-109` covers the ten-row disclosure and `observation.test.ts:809-830` covers total = slice + dropped; `enh-w43-observation-visibility.test.ts:48-98` covers id sorting, but no test compares the same ids across two phases and none asserts the 143/100/10 hierarchy.

## Core dependencies (out of scope)

- The notice cap, its exact value and the last-N slicing are engine-owned (`observe-views.ts:30, 5200-5234`).
- The priority keep of pond and other actionable notices inside the cap is engine-owned (`observe-views.ts:5206-5229`).
- Notice id construction, uniqueness, merging and the dedup invariant are engine-owned (`observe-alerts.ts:4706-4727`; `state/invariants-notice-dedup.ts`); the UI displays the ids it is given.
- The absence of a severity field is an engine contract (`protocol.ts:4009-4017`); the UI must not invent one.
- The notice count, the dropped count and the actionable count are engine state (`observe-views.ts:6036-6038`); the UI displays them and never recomputes them from the visible slice.
- `get_notices` paging semantics and its count over `state.notices` are engine/tool-owned (`registry/observe.ts:472-496`); changing its arguments for entity/action/id-range filters is out of scope here.
- Whether a notice is ever resolved and removed from engine state is engine-owned; the UI can only display a state the engine publishes.
- Synthetic cold-exposure notices merged into the feed are engine-owned (`observe-views.ts:5151-5199`).
