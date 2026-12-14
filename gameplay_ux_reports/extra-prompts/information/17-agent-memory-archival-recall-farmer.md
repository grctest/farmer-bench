# Agent-memory archival recall - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Info desk now has a Notebook tab with the Farm notebook card, one bounded archive page with reason filters and copy-visible, an overflow banner, a scratchpad card with its snapshot stamp and a restore flow with an in-card preview and confirm, but version compare, the "memory changed" journal line, a save receipt, the AI-cockpit page-size/overflow brief and in-card paging are still absent, and the loaded archive page is the oldest 20 entries while the copy calls it the newest.

## What the prompt asks for

- Recover old notes: every overwritten entry paged back with its reason and stamp.
- Keep patch forms clean: structured and legacy forms separate, identical rewrites create no archive churn.
- Surface loss: overflow drops the oldest entries and shows a count.
- Understand the scratchpad: clears at the day boundary, a stamped copy is snapshotted first.
- Persist sections, entries and archive across save and restore.
- Be honest: a silent success on a lost entry is a failure.
- Guided Farm: a Farm notebook card, a "memory changed" journal line, an overflow banner.
- Manual: a brief `update_memory` form with a section picker and a patch preview.
- AI cockpit: memory calls, archive page size and overflow count for the run.
- Empty and unavailable states, warnings before a clear, and never hiding an overflow, a clear, or patch-vs-rewrite.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notebook card: sections, counts, latest stamp, entry chips, legacy preview | yes | no | no | `memory-notebook.tsx:125-222`, `memory-desk.ts:78-99`, `info-desk.tsx:1222-1236` |
| Archive page with reason and stamp | yes (first page) | partial | partial | `memory-notebook.tsx:239-425`, `memory.ts:744-765`, `decision-trace-panel.tsx:141` |
| Compare two versions side by side | no | no | no | No compare view in `memory-notebook.tsx`; each archive row shows one value |
| Restore an old value as a new entry | yes | partial | no | `memory-notebook.tsx:347-395`, `restoreArgs` `:44-58`; the Manual dialog renders no patch (`registry.ts:390-415`) |
| Filter by reason | yes | no | no | `memory-notebook.tsx:273-283`; the engine records only `overwritten`/`deleted` (`memory.ts:117`) |
| Export the visible entries | partial | no | no | Copy-visible only (`memory-notebook.tsx:284-294`, `copyText` `:60-66`); no text view or file |
| Overflow banner with a dropped count | yes | no | no | `memory-notebook.tsx:224-235`, `memory-desk.ts:120`, `memory.ts:629`, `:668` |
| Scratchpad card, clear note, snapshot stamp | yes | no | no | `memory-notebook.tsx:435-471`, `memory-desk.ts:100-104`, `:121-125`, `phase-advance.ts:48` |
| Persist across save and restore | partial | partial | partial | `snapshot-storage.ts:291-318` writes `memory_snapshot`; no receipt or restore result in the UI |
| Honest failure states | partial | partial | partial | `MEMORY_SCHEMA_VIOLATION`, `UNKNOWN_ID`, `MEMORY_SECTION_FULL`, `CONFIRM_REQUIRED` (`registry/memory.ts:374-499`); `language.ts` explains only `UNKNOWN_ID` `:11` and `CONFIRM_REQUIRED` `:113` |
| Manual form: section picker and patch preview | no | no | no | The recorded arg tables carry no `section`/`value`/`patch`/`scratchpad` for `update_memory` (`input-schema-fallbacks.json:3`) |
| Cockpit brief: memory calls, page size, overflow | no | no | partial | The decision trace names the call (`decision-trace-panel.tsx:141`); page size (20, `memory-desk.ts:15`) and overflow are not shown |
| "Memory changed" journal line | no | no | no | The journal is client-side (`language.ts:540-575`); `recordTurnResult` writes only the generic turn row (`GameScreen.tsx:482-491`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- Version compare is missing: the archive list shows one value per row (`memory-notebook.tsx:302-399`) and nothing puts two entries side by side with changed words highlighted.
- The loaded archive page is the oldest 20 entries, not the newest: `paginateMemoryArchive` slices append-order history (`memory.ts:744-765`) and the projection always asks for cursor 0 (`memory-desk.ts:68`), while the copy says "The newest 20 ... are loaded" (`memory-notebook.tsx:245`) and "Older entries are not loaded" (`:403`).
- Paging beyond page one is only a hand-off: "Page older entries" prefills `archive`, `cursor` and `section` into the generic `get_memory` dialog (`memory-notebook.tsx:401-421`), whose declared schema carries none of `archive`/`section`/`entry_id` (`input-schema-fallbacks.json:3`, `registry.ts:390-415`), so the dialog cannot show what it will page.
- Restore opens `update_memory` with a `patch`/`section`/`value`/`scratchpad` prefill (`memory-notebook.tsx:44-58`, `GameScreen.tsx:388-407`) that the form never renders, because those keys are not in the tool's declared surface - the player confirms a payload they cannot see.
- "Edit scratchpad" sends `scratchpad` (`memory-notebook.tsx:454-469`), a key absent from `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1188-1211`) and so from the closed per-domain validation schema (`registry.ts:242-261`); the call risks a `VALIDATION_ERROR` and no test covers it.
- `MEMORY_SCHEMA_VIOLATION` and `MEMORY_SECTION_FULL` have no plain-language copy; `explainCode` falls back to de-underscored code words (`language.ts:367-382`).
- No "memory changed" journal line: a restore is only visible as a generic inbox row (`manager.ts:176-207`) whose raw JSON is capped at 8,000 characters (`manager.ts:194`).
- No save receipt: the card says so explicitly (`memory-notebook.tsx:427-430`), but a restored session still cannot show which entries persisted.
- The section "last change" stamp is derived only from archive entries (`memory-desk.ts:71-77`), so a new-entry-only write or a scratchpad edit leaves the row at "never changed" or a stale day, and `changedToday` (`memory-notebook.tsx:136-139`) can be false after a real change.
- The overflow banner has no day ("dropped on day 60" in the prompt): the engine keeps only a cumulative count (`memory.ts:629`, `:668`), and "The retained entries are listed below" (`memory-notebook.tsx:232-233`) over-promises when more than 20 are retained.
- There is no "cleared" or "promoted" reason to filter: the engine records only `overwritten` and `deleted` (`memory.ts:117`), and the scratchpad snapshot is filed as `deleted` (`memory.ts:648-680`).
- Copy-visible fails silently when the clipboard is unavailable, and the "Copied" state never resets (`memory-notebook.tsx:60-66`, `:84`, `:284-294`).
- The notebook sits in the Info desk (`office-dialog.tsx:157`, `info-desk.tsx:1222`) rather than the Records desk the prompt names, and the glossary has no "patch" or "archive" entry (`glossary.ts`).
- No warning that the scratchpad will clear at the end of today; the card states the rule only after the clear (`memory-notebook.tsx:442-446`).

