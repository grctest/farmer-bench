# Snapshot watermark farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md`. Focus: the Guided Farm / evidence-view experience of the append cursor advancing exactly once per commit and replay reading every row once.

## Player fantasy

You are the operator who wants the save stream to be a perfect tape: every row read once, in order, with no gap and no echo. When a commit fails and rolls back, the cursor must hold still. When replay rescans, it must not replay a row twice. Here "watermark" means the save position - not irrigation.

## Goals

- **See the cursor:** the committed range, the row count and the last commit, before and after a commit.
- **Advance once:** a successful commit moves the cursor by exactly the rows it appended.
- **Hold on failure:** a rolled-back commit leaves the cursor unchanged.
- **Rescan without loss:** already-committed rows are skipped, not dropped.
- **Replay exactly once:** each committed row appears once - no skips, no duplicates.
- **Prove a season:** a seeded year of commits and replays shows a clean stream or names the bad row.

## Where it appears

- **Guided Farm / evidence view:** the Runs page's Save Stream card, the cursor chip, the replay compare, and the Integrity desk's cursor evidence.
- **Manual:** the read-only cursor table - brief.
- **AI cockpit:** the job view's commit rows with cursor before and after - brief.

## Core loop

1. **Notice** the cursor chip: "Committed through row 520 - 520 rows - last commit #88".
2. **Choose** "Commit phase" or "Replay".
3. **Confirm** after a preview: "This commit appends 12 rows and moves the cursor to 532."
4. **See** the commit stamp and the new cursor; on failure, "rolled back - cursor unchanged".
5. **Plan** next: run a replay compare or a rollback probe, then export the evidence.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Save Stream | Runs > Save Stream | - | Cursor, row count and last commit |
| Commit a phase | Save Stream > Commit | Session phase | Rows appended; cursor advanced once |
| Inspect the cursor | Cursor chip | - | Range, count and source of the value |
| Force a rollback | Save Stream > Rollback probe (labelled test) | Phase | Failed commit; cursor unchanged |
| Rescan | Save Stream > Rescan | - | Committed rows skipped, tail re-read |
| Run replay compare | Save Stream > Replay | Range | Occurrence count per row |
| Export cursor evidence | Integrity desk > Cursor evidence | Season | Commit-by-commit cursor table |
| Choose a replay range | Save Stream > Replay | Range | Bounded range within the committed cursor, with the row count previewed |
| Set a rollback probe | Rollback probe | Phase | Picker of a recent phase; the dialog states "the cursor will stay at row 520" before running |

## Screens and panels

- **Cursor chip:** range start to end, row count, last commit id, and "authoritative" when it is read from the store.
- **Commit card:** rows appended, cursor before and after, and the commit id.
- **Rollback card:** the attempted commit, the failure, and the cursor held at its old value.
- **Replay table:** row id, occurrences (expected 1), and a status of read, skipped or duplicated.
- **Gap or duplicate card:** the missing or repeated row ids with the commit that should have written them.
- **Empty state:** "No commits yet. Your first session phase will start the stream."

## Feedback and consequences

- **Before commitment:** "This commit will append 12 rows and advance the cursor to 532."
- **After commitment:** "Committed 12 rows. Cursor 532."
- **On failure:** "Commit failed and rolled back. Cursor stayed at 520. No rows were written."
- **Never hide:** a gap, a duplicate, or a cursor advance on a failed commit.
- **Deal visible before commitment:** the commit preview shows the rows to append and the cursor before → after; the rollback probe states the expected failure and that the cursor will hold before running.
- **In-dialog receipt:** after a commit, "12 rows, cursor 520 → 532, commit #89"; after a rollback, "failed, cursor stayed at 520, 0 rows written"; replay keeps an "each row once" stamp or the duplicate list - until dismissed.

## Progression and unlocks

- **New player:** the cursor chip after the first commit.
- **Mid game:** the rollback card after the first failed commit.
- **Later:** the replay compare and the rollback probe, after one full Night.

## Failure and recovery

- "Commit failed: cursor unchanged at 520. No rows were written." -> retry the phase.
- "Replay found row #517 twice." -> open the duplicate card; do not continue the replay.
- "Row #519 is missing from the committed range." -> open the gap card.
- "The cursor is unavailable for this store." -> shown as "unavailable", never zero.

