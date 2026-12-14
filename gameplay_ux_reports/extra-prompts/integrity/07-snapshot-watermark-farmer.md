# Snapshot watermark - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the store keeps per-run append watermarks and rescans correctly after a rollback (`snapshot-storage.ts:111-162`, `run-store.ts:1043-1122`), and the Runs page lists snapshots and replay frames (`RunDetail.tsx:153`, `:320-455`), but there is no Save Stream card, cursor chip, commit preview, rollback card, replay occurrence table or gap/duplicate card.

## What the prompt asks for

- The committed range, row count and last commit visible before and after a commit.
- A successful commit advancing the cursor by exactly the rows it appended.
- A failed or rolled-back commit leaving the cursor unchanged.
- A rescan that skips already-committed rows without dropping them.
- Replay reading each committed row exactly once - no skips, no duplicates.
- A seeded year of commits and replays showing a clean stream or naming the bad row.
- A cursor chip that says "authoritative" only when the value comes from the store.
- "Unavailable" for a cursor the store cannot publish, never zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cursor, range and last commit | no | no | no | No Save Stream card; `ReplayPage` carries frames, total and hasMore only (`protocol.ts:197-201`) |
| Commit preview and stamp | no | no | no | No commit control on the Runs page; phases advance from the game screen (`PlayScreen.tsx:596-615`) |
| Rollback card with cursor held | no | no | no | `truncateRunAfter` resets watermarks server-side (`run-store.ts:1102-1114`); no UI shows it |
| Rescan skipping committed rows | no | no | no | Rescan is automatic in `persistLedgerAndEvents` (`snapshot-storage.ts:149-162`); not exposed |
| Replay occurrences per row | no | no | no | Replay lists frames one per row (`RunDetail.tsx:320-455`); no occurrence count |
| Gap or duplicate card | no | no | no | No component exists |
| Snapshot count and latest frame | partial | no | no | Summary shows `snapshotCount` and the latest tick/day/phase (`RunDetail.tsx:153-160`) |
| Frame hash per page | partial | no | no | Each frame badge shows `stateHash` (`RunDetail.tsx:331-339`) |
| Honest "unavailable" cursor | no | no | no | No cursor surface exists |
| Commit attribution per cursor move | no | no | no | `ReplayFrameView` has index, tick, day, phase, hash only (`protocol.ts:189-195`) |
| Replay bounded by the cursor | partial | no | no | The route pages frames by offset/limit (`runs.ts:384-455`); no cursor bound is displayed |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The store side exists: `run_meta` carries `posting_watermark` and `event_watermark` (`migrations.ts:120-121`), read by `readWatermarks` (`snapshot-storage.ts:111-127`) and written by `writeWatermarks` (`:129-141`).
- The rollback rule exists: when the state arrays shrink below the stored watermark, persistence rescans from zero and relies on idempotent inserts (`snapshot-storage.ts:149-162`), and `truncateRunAfter` resets both watermarks to 0 (`run-store.ts:1102-1114`).
- The runner already captures and restores checkpoints around a failed batch (`dispatcher.ts:477`, `session-snapshot.ts:97`, `:152`), and commits phases through `commitSessionPhase` (`session-commit.ts:91-121`) - none of it is named in the UI.
- The dashboard shows only `snapshotCount` and the latest frame (`RunDetail.tsx:153-160`); the watermark values themselves are never returned by `RunDetail` (`protocol.ts:172-188`).
- `ReplayPanel` pages frames with Previous/Next (`RunDetail.tsx:380-410`) but has no per-row occurrence count, so a duplicated or missing row would only be visible by eyeballing hashes.
- There is no commit action, preview, rollback probe or rescan control on the Runs page; "Advance phase" (`PlayScreen.tsx:596-615`) is not framed as a commit.
- No component distinguishes an authoritative cursor from a derived one; the "unavailable" state has nowhere to live.
- The replay route (`runs.ts:384-455`) returns no watermark or gap fields.
- The frame-state card shows cash, debt, NAV and row counts (`RunDetail.tsx:429-432`) but not row ids, so a duplicate frame with the same hash looks like an ordinary page.
- Snapshot retention is 2,920 entries (`manager.ts:1221`, `:1342`), so an old commit can legitimately fall out of the store; the UI needs "retained" versus "missing" rather than calling it a gap.
- The replay page is capped at 500 frames per request (`runs.ts:55`, `:394`) and the UI asks for 100 (`queries.ts:64`), so the page size itself is a hidden bound.

