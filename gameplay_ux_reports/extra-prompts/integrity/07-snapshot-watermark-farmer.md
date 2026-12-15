# Snapshot watermark - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the store keeps append watermarks and a checkpointed save cursor, and the Runs detail shows the cursor and a replay of frames, but nothing shows a range, a row count, a commit preview, a rollback or an exactly-once replay count.

## What the prompt asks for

- The committed range, the row count and the last commit, before and after a commit.
- A successful commit advancing the cursor by exactly the rows it appended.
- A rolled-back commit leaving the cursor unchanged.
- A rescan that skips committed rows instead of dropping them.
- A replay where each committed row appears once - no skips, no duplicates.
- A seeded year of commits and replays showing a clean stream or naming the bad row.
- A Save Stream card, a cursor chip, a replay compare and cursor evidence on the Integrity desk.
- A commit preview and an in-dialog receipt with both cursor values.
- A rollback probe on a practice store, and a replay range bounded by the cursor.
- "Unavailable" as its own cursor state; never zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cursor with range, count and last commit | partial | partial | no | `RunDetail.tsx:822-825` shows three raw ids; `history-desk.tsx:496-498` repeats them |
| Commit preview before the cursor moves | no | no | no | the cursor is read after the fact from `checkpointRun` (`run-store.ts:1060-1090`) |
| Rollback leaves the cursor unchanged | no | no | no | rollback truncates after a checkpoint (`run-store.ts:1093-1140`), but no UI shows a before/after |
| Rescan skips committed rows | no | no | no | watermark rescan exists server-side (`snapshot-storage.ts:149-160`); no control exposes it |
| Replay shows each row once | partial | partial | no | `RunDetail.tsx:311-443` plays frames with index, tick, day, phase and hash; there is no occurrence count |
| Gap or duplicate card | no | no | no | no component compares expected and read rows |
| Replay range bounded by the cursor | no | no | no | the diff inputs are free numbers (`RunDetail.tsx:386-407`) |
| Cursor evidence export | no | no | no | no export surface |
| Unavailable cursor state | no | no | no | `run-store.ts:1082-1084` coerces a missing max id to `0` |
| Empty state | no | no | no | no Save Stream card exists |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- The save cursor is shown as `day log 12 · snapshot 40 · transcript 87` (`RunDetail.tsx:824`), with no start-to-end range, row count or last commit id, and no statement of where the value came from.
- A missing cursor becomes zero in the projection (`run-store.ts:1082-1084`), which is the "missing value read as zero" failure the prompt names.
- The append watermarks (`posting_watermark`, `event_watermark`) are written by `writeWatermarks` (`snapshot-storage.ts:128-140`) but never exposed to any view.
- No preview states "this commit appends 12 rows and moves the cursor to 532", and no receipt states "12 rows, cursor 520 -> 532".
- There is no rollback probe, no rescan control and no replay occurrence table; the replay tab is a frame scrubber with a diff by tick.
- The diff range is unbounded free text (`RunDetail.tsx:386-407`), so a player can ask for ticks the committed cursor does not cover.
- The Integrity desk has no cursor-evidence card; its Boundary verdicts card only says a reload records no verdict (`integrity-desk.tsx:286-325`).

## Proposed UX

- **Save Stream card** on the Runs detail page with a **cursor chip**: "Committed through row 520 - rows 1 to 520 - last commit #88 - read from the store". Start and end are always written out, never only a count.
- **Commit card** with a preview before the action: "This commit appends 12 rows and moves the cursor to 532", then a receipt "12 rows, cursor 520 -> 532, commit #89".
- **Rollback card** after a labelled probe: "Commit failed and rolled back. Cursor stayed at 520. No rows were written."
- **Replay table**: row id, occurrences (expected 1) and a status of read, skipped or duplicated; a duplicate row is reachable from its count.
- **Gap or duplicate card**: the missing or repeated row ids with the commit that should have written them.
- **Replay range picker** bounded by the committed cursor, with the row count previewed before running.
- **Rescan** control that reports how many committed rows were skipped and how many tail rows were re-read.
- **Empty state**: "No commits yet. Your first session phase will start the stream."
- Primary flow: notice the cursor -> commit a phase -> read the receipt -> force a rollback -> rescan -> replay compare -> export evidence.

## Data and server needs

- A `SaveCursorView` with `rangeStart`, `rangeEnd`, `rowCount`, `lastCommitId`, `source` and an explicit `unavailable` reason; the raw ids stay one layer down.
- Watermark rows for postings and events from `run_meta` (`snapshot-storage.ts:111-126`).
- A commit-preview route returning the rows to append and the cursor after, and a commit receipt route.
- A rollback-probe route on a practice store, a rescan route and a replay-compare route returning occurrence counts per row.
- A gap/duplicate detector over the committed range, an export route and a run-report section.
- The projection must keep `null` distinct from `0` instead of coercing (`run-store.ts:1082-1084`).

## Accessibility

- Cursor numbers are tabular; the range is always written as start and end.
- The replay table is keyboard navigable; a duplicate row is reachable from its count.
- Status is icon + word - read, skipped, duplicated - never colour alone.
- Reduced motion: the cursor number swaps without rolling; sound is opt-in.
- Plain words - "save position" - beside the term "watermark".
- Keyboard: the cursor chip is focusable and reads its range; replay rows are reachable in order; Escape leaves the compare back to the chip.
- 360 px: the chip wraps start and end onto two labelled lines with no horizontal overflow; Commit and Replay are 44 px targets.
- The chip's accessible name reads "committed through row 520" and matches the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a save is a stream of rows appended over time.
- **Likely misconception:** "watermark" means irrigation water. The card is labelled "Save Stream" and explains the cursor in one line.
- **First success:** one commit that moves the cursor by exactly the rows appended.
- **Teaching order:** cursor -> commit -> rollback -> rescan -> replay.
- **Safe practice:** the rollback probe runs on a practice store; the live stream is never forced to fail.

## Usability risks

- **The cursor advances on a failed commit** - prevention: the rollback card shows it unchanged; recovery: file the finding.
- **A replay duplicate looks like a new row** - prevention: the occurrences column; recovery: the duplicate card.
- **A gap hides behind a plausible count** - prevention: the range is shown start to end; recovery: the gap card.
- **A cursor that claims rows replay cannot read** - prevention: replay is bounded by the cursor and shows what it read; recovery: report the range.
- **A missing cursor read as zero** - prevention: "unavailable" is its own state, never 0; recovery: check the store.
- **A disabled Replay with an invisible reason** - prevention: the control says "nothing to replay yet"; recovery: commit a phase.
- **A plausible row count hiding a gap** - prevention: the range is always start to end and replay counts occurrences; recovery: the gap card.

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