## Workers and automation

None directly. A session commit is the only writer, and every cursor move is attributed to its commit id.

## Accessibility and comfort

- Cursor numbers are tabular; the range is always written as start and end, not just a count.
- The replay table is keyboard navigable; a duplicate row is reachable from its count.
- Status is icon + word - read, skipped, duplicated - never colour alone.
- Reduced motion: the cursor number swaps without rolling; sound is opt-in.
- Plain words - "save position" - beside the term "watermark".
- Keyboard path: the cursor chip is focusable and reads its range, replay rows are reachable in order, and Escape leaves the compare back to the chip.
- 360 px: the cursor chip wraps start and end onto two labelled lines with no horizontal overflow; Commit and Replay are 44 px targets, axe reports no serious/critical violations, and the chip's accessible name reads "committed through row 520", matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a save is a stream of rows appended over time.
- **Likely misconception:** "watermark" is irrigation water. The card is labelled "Save Stream" and explains the cursor in one line.
- **First success:** one commit that moves the cursor by exactly the rows appended.
- **Teaching order:** cursor -> commit -> rollback -> rescan -> replay.
- **Safe practice:** the rollback probe runs on a practice store; the live stream is never forced to fail.

## Usability risks

- **The cursor advances on a failed commit** - prevention: the rollback card shows it unchanged; recovery: file the finding.
- **A replay duplicate looks like a new row** - prevention: the occurrences column; recovery: the duplicate card.
- **A gap hides behind a plausible count** - prevention: the range is shown start to end; recovery: the gap card.
- **Trust risk:** a cursor that claims rows are committed but replay cannot read them - prevention: replay is bounded by the cursor and shows what it read; recovery: report the range.
- **A missing cursor read as zero** - prevention: "unavailable" is its own state, never 0; recovery: check the store.
- **A disabled Replay with an invisible reason** - prevention: with no committed rows the control says "nothing to replay yet"; recovery: commit a phase.
- **An estimate dressed as settled: a plausible row count hides a gap** - prevention: the range is always start to end and replay counts occurrences; recovery: the gap card.
- **Mobile overflow in the replay table** - prevention: the table stacks to labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** watchful - the save stream is the one place a mistake is permanent.
- **During:** precise attention to the cursor and the row count.
- **After:** steady when the rollback holds and replay counts are all one.
- **Peak and ending:** the peak is the rollback that leaves the cursor still; the ending is a replay where every row appears once.

## Juice and feedback moments

- **Cursor advances once** (level 1): the number ticks to the new value and stops; reduced motion: instant; sound: none.
- **Rollback holds** (level 2): the cursor stays with a "held" stamp; reduced motion: static; sound: one low note, opt-in.
- **Replay exactly once** (level 3): every row stamped 1; reduced motion: static table; sound: quiet completion, opt-in.

## Open questions

- Should the player ever see raw row ids, or only counts and ranges?
- How much replay detail is useful before it becomes noise?
- What should happen to an unreadable row at the tail of the stream?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A successful commit advances the cursor exactly once by the rows appended.
- [ ] A failed commit rolls back with the cursor unchanged.
- [ ] Replay shows each committed row exactly once.
- [ ] A gap or duplicate is named with its row ids.
- [ ] An unavailable cursor says "unavailable", never zero.
- [ ] No raw row id or JSON appears on the cursor chip; the range reads as start to end in words.
- [ ] The commit preview shows the rows appended and the cursor after before commitment, and the receipt shows both.
- [ ] A rolled-back commit leaves the cursor unchanged and says so in the receipt.
- [ ] The replay table shows an occurrence count of 1 per row, and a duplicate or gap is named by row id.
- [ ] A test names the watermark rule: one commit advances the cursor exactly once and replay reads each row once.

## Core dependencies (out of scope)

- Watermark read and write, session commit and row parsing are engine authority; the UI displays the cursor and the replay counts.
- Atomicity between the row append and the cursor write belongs to the engine; the desk can only show the resulting range.
- If the engine does not publish a cursor for a store, the chip keeps an honest unavailable state.