## Proposed UX

- **Version compare:** select an archive row and press "Compare with current" to open a two-column sheet - archived value and stamp on the left, the section's current value on the right - with changed words marked by weight and underline, not colour alone, and unchanged text muted.
- **Archive paging inside the card:** keep the page cursor in component state, show "page 2 of 5 · entries 21-40 of 87", and let Older/Newer move by one page using the published cursor; keep the tool hand-off as a "Read the rest in the memory tool" link that carries the visible cursor.
- **Journal line:** after a turn whose calls include `update_memory`, append "The notebook changed: Plans · plan-1 overwritten (day 19)." with an "Open notebook" link; after a restore, "Restored the day-12 plan note; the day-19 note is kept in the archive".
- **Save receipt:** after a restore, a strip "Memory saved: 14 entries, 3 archived · 0 unsaved", or the list of entries that did not persist, sourced from the snapshot write.
- **Cockpit brief:** a Memory row in the run detail - calls by verb, archive page size (20 in the card, 10 by default in the tool), retained entries, overflow count.
- **Manual form:** a section picker over the seven sections, an entry-id picker per section, a value editor, a "patch vs full rewrite" toggle and a preview of the resulting entry; hide the unrelated paging fields.
- **Row honesty:** show the current-value stamp from the state itself, and mark identical rewrites "unchanged - nothing archived".
- **Overflow copy:** "The archive is full: N entries were dropped and cannot be recovered. The remaining M are listed below." with a day only when the engine records one.
- **Scratchpad warning:** "Clears at the end of today" while the day is open, plus "Last stamped copy: day 6" linking to its archive row.

## Data and server needs

