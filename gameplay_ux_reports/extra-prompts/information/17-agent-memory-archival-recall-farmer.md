# Agent memory archival recall - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine keeps a bounded, paged memory archive with reasons, stamps and an overflow count (`memory.ts:40-60`, `:543-640`) and persists the scratchpad snapshot (`snapshot-storage.ts:287-317`), but the dashboard has no notebook card, archive browser, overflow banner, scratchpad card or restore flow, and memory is explicitly excluded from the record projection (`records.ts:17-30`).

## What the prompt asks for

- Every overwritten memory entry can be paged back with its reason and its stamp.
- Structured and legacy patch forms stay separate, and rewriting the same value does not churn the archive.
- Archive overflow drops the oldest entries and surfaces an overflow count.
- The scratchpad clears at the right day boundary, and a stamped scratchpad is snapshotted before it goes.
- Sections, entries and the archive survive a save and restore.
- A silent success on a lost entry is treated as a failure and the UI says so.
- A Farm notebook card in the Records desk, a "memory changed" journal line and an archive browser overflow banner.
- A brief Manual `update_memory` form with a section picker and a patch preview.
- A brief AI-cockpit view of memory calls, the archive page size and the overflow count for the run.
- Empty and unavailable states, warnings for a dropped entry or a scratchpad about to clear, and never hiding an overflow, a clear or the difference between a patch and a full rewrite.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Farm notebook card with sections, counts and latest stamp | no | no | no | `records.ts:17-30` skips `memory`; no notebook component exists in `components/game/` |
| Page an overwritten entry with reason and stamp | no | partial | partial | `read_memory` supports section/entry pages and archived values (`tools/registry/memory.ts:320`, `:363`); there is no dashboard browser |
| Compare two versions side by side | no | no | no | Archive values are retained strings (`memory.ts:105-119`); no compare component exists |
| Restore an old value as a new entry | no | partial | partial | `update_memory` can write a value (`tools/registry/memory.ts:416-420`), but no restore affordance, preview or "kept in the archive" confirmation exists |
| Filter by reason (overwritten, cleared, promoted) | no | no | no | Reasons are stored on each entry (`memory.ts:562-615`); no filter UI reads them |
| Export the visible entries | no | no | no | No archive export control exists |
| Overflow banner with a dropped count | no | no | no | `archiveOverflowCount` is maintained (`memory.ts:99-103`, `:629-637`) and never shown anywhere |
| Scratchpad card with stamp and clear note | no | no | no | The scratchpad lifecycle exists (`memory.ts:648-680`); no card explains it
| Persist across save and restore | partial | partial | partial | `memory_snapshot` is written with the state (`snapshot-storage.ts:287-317`); no save receipt or restore result is visible
| Honest failure states (rejected patch, lost entry, failed save) | no | partial | partial | Tools return `MEMORY_SCHEMA_VIOLATION`, `MEMORY_SECTION_FULL` and `UNKNOWN_ID` (`tools/registry/memory.ts:416+`); they surface as a generic tool result, not a notebook state
| Manual form with section picker and patch preview | no | partial | no | The generic tool form can open `update_memory`; there is no section picker or preview
| Cockpit memory calls with page size and overflow count | no | no | partial | The decision trace lists calls (`decision-trace-panel.tsx:158-160`); it shows no archive page size or overflow count

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- Memory is deliberately excluded from the record projection (`records.ts:17-30`), so it never reaches the Records desk or the generic record browser.
- `TurnContext` has no memory field and `DeskViews` has no memory entry (`protocol.ts:931-962`), so no typed memory surface can be built without a protocol addition.
- There is no notebook card: no section list, no entry count, no latest stamp.
- There is no archive browser: no paging, no reason filter, no version compare, no restore, no export.
- Overflow is silent in the UI even though the engine counts dropped entries (`memory.ts:40-60`, `:629-637`). The prompt treats a silent overflow as a failure.
- The scratchpad clears at the day boundary with a stamped snapshot (`memory.ts:648-680`), but nothing warns "clears at the end of today" or links the snapshot.
- There is no save receipt. A restored session cannot show which entries persisted and which did not, even though the archive is stored in `memory_snapshot` (`snapshot-storage.ts:287-317`).
- The generic `update_memory` form shows neither the section picker nor a preview of the value that will be written and the new entry it will create.
- The only visible "archive" in the dashboard is the run-file archive badge (`RunsScreen.tsx:163`, `RunDetail.tsx:171`), a different concept with the same word - a naming collision worth resolving in copy.
- The glossary has no entry for "patch" or "archive", so the distinction between a small edit and a full rewrite is never taught.
- Dropped entries cannot be reconstructed (`memory.ts:40-60`), and the UI does not even say a gap exists.

## Proposed UX