## Proposed UX

- **Save Stream card** at the top of the Runs detail Replay tab: a cursor chip "Committed through row 520 - 520 rows - last commit #88", tagged "authoritative" when read from the store and "unavailable" when not.
- **Commit card**: "Commit phase" with a preview ("This commit appends 12 rows and moves the cursor to 532"), a confirm, and a stamp after success: "Committed 12 rows. Cursor 532."
- **Rollback probe** (labelled test): forces a failed commit on a practice store and shows "Commit failed and rolled back. Cursor stayed at 520. No rows were written." with the cursor before and after side by side.
- **Replay table**: row id, occurrences (expected 1) and a status of read, skipped or duplicated. A duplicate row is reachable from its count.
- **Gap or duplicate card**: the missing or repeated row ids with the commit that should have written them.
- **Rescan action**: "Rescan the tail" with the result "Committed rows skipped: 520; tail re-read: 3."
- **Primary flow:** open the stream → read the cursor → commit a phase → see the cursor move once → force a rollback → see it hold → rescan → replay and confirm every occurrence is 1.
- **Empty state**: "No commits yet. Your first session phase will start the stream."

## Data and server needs

- Extend `RunDetail` or `ReplayPage` (`protocol.ts:172-201`) with a `saveStream` block: `{ postingWatermark, eventWatermark, rowCount, lastCommitId, authoritative: boolean }`; the store already has the values (`snapshot-storage.ts:111-127`).
- Add occurrence counts to the replay response: `{ rowId, occurrences, status }[]`, or a dedicated `/replay/occurrences` route. `ReplayPage` currently has only frames, total and hasMore (`protocol.ts:197-201`).
- A commit stamp needs the commit id and the rows appended; `writeWatermarks` has the counts but no commit identity (`snapshot-storage.ts:129-141`).
- The rollback probe needs a practice store and a server hook to force a failed commit; `truncateRunAfter` is destructive and must not be exposed directly to the UI (`run-store.ts:1043-1122`).
- Gap detection should be server-side: the store knows the committed ids, and the UI must not infer a gap from a page of frames.
- `redactSeeds` (`observation.ts:72-90`) does not touch cursor numbers; no redaction change is needed.

## Accessibility

- Cursor numbers use tabular figures; the range is always written as start and end, not just a count.
- The replay table is keyboard navigable; a duplicate row is reachable from its count.
- Status is icon + word - read, skipped, duplicated - never colour alone.
- The "authoritative" and "unavailable" tags are words in the accessible name, not just badges.
- Reduced motion: the cursor number swaps without rolling; sound is opt-in.
- Plain words - "save position" - appear beside the term "watermark", and the card is titled "Save Stream" so it is never mistaken for irrigation.
- Occurrence counts and cursor ranges are announced as text in the row ("row 517, read twice"), not by a colour change.

## Player mental model and learnability

- **Prerequisites:** the student knows a save is a stream of rows appended over time.
- **Likely misconception:** "watermark" is irrigation water. The card title and one line ("the save position - how far the stream has been written") settle that immediately.
- **First success:** one commit that moves the cursor by exactly the rows appended.
- **Teaching order:** cursor → commit → rollback → rescan → replay.
- **Safe practice:** the rollback probe runs on a practice run (`PlayScreen.tsx:400-403`); the live stream is never forced to fail.

## Usability risks

- **The cursor advances on a failed commit** - prevention: the rollback card shows it unchanged; recovery: file the finding.
- **A replay duplicate looks like a new row** - prevention: the occurrences column; recovery: the duplicate card.
- **A gap hides behind a plausible count** - prevention: the range is shown start to end; recovery: the gap card.
- **Trust risk: a cursor that claims rows are committed but replay cannot read them** - prevention: replay is bounded by the cursor and shows what it read; recovery: report the range.

