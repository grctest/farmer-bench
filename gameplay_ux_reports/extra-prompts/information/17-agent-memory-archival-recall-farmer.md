# Agent-memory archival recall - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the farm notebook, a bounded archive page with reason and stamp, an overflow banner with a count, reason filters, a restore preview and a scratchpad card already exist; but there is no compare view, no page-size control, no save receipt, no "memory changed" journal line, and a dropped entry is counted in a banner rather than marked in place.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/17-agent-memory-archival-recall-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 160 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every overwritten entry can be paged back with its reason and stamp | verified | passed end to end |
| Archive overflow is surfaced with a count, never silent | gap holds | gap: the overflow banner only exists after 1000 archived entries; a fresh run has no seeded overflow and no way to inspect the counted banner - M3 adds that the count is not even in the daily prompt memory digest [assertion: Error: expect(locator).toBeVisible() failed] |
| The scratchpad clears only at the day boundary and a stamped copy is kept | verified | passed end to end |
| Sections, entries and the archive survive a persist and restore | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| No raw section key, memory id, tool name or JSON appears on the notebook card, archive… | gap holds | gap: section entry ids and archive entry ids print raw in monospace, and there is no compare view [assertion: Error: expect(locator).toBeVisible() failed] |
| Every archive entry shows its value, its reason in plain words and its day stamp; a… | gap holds | gap: a dropped entry is never listed at all - the archive can only mention it in the overflow banner, so its "dropped" state cannot be read [assertion: Error: expect(locator).toBeVisible() failed] |
| The overflow banner appears with a count as soon as entries drop, and the restore… | gap holds | gap: no overflow is reachable in a fresh run, so the counted banner cannot be inspected; the restore preview only exists once an archived entry does - M2 shows the index cursor can skip entries when overflow drops from the front [assertion: Error: expect(locator).toBeVisible() failed] |
| The archive browser works at 360 px with no horizontal overflow and returns focus to… | gap holds | gap: there is no compare view or entry overlay to close, so focus return to the archive row cannot happen; page controls are also below 44 px [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the retention rule: paging back returns the previous value, and an… | gap holds | gap: paging is only offered when the archive exceeds one page and overflow is only counted after 1000 entries; a fresh run shows neither, so the retention rule is not demonstrable from the UI [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Sections, entries and the archive survive a persist and restore` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- `Sections, entries and the archive survive a persist and restore` is an UNEXPECTED PASS for the wrong reason: the final `office.getByText(/which entries persisted/i)` matches the same paragraph the test already asserted - `Save receipt: not published - the run store saves the notebook with the run snapshot, but it does not report which entries persisted or which are unsaved.` (`memory-notebook.tsx:429-432`) - so the pass does not demonstrate that persisted entries are reported and the gap marker still holds.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Every overwritten memory entry paged back with its reason and its stamp.
- Structured and legacy patch forms kept separate, and identical rewrites that do not churn the archive.
- Overflow surfaced with a count when the archive is full, and the oldest entries dropped visibly.
- A scratchpad that clears at the day boundary only, with a stamped snapshot kept before it goes.
- Sections, entries and the archive that survive a save and restore.
- No silent success on a lost entry; the UI says when it cannot know.
- A notebook card with per-section entry counts and latest stamps.
- An archive browser with a section tree, a paged entry list and value/reason/stamp per entry.
- A version-compare view, old versus current, with changed words highlighted.
- Restore with a preview of the value to be written and the new entry it creates, plus a receipt.
- A section picker by plain name, never a raw section key, and a bounded page-size control that states which entries of how many are shown.
- Export of the visible entries, and filters by overwrite, delete or promotion.
- An empty state and an unavailable state that still shows the notebook when the archive cannot be read.
- Overflow as a word plus an icon, keyboard paths and 360 px layouts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Page back overwritten entries with reason and stamp | yes | partial | no | Browser list with reason badge and stamp (`memory-notebook.tsx:302-399`); tool paging (`registry/memory.ts:389-409`; `memory.ts:743-765`); the desk page is fixed at 20 (`sessions/memory-desk.ts:15,68`) |
| Clean patch forms; no archive churn on an identical rewrite | yes | partial | no | Patch parse rejects mixed forms (`memory.ts:349-414`); identical values are not archived (`:560-568,607-618`); `update_memory` is a raw schema form (`registry/memory.ts:416-420`) |
| Overflow surfaced with a count | yes | partial | no | Banner from `archiveOverflowCount` (`memory-notebook.tsx:224-235`; `memory-desk.ts:120`); no per-entry dropped marker |
| Scratchpad clears at the day boundary with a stamped copy | yes | partial | no | Scratchpad card (`memory-notebook.tsx:433-477`); snapshot stamp (`memory-desk.ts:100-104,454-459`); `clearScratchpad` (`memory.ts:646-675`) |
| Survives save and restore, honestly reported | partial | partial | no | Save receipt is explicitly "not published" (`memory-notebook.tsx:427-431`); the archive is part of state under the invariant hub (`invariants.ts:34-42,129`) |
| No silent success on a lost entry | partial | partial | no | The not-published receipt is honest; `update_memory` returns the whole next state (`registry/memory.ts:500-508`), with no persisted-vs-unsaved list |
| Compare two versions side by side | no | no | no | No compare view; entries are a flat list (`memory-notebook.tsx:302-399`) |
| Filter by reason | yes | partial | no | All/overwritten/deleted buttons (`memory-notebook.tsx:271-295`) |
| Export the archive | yes | partial | no | "Copy visible" copies the filtered entries as text (`memory-notebook.tsx:284-294`) |
| Section picker with counts and latest stamps, no raw key | partial | partial | no | Section buttons are title-cased with counts (`memory-notebook.tsx:133-176`); entry ids print raw in mono (`:177-199,316-318`) |
| Page size with "which of how many" | partial | partial | no | "The oldest 20 of N retained entries are loaded" (`memory-notebook.tsx:242-246`); no control |
| Unavailable state keeps the notebook visible | yes | partial | no | "The notebook is not readable in this session" (`memory-notebook.tsx:86-100`) |
| Cockpit memory calls, page size and overflow | no | no | no | No memory surface in `RunDetail` or `AIScreen`; the "archive" there is the evidence archive check (`RunDetail.tsx:740-758`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- No version compare. The prompt's two-column old/current view with highlighted changed words has no counterpart; entries render one at a time in a flat list (`memory-notebook.tsx:302-399`).
- The page size is fixed. `memoryDeskView` always requests 20 entries (`sessions/memory-desk.ts:15,68`) even though `get_memory` accepts a bounded `limit` (`registry/memory.ts:248-272`), so the player can read the count but cannot choose it.
- The save receipt is not published (`memory-notebook.tsx:427-431`). The prompt requires that sections, entries and archive survive a restore and that unsaved entries be listed; the desk can only say it cannot know, and there is no client-side "unsaved changes" indicator either.
- A dropped entry is not marked where it was. The banner counts dropped entries (`memory-notebook.tsx:224-235`), but the archive simply lacks them; the prompt asks for "dropped by overflow on day 60", never blank. `archiveOverflowCount` is a running total with no day attribution (`memory.ts:101-102,629`).
- There is no "memory changed" journal line. The notebook infers "changed today" from the latest section stamp (`memory-notebook.tsx:136-139,165-175`), and the journal has no memory entry kind.
- Raw ids lead the UI. Section entry ids are button labels in mono (`memory-notebook.tsx:177-199`) and each archive row prints `entry.entryId` in mono (`:316-318`); the prompt asks for plain names with ids demoted to a title.
- The patch form cannot express everything the engine accepts. `update_memory` is a specialist with a generic schema form, and `inputsForArg` stops deconstructing nested objects at depth 2 (`action-catalog.ts:2410-2412`), so a structured entry whose value is itself an object cannot be typed through the form even though `parseMemoryEntryPatch` accepts it (`memory.ts:344-346`).
- `update_memory` returns the entire next memory state as result data (`registry/memory.ts:500-508`), so the inbox can receive a large raw payload instead of a bounded receipt.
- The prompt places the notebook in the Records desk; it is the Info desk's Notebook tab (`info-desk.tsx:1225-1238`), while the Records dialog is a separate entity list (`records-dialog.tsx:1-115`).
- The AI cockpit has no memory page, page size or overflow count; `RunDetail`'s archive row is the evidence archive manifest check (`RunDetail.tsx:740-758`), a different thing sharing the word.
- The glossary has no "patch", "archive" or "scratchpad" entry, though the notebook's own copy explains a patch (`memory-notebook.tsx:128-131`).

## Proposed UX

- **Notebook tab** (keep): the section list with counts, latest stamp and changed-today chip stays. Add a page-size select (10/20/50) beside the archive heading and a "Showing 1-20 of 137" line that uses the same numbers as the accessible name.
- **Archive browser** (keep and extend): one inline placeholder row at the front of the list when entries were dropped - "5 entries dropped by overflow - not recoverable" - so the gap is marked where it would have been, not only in the banner.
- **Compare drawer**: select two entries, or one entry plus "current", to open a two-column drawer with old and current values, changed words highlighted, and a "Restore the old value" action that reuses the existing confirm flow (`memory-notebook.tsx:347-395`).
- **Restore receipt**: after the write, keep a row "Restored the day-12 Plan note; the day-19 note stays in the archive", with the new stamp and the day, until dismissed.
- **Save receipt**: when the run store can report it, list "saved: 3 sections, 41 entries, 137 archive"; until then keep the honest not-published line and add a client-side "unsaved changes" badge from the dirty form state.
- **Memory journal line**: one entry per memory write - "Notebook: Plan updated (2 entries) - day 12" - linked to the notebook.
- **Entry picker**: show `titleCase(entryId)` with the raw id in the title attribute.
- **Cockpit row**: in `RunDetail`'s Records tab, a compact memory row with calls, page size and overflow count.
- **Primary flow**: open the notebook -> see a changed section -> page the archive -> compare -> restore -> confirm -> see the new stamp.
- **Empty state** (keep): "Nothing archived yet. Entries appear here when the notebook overwrites an old note." **Unavailable** (keep): "The archive is not readable in this session. Your notebook entries are still shown."

## Data and server needs

- `MemoryDeskView` (`protocol.ts:1876-1888`) already carries the archive page, total and overflow; add `archivePageSize` and `archiveOffset` so the shown range is stated by the server, and a dropped-entry detail (`droppedCount`, `droppedAt`) if the engine can attribute drops to a day - today `archiveOverflowCount` is a running total (`memory.ts:101-102,629`).
- A compare view needs the current value plus the archived value; both are in the page except for truncated entries (`sessions/memory-desk.ts:16,41-55`), so a full-entry fetch through `get_memory` (`registry/memory.ts:389-409`) is needed for long values.
- A save receipt needs the run store to report persisted sections/entries, or the client to diff its dirty state; the projection has no such field today (`sessions/memory-desk.ts:105-128`).
- Memory write journal entries need the dispatcher to log `update_memory` with section and entry counts.
- The cockpit needs a route or transcript projection for memory calls; none exists today.

## Accessibility

- The archive is a list with headings per section, readable in order by a screen reader.
- Overflow is a word plus an icon, never colour alone, and the count is text (`memory-notebook.tsx:226-234`).
- Day stamps use the calendar format and the reason is a plain word, not a code (`memory-notebook.tsx:14-21,319-327`).
- Reduced motion: pages change without sliding and the compare view highlights without flashing.
- The browser is keyboard navigable, and closing an entry returns focus to its row.
- "Patch" is explained once (`memory-notebook.tsx:128-131`) and should also enter the glossary.
- At 360 px the compare view stacks old and current vertically, page controls are 44 px targets, and the page control's accessible name says "page 2 of 7".
- Entry-id buttons get an accessible name with section and entry, not just the raw id.

## Player mental model and learnability

- **Prerequisites:** a note can be overwritten and an old version may still matter.
- **Likely misconception:** "If the notebook shows the new value, the old one is gone." The archive browser shows the previous entries.
- **First success:** paging back to an old plan note and reading why it changed.
- **Teaching order:** what the notebook is -> what an overwrite does -> where old entries go -> what overflow means -> how to restore.
- **Safe practice:** Practice mode with a small archive and a deliberately tiny limit, so overflow can be seen without losing real notes.

## Usability risks

- **Overwritten notes are assumed lost** - prevention: every overwrite links to its archived predecessor; recovery: the archive browser pages back to it.
- **Overflow is silent** - prevention: the banner appears as soon as entries drop and counts them; recovery: the remaining entries are filterable by day.
- **A rewrite looks like a new fact** - prevention: identical rewrites create no archive churn and the entry says "unchanged"; recovery: the compare view shows the equality.
- **Trust risk: a successful save is assumed for every entry** - prevention: the save receipt lists what persisted; recovery: an unsaved entry is shown in an error list after restore.
- **A missing entry is read as never having existed** - prevention: a dropped entry says "dropped by overflow", never blank; recovery: the overflow banner counts it.
- **A disabled restore has an invisible reason** - prevention: when an entry was dropped or truncated, the restore control says so and offers export instead; recovery: export the visible entries.
- **Dialog trap in the compare view** - prevention: Escape closes it, focus returns to the archived row, and a visible close button exists.

## Emotional experience and pacing

- **Before:** mild unease about a notebook that changes itself.
- **During:** the reassuring archaeology of paging back through reasons and dates.
- **After:** confidence if the record is complete; a clear, non-panicky concern if something overflowed.
- **Peak and ending:** the peak is finding the old note that explains a bad decision; the ending is a session restored with nothing silently missing. Remove the fear of quiet memory loss.

## Juice and feedback moments

- **Entry archived** (level 1): the old note folds into the archive with its stamp; reduced motion: it appears in the list; sound: none.
- **Version restored** (level 2): the compare view closes and the new entry stamps into the notebook; reduced motion: static stamp; sound: a soft page turn, opt-in.
- **Overflow surfaced** (level 2): the banner slides in with the count; reduced motion: banner appears; sound: none.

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
- [ ] Sections, entries and the archive survive a persist and restore.
- [ ] No raw section key, memory id, tool name or JSON appears on the notebook card, archive browser or compare view.
- [ ] Every archive entry shows its value, its reason in plain words and its day stamp; a dropped entry says "dropped", never blank.
- [ ] The overflow banner appears with a count as soon as entries drop, and the restore preview shows the value to be written before commitment.
- [ ] The archive browser works at 360 px with no horizontal overflow and returns focus to the row when closed.
- [ ] A test names the retention rule: paging back returns the previous value, and an overflow is counted, never silent.

## Core dependencies (out of scope)

- The archive limit, pagination, patch parsing and scratchpad clearing are engine-owned (`memory.ts`); the UI displays what the engine keeps and never reconstructs a dropped entry.
- Persistence of the archive is engine-owned; the UI shows the save receipt and the restore result.
- Any value the engine does not retain keeps an honest "no longer available" state instead of a UI guess.