- **Farm notebook card** in the Records desk: one row per section ("Plan · 12 entries · day 19", "Field 2 · 8 · day 18") with the latest stamp and a "changed since yesterday" dot. Opening a section lists its current entries.
- **Archive browser** opened from a section: the section tree on the left, a paged entry list on the right. Each entry shows the value, the reason it was replaced ("overwritten", "cleared", "deleted"), and the day stamp. A reason filter and an export control sit in the toolbar.
- **Version compare**: select two entries and open two columns, old and current, with changed words highlighted and unchanged text muted.
- **Restore flow**: "Restore this value" previews "This writes the day-12 value as a new entry. The day-19 entry stays in the archive." The confirm button writes it and stamps a new entry; history is never mutated.
- **Overflow banner** at the top of the browser: "The archive is full: the 5 oldest entries were dropped on day 60" with a link to what remains. The count is text plus an icon, not a colour.
- **Scratchpad card**: the current text, its day stamp, and "Cleared at the end of the day; a stamped copy is kept." with a link to the snapshot when one exists.
- **Save receipt** after a restore: "14 entries persisted · 0 unsaved", or a list of the entries that did not.
- **Empty state**: "Nothing archived yet. Entries appear here when the notebook overwrites an old note." **Unavailable**: "The archive is not readable in this session. Your notebook entries are still shown."
- **Journal line** when memory changes: "The notebook changed: Plan was overwritten (day 19)."

## Data and server needs

- Add a `MemoryDeskView` to `protocol.ts` and `DeskViews` (`protocol.ts:931-962`): sections with entry counts and stamps, one bounded archive page, `archiveOverflowCount`, the scratchpad with its stamp, and a saved-at receipt.
- Project the same bounded page that `read_memory` already serves (`tools/registry/memory.ts:320`, `:363`); do not re-implement pagination or reason parsing in the client.
- Keep `memory` in `records.ts:17-30`'s skip list so it is not duplicated as generic records; the notebook is a typed projection, not a record dump.
- Restore is an ordinary `update_memory` call carrying the archived value; the engine stamps it as a new entry (`memory.ts:543-640`), so the UI needs no special write path.
- The save receipt comes from the run store's memory snapshot write (`snapshot-storage.ts:287-317`); the archive itself is engine-owned.
- Never reconstruct a dropped entry: if the engine no longer holds it, the page shows a gap and the overflow count (`memory.ts:40-60`).

## Accessibility

- The archive is a list with headings per section, readable in order by a screen reader.
- "Overflow" is a word plus an icon, never colour alone; the count is text.
- Day stamps use the same format as the calendar, and the reason is a plain word, not a code.
- Reduced motion: pages change without sliding and the compare view highlights without flashing.
- The browser is keyboard navigable, and closing an entry returns focus to its row.
- "Patch" is explained once as "a small edit to a note rather than a full rewrite".

## Player mental model and learnability

- **Prerequisites:** the student knows a note can be overwritten and that an old version may still matter.
- **Likely misconception:** "If the notebook shows the new value, the old one is gone." The archive browser must show the previous entries beside it.
- **First success:** paging back to an old plan note and reading why it changed.
- **Teaching order:** what the notebook is → what an overwrite does → where old entries go → what overflow means → how to restore.
- **Safe practice:** Practice mode (`PlayScreen.tsx:136`, `:400-403`) with a small archive and a deliberately tiny limit, so overflow can be seen without losing real notes.

## Usability risks

- **Overwritten notes are assumed lost** - prevention: every overwrite links to its archived predecessor; recovery: the browser pages back to it.
- **Overflow is silent** - prevention: the banner appears as soon as entries drop and counts them; recovery: the remaining entries are filterable by day.
- **A rewrite looks like a new fact** - prevention: identical rewrites create no archive churn and the entry says "unchanged"; recovery: the compare view shows the equality.
- **Trust risk: a successful save is assumed for every entry** - prevention: the save receipt lists what persisted; recovery: an unsaved entry is listed after restore.

## Emotional experience and pacing

- **Before:** mild unease about a notebook that changes itself.
- **During:** the reassuring archaeology of paging back through reasons and dates.
- **After:** confidence if the record is complete; a clear, non-panicky concern if something overflowed.
- **Peak and ending:** the peak is finding the old note that explains a bad decision; the ending is a session restored with nothing silently missing. Remove the fear of quiet memory loss.

## Juice and feedback moments

- **Entry archived** (level 1): the old note folds into the archive list with its stamp; reduced motion: it appears in place; sound: none.
- **Version restored** (level 2): the compare view closes and the new entry stamps into the notebook; reduced motion: static stamp; sound: a soft page turn, opt-in.
- **Overflow surfaced** (level 2): the banner appears with the count and a link to what remains; reduced motion: banner appears; sound: none.

## Open questions

- Should students ever edit agent memory directly, or only browse and restore?
- Is an archive limit of N entries the right model, or a per-section limit?
- How should overflow be explained without making the player afraid to run long sessions?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every overwritten entry can be paged back with its reason and stamp.
- [ ] Archive overflow is surfaced with a count, never silent.
- [ ] The scratchpad clears only at the day boundary and a stamped copy is kept.
- [ ] Sections, entries and the archive survive a persist and restore, and the receipt says so.

## Core dependencies (out of scope)

- The archive limit, pagination, patch parsing and scratchpad clearing are engine-owned (`memory.ts`); the UI displays what the engine keeps and never reconstructs a dropped entry.
- Persistence of the archive is engine-owned (`snapshot-storage.ts:287-317`); the UI shows the save receipt and the restore result.
- Any value the engine does not retain keeps an honest "no longer available" state instead of a UI guess.