- `MemoryDeskView` (`protocol.ts:1647-1659`) grows a page cursor parameter on the projection (today fixed at 0, `memory-desk.ts:68`), a `previousCursor`, a per-section `currentStamp`, and a `saveReceipt` field.
- `get_memory` and `update_memory` need declared provider schemas for `section`, `entry_id`, `archive`, `cursor`, `value`, `patch`, `scratchpad`, `confirm_delete` and `deleteSection` (`registry/memory.ts:359`, `:416`; `registry.ts:390-415`), otherwise no form can show them.
- A per-drop day stamp needs an engine change (`memory.ts:51-63`); until then the copy stays count-only.
- The save receipt comes from the run store's memory snapshot write (`snapshot-storage.ts:291-318`); publish persisted entry and archive counts on the session view.
- The journal line can be client-derived from the turn's calls and inbox entry (`manager.ts:176-207`); no new route is needed.
- Keep `memory` in the records skip list (`records.ts:23`): the notebook is a typed projection, not a record dump.
- Restore stays an ordinary `update_memory` carrying the archived value; the engine already archives the replaced value (`memory.ts:543-640`).

## Accessibility

- Already served: section rows and filters are buttons with `aria-pressed` (`memory-notebook.tsx:144`, `:254`, `:264`, `:278`), the overflow banner is `role="status"` with a word and a count (`:226-235`), stamps are text with `tabular-nums` (`:14-21`), reasons are words, and values are a plain list.
- Fix: the archive list is a `max-h-96` scroll region (`memory-notebook.tsx:302`) with no accessible name or keyboard focus - give it `role="region"`, a label and `tabIndex={0}`.
- Fix: the "Copied" state and a clipboard failure need a live announcement, not a silent label swap (`memory-notebook.tsx:284-294`).
- The compare view must not use colour alone for changed words; use weight plus an "old"/"current" heading per column.
- The restore confirm should move focus to its preview and return focus to the row on cancel; closing the tool dialog should return to the archive row.
- Reduced motion: the overflow banner and any page change should be static; the current card has no motion to disable.

## Player mental model and learnability

- **Prerequisites:** a note can be overwritten, an old version may still matter, and "patch" means a small edit rather than a full rewrite - the card explains the last one inline (`memory-notebook.tsx:128-132`).
- **Likely misconception:** "the notebook shows the new value, so the old one is gone" - the archive browser below the sections is the correction, but showing the oldest page first weakens the "previous version" story.
- **First success:** open Notebook, page back to an old plan note and read why it changed - reachable on the first page only if the change is among the oldest 20.
- **Teaching order:** what the notebook is -> what an overwrite does -> where old entries go -> what overflow means -> how to restore.
- **Safe practice:** a practice session (`PlayScreen.tsx:137`, `:401`) with a tiny archive limit so overflow can be seen without losing real notes; no memory-specific practice mode exists yet.

## Usability risks

- **Overwritten notes are assumed lost** - prevention: every overwrite links to its archived predecessor; recovery: the browser pages back to it (partly served; compare missing).
- **Overflow is silent or misread** - prevention: the banner appears with a count as soon as entries drop; recovery: remaining entries are filterable by section and reason. The banner lacks a day.
- **A rewrite looks like a new fact** - prevention: identical rewrites create no archive churn (`memory.ts:605-610`) and the row should say "unchanged"; recovery: the compare view shows the equality.
- **Trust risk: a restore is assumed saved** - prevention: a save receipt lists what persisted; recovery: unsaved entries are listed after restore. Neither exists.

## Emotional experience and pacing

- **Before:** mild unease about a notebook that changes itself; the Notebook tab is one click from the Info inbox.
- **During:** the reassuring archaeology of paging back through reasons and dates - dulled by the oldest-first page and by restore opening an opaque form.
- **After:** confidence if the record is complete; a clear, non-panicky concern if something overflowed. The banner reads as factual, not alarming.
- **Peak and ending:** the peak is finding the old note that explains a bad decision; the ending is a session restored with nothing silently missing. The fear of quiet memory loss is reduced but not removed while there is no receipt.

## Juice and feedback moments

- **Entry archived** (level 1): the old note folds into the archive list with its stamp; reduced motion: it appears in place; sound: none.
- **Version restored** (level 2): after the confirm, the archive row gains a "restored to notebook" chip and the new entry stamps into the section row; reduced motion: static stamp; sound: a soft page turn, opt-in.
- **Overflow surfaced** (level 2): the banner enters with a count and a "what remains" link; reduced motion: banner appears; sound: none - this is bad news, so no celebration.

## Open questions

- Should students ever edit agent memory directly, or only browse and restore? The card currently offers both (`memory-notebook.tsx:454-469`).
- Is a 1,000-entry archive the right model for a season, or should the limit be per section?
- How should overflow be explained without making the player afraid to run long sessions - and is the day of the drop worth keeping in state?

## Acceptance criteria