## Emotional experience and pacing

- **Before:** watchful - the save stream is the one place a mistake is permanent.
- **During:** precise attention to the cursor and the row count.
- **After:** steady when the rollback holds and replay counts are all one.
- **Peak and ending:** the peak is the rollback that leaves the cursor still; the ending is a replay where every row appears once. Remove the doubt that the save cursor and the saved data can disagree.

## Juice and feedback moments

- **Cursor advances once** (level 1): the number ticks to the new value and stops; reduced motion: instant; sound: none.
- **Rollback holds** (level 2): the cursor stays with a "held" stamp; reduced motion: static; sound: one low note, opt-in.
- **Replay exactly once** (level 3, milestone): every row stamped 1; reduced motion: static table; sound: quiet completion, opt-in.

## Open questions

- Should the player ever see raw row ids, or only counts and ranges?
- How much replay detail is useful before it becomes noise?
- What should happen to an unreadable row at the tail of the stream?
- Is "Save Stream" a student concept, or should it live only on the operator side?
- Should the cursor show ledger and event rows separately, since they advance independently?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A successful commit advances the cursor exactly once by the rows appended.
- [ ] A failed commit rolls back with the cursor unchanged.
- [ ] Replay shows each committed row exactly once.
- [ ] A gap or duplicate is named with its row ids.
- [ ] An unavailable cursor says "unavailable", never zero.

## Core dependencies (out of scope)

- Watermark read and write, session commit and row parsing are engine authority (`persistence/snapshot-storage.ts`, `runner/session-commit.ts`); the UI displays the cursor and replay counts.
- Atomicity between the row append and the cursor write belongs to the engine; the desk can only show the resulting range.
- If the engine does not publish a cursor for a store, the chip keeps an honest unavailable state.
- A forced-failure probe needs a practice store and a store-level test hook; the live stream must never be corrupted to demonstrate it.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The store side exists: `run_meta` carries `posting_watermark` and `event_watermark` (`migrations.ts:120-121`), read by `readWatermarks` (`snapshot-storage.ts:111-127`) and written by `writeWatermarks` (`:129-141`).
  - The rollback rule exists: when the state arrays shrink below the stored watermark, persistence rescans from zero and relies on idempotent inserts (`snapshot-storage.ts:149-162`), and `truncateRunAfter` resets both watermarks to 0 (`run-store.ts:1102-1114`).
  - The runner already captures and restores checkpoints around a failed batch (`dispatcher.ts:477`, `session-snapshot.ts:97`, `:152`), and commits phases through `commitSessionPhase` (`session-commit.ts:91-121`) - none of it is named in the UI.
  - The dashboard shows only `snapshotCount` and the latest frame (`RunDetail.tsx:153-160`); the watermark values themselves are never returned by `RunDetail` (`protocol.ts:172-188`).
  - `ReplayPanel` pages frames with Previous/Next (`RunDetail.tsx:380-410`) but has no per-row occurrence count, so a duplicated or missing row would only be visible by eyeballing hashes.
  - There is no commit action, preview, rollback probe or rescan control on the Runs page; "Advance phase" (`PlayScreen.tsx:596-615`) is not framed as a commit.
  - No component distinguishes an authoritative cursor from a derived one; the "unavailable" state has nowhere to live.
  - The replay route (`runs.ts:384-455`) returns no watermark or gap fields.
  - The frame-state card shows cash, debt, NAV and row counts (`RunDetail.tsx:429-432`) but not row ids, so a duplicate frame with the same hash looks like an ordinary page.
  - Snapshot retention is 2,920 entries (`manager.ts:1221`, `:1342`), so an old commit can legitimately fall out of the store; the UI needs "retained" versus "missing" rather than calling it a gap.
  - The replay page is capped at 500 frames per request (`runs.ts:55`, `:394`) and the UI asks for 100 (`queries.ts:64`), so the page size itself is a hidden bound.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
