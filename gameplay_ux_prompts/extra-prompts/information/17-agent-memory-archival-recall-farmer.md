# Agent-memory archival recall - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md`. Focus: the Guided Farm and cockpit experience of an assistant that overwrites its own notes, keeps old versions in a bounded archive you can page back through, and tells you honestly when memory has been dropped or a scratchpad has been cleared.

## Player fantasy

You are the farmer with a notebook that keeps rewriting itself. Every time the plan changes, the old paragraph is crossed out - but you want the crossed-out version still findable, with the date and the reason, in case you need to remember why you changed your mind. And when the notebook runs out of pages, you want to be told which pages were lost, not discover it by finding a blank space.

## Goals

- **Recover old notes:** every overwritten memory entry can be paged back with its reason and its stamp.
- **Keep patch forms clean:** structured and legacy patch forms stay separate, and rewriting the same value does not churn the archive.
- **Surface loss:** when the archive overflows, the oldest entries drop and an overflow count says how many.
- **Understand the scratchpad:** it clears at the right day boundary, and a stamped scratchpad is snapshotted before it goes.
- **Persist across sessions:** sections, entries and the archive survive a save and restore.
- **Be honest:** a silent success on a lost entry is a failure, and the UI says so.

## Where it appears

- **Guided Farm:** the Farm notebook card in the Records desk, the "memory changed" journal line and the archive browser's overflow banner.
- **Manual:** the `update_memory` form with a section picker and a patch preview - brief.
- **AI cockpit:** the memory calls, the archive page size and the overflow count for the run - brief.

## Core loop

1. **Notice** the notebook card: a section changed since yesterday.
2. **Open** the entry and read the current value and its stamp.
3. **Page** the archive back to the previous value, with its reason.
4. **Compare** two versions side by side.
5. **Restore** an old value, or close the archive and keep the current one.
6. **Check** the overflow banner after a long run: how many old entries were dropped.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the notebook | Records desk | Section | Lists entries with their stamps |
| Page the archive | Archive browser | Section, page | Older entries with reason and stamp |
| Compare versions | Archive entry | Two entries | Side-by-side old and current values |
| Restore an entry | Archive entry | Entry | Writes the old value back as a new entry |
| Filter by reason | Archive browser | Reason | Narrows to overwrites, clears or promotions |
| Export the archive | Archive browser | Section | Copies the visible entries as text |
| Choose a section | Notebook card | Section | Picker of sections with entry counts and latest stamps, never a raw section key |
| Set the page size | Archive browser | Page size | Bounded whole-number page size with a default; the browser states which entries of how many are shown |

## Screens and panels

- **Farm notebook:** sections such as "Plan", "Field 2", "People", each with a count of entries and the latest stamp.
- **Archive browser:** a section tree on the left and a paged entry list on the right; each entry shows the value, the reason it was replaced and the day stamp.
- **Version compare:** two columns, old and current, with changed words highlighted.
- **Overflow banner:** "The archive is full: the 5 oldest entries were dropped on day 60" with a link to what remains.
- **Scratchpad card:** the current scratch text, its day stamp and a note "cleared at the end of the day; a stamped copy is kept".
- **Empty state:** "Nothing archived yet. Entries appear here when the notebook overwrites an old note."
- **Unavailable state:** "The archive is not readable in this session. Your notebook entries are still shown."

## Feedback and consequences

- **Before commitment:** restoring an entry shows the value that will be written and the new entry it will create.
- **After commitment:** a journal line "Restored the day-12 plan note; the day-19 note is kept in the archive".
- **Warnings:** "This entry was dropped from the archive by overflow" and "The scratchpad will clear at the end of today".
- **Never hide:** an overflow, a cleared scratchpad, a dropped entry, or the difference between a patch and a full rewrite.
- **Deal visible before commitment:** restoring an entry shows the exact value that will be written and the new entry it will create, with the current value beside it, before the player confirms.
- **In-dialog receipt:** after a restore, the archive keeps a receipt naming the restored entry, the day it came from, the new entry stamp and the day; it stays until dismissed.

## Progression and unlocks

- **New player:** the notebook shows one section and the last three entries.
- **Early:** paging appears once the section has more entries than fit on a page.
- **Mid:** the overflow banner becomes relevant on long runs, and the compare view opens.
- **Later:** exporting and filtering make the archive a personal record of the season.

## Failure and recovery

- "That archive entry is no longer available." -> the page shows the gap and the overflow count.
- "The patch was rejected: the section does not exist." -> the form offers to create it or pick another.
- "The scratchpad was cleared at the day boundary." -> the saved snapshot is linked.
- "The archive could not be saved." -> the notebook stays open and the unsaved entries are listed.
- No failed write is reported as success; the entry either lands or the error is shown.

## Workers and automation

- The assistant writes the notebook; crew can read a section if the player shares it, but they never edit the archive.
- An automation may update a memory section, and every such write is stamped with the job id so it can be traced.
- A scratchpad promotion is shown as a job in the plan queue, with the day it will clear.

## Accessibility and comfort

- The archive is a list with headings per section, readable in order by a screen reader.
- "Overflow" uses a word plus an icon, never a colour alone; the count is text.
- Day stamps use the same format as the calendar, and the reason is a plain word, not a code.
- Reduced motion: pages change without sliding; the compare view highlights without flashing.
- The browser is keyboard navigable, and closing an entry returns focus to its row.
- "Patch" is explained once as "a small edit to a note rather than a full rewrite".
- Keyboard path: the section tree, the entry list and the compare view are one Tab order with arrow keys inside each; Enter opens an entry and Escape closes the compare back to its row.
- 360 px: the compare view stacks old and current vertically without horizontal overflow, the page controls are 44 px targets, and axe reports no serious/critical violations; the page control's accessible name says "page 2 of 7", matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a note can be overwritten and that an old version may still matter.
- **Likely misconception:** "If the notebook shows the new value, the old one is gone." The archive browser shows the previous entries.
- **First success:** paging back to an old plan note and reading why it changed.
- **Teaching order:** what the notebook is -> what an overwrite does -> where old entries go -> what overflow means -> how to restore.
- **Safe practice:** Practice mode with a small archive and a deliberately tiny limit, so overflow can be seen without losing real notes.

## Usability risks

- **Overwritten notes are assumed lost** - prevention: every overwrite links to its archived predecessor; recovery: the archive browser pages back to it.
- **Overflow is silent** - prevention: the banner appears as soon as entries drop and counts them; recovery: the remaining entries are filterable by day.
- **A rewrite looks like a new fact** - prevention: identical rewrites create no archive churn and the entry says "unchanged"; recovery: the compare view shows the equality.
- **Trust risk: a successful save is assumed for every entry** - prevention: the save receipt lists what persisted; recovery: an unsaved entry is shown in an error list after restore.
- **A missing entry read as never existed** - prevention: a dropped entry says "dropped by overflow on day 60", never blank; recovery: the overflow banner counts it.
- **A disabled restore with an invisible reason** - prevention: when an entry was dropped, the restore control says so and offers the export instead; recovery: export the visible entries.
- **Dialog trap in the compare view** - prevention: Escape closes it and focus returns to the archived row, plus a visible close button.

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

- The archive limit, pagination, patch parsing and scratchpad clearing are engine-owned; the UI displays what the engine keeps and never reconstructs a dropped entry.
- Persistence of the archive is engine-owned; the UI shows the save receipt and the restore result.
- Any value the engine does not retain keeps an honest "no longer available" state instead of a UI guess.