- [x] A student can read and filter the notebook without JSON or a tool name; restore and paging still open a generic tool dialog.
- [x] Restore has a preview and a confirmation in the card (`memory-notebook.tsx:347-395`); the dialog that follows does not show the payload.
- [x] The result is visible in the inbox (`manager.ts:176-207`); there is no memory-specific journal line.
- [ ] Every overwritten entry can be paged back with its reason and stamp - only the first 20 are in the card, and dropped entries cannot be recovered (`memory.ts:43`, `:51-63`).
- [ ] Archive overflow is surfaced with a count, never silent - counted in the card, but with no day and no per-entry marker.
- [ ] The scratchpad clears only at the day boundary and a stamped copy is kept - true in the engine (`phase-advance.ts:48`, `memory.ts:648-680`); the card warns only after the fact.
- [ ] Sections, entries and the archive survive persist and restore, and the receipt says so - persistence is served (`snapshot-storage.ts:291-318`); the receipt is missing.

## Core dependencies (out of scope)

- The archive limit, pagination, patch parsing and scratchpad clearing are engine-owned (`memory.ts:43`, `:351-680`, `:744-765`); the UI displays what the engine keeps and never reconstructs a dropped entry.
- Persistence of the archive is engine-owned (`snapshot-storage.ts:291-318`); the UI shows the save receipt and the restore result.
- A per-drop day stamp would be an engine change (`memory.ts:51-63`); until then the UI shows only the cumulative count.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - Version compare is missing: the archive list shows one value per row (`memory-notebook.tsx:302-399`) and nothing puts two entries side by side with changed words highlighted.
  - The loaded archive page is the oldest 20 entries, not the newest: `paginateMemoryArchive` slices append-order history (`memory.ts:744-765`) and the projection always asks for cursor 0 (`memory-desk.ts:68`), while the copy says "The newest 20 ... are loaded" (`memory-notebook.tsx:245`) and "Older entries are not loaded" (`:403`).
  - Paging beyond page one is only a hand-off: "Page older entries" prefills `archive`, `cursor` and `section` into the generic `get_memory` dialog (`memory-notebook.tsx:401-421`), whose declared schema carries none of `archive`/`section`/`entry_id` (`input-schema-fallbacks.json:3`, `registry.ts:390-415`), so the dialog cannot show what it will page.
  - Restore opens `update_memory` with a `patch`/`section`/`value`/`scratchpad` prefill (`memory-notebook.tsx:44-58`, `GameScreen.tsx:388-407`) that the form never renders, because those keys are not in the tool's declared surface - the player confirms a payload they cannot see.
  - "Edit scratchpad" sends `scratchpad` (`memory-notebook.tsx:454-469`), a key absent from `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1188-1211`) and so from the closed per-domain validation schema (`registry.ts:242-261`); the call risks a `VALIDATION_ERROR` and no test covers it.
  - `MEMORY_SCHEMA_VIOLATION` and `MEMORY_SECTION_FULL` have no plain-language copy; `explainCode` falls back to de-underscored code words (`language.ts:367-382`).
  - No "memory changed" journal line: a restore is only visible as a generic inbox row (`manager.ts:176-207`) whose raw JSON is capped at 8,000 characters (`manager.ts:194`).
  - No save receipt: the card says so explicitly (`memory-notebook.tsx:427-430`), but a restored session still cannot show which entries persisted.
  - The section "last change" stamp is derived only from archive entries (`memory-desk.ts:71-77`), so a new-entry-only write or a scratchpad edit leaves the row at "never changed" or a stale day, and `changedToday` (`memory-notebook.tsx:136-139`) can be false after a real change.
  - The overflow banner has no day ("dropped on day 60" in the prompt): the engine keeps only a cumulative count (`memory.ts:629`, `:668`), and "The retained entries are listed below" (`memory-notebook.tsx:232-233`) over-promises when more than 20 are retained.
  - There is no "cleared" or "promoted" reason to filter: the engine records only `overwritten` and `deleted` (`memory.ts:117`), and the scratchpad snapshot is filed as `deleted` (`memory.ts:648-680`).
  - Copy-visible fails silently when the clipboard is unavailable, and the "Copied" state never resets (`memory-notebook.tsx:60-66`, `:84`, `:284-294`).
  - The notebook sits in the Info desk (`office-dialog.tsx:157`, `info-desk.tsx:1222`) rather than the Records desk the prompt names, and the glossary has no "patch" or "archive" entry (`glossary.ts`).
  - No warning that the scratchpad will clear at the end of today; the card states the rule only after the clear (`memory-notebook.tsx:442-446`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the memory notebook renders the archive browser and overflow banner (`memory-notebook.tsx:108-233`) inside the Info desk (`info-desk.tsx:1231`); the restore/patch prefill paths are unchanged.
