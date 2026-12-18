# Snapshot watermark - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported at the store and API layer, effectively unsupported as a player experience. The run store really keeps append watermarks and a checkpointed save cursor (`snapshot-storage.ts:110-140`, `run-store.ts:98-104`), and the Runs detail publishes a cursor row and a newest-first committed-snapshot table (`RunDetail.tsx:904-966`), but the cursor is three unrelated row ids hidden behind a Verify click, the watermark itself never reaches a view, and the loop the prompt describes - notice the cursor, commit, confirm, hold on failure, rescan, replay compare, export - has no controls, no receipts and no exactly-once replay table in Guided Farm, Manual or the AI cockpit. The rollback peak cannot happen at all: no production path produces a rolled-back batch.

## What the prompt asks for

- A **Save Stream** card with a cursor chip: committed range start to end, row count, last commit id, and an authoritative or unavailable source.
- A **commit** action with a preview ("this appends 12 rows and moves the cursor to 532") and an in-dialog receipt ("12 rows, cursor 520 -> 532, commit #89").
- A **rollback probe** on a practice store, a card that proves the cursor held, and a receipt saying "failed, cursor stayed at 520, 0 rows written".
- A **rescan** that skips already-committed rows and reports the tail it re-read.
- A **replay compare** with an occurrence count per row (expected 1), a status of read, skipped or duplicated, and a gap or duplicate card naming row ids.
- A replay **range picker** bounded by the committed cursor, with the row count previewed.
- A **cursor evidence export** on the Integrity desk, season-wide, commit by commit.
- **"Unavailable"** as its own cursor state, never zero.
- An **empty state**: "No commits yet. Your first session phase will start the stream."
- Plain words - "save position" - beside "watermark", tabular cursor numbers, and the range always written start to end.

## Current UX support

Mode mapping: **Guided Farm** = `/game` plus the Runs evidence view the prompt assigns to it; **Manual** = `/play`; **AI cockpit** = `/ai` job view.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cursor chip: range start to end, row count, last commit, source | no | no | no | `RunDetail.tsx:913-916` renders `day log N · snapshot N · transcript N`; `history-desk.tsx:638-640` repeats it; `protocol.ts:828-832` has no range, count, commit or source field |
| Cursor available without a verify step, and in the farm HUD | no | no | no | The Records tab is inside `verify === undefined ? null` (`RunDetail.tsx:269-307`); the HUD "Run details" popover lists ruleset, fidelity, practice, status, catalog and horizon but no cursor (`farm-summary.tsx:267-368`) |
| Unavailable cursor is its own state | no | no | no | `run-store.ts:1160-1163` maps a missing max id to 0; `snapshot-storage.ts:122-125` maps a missing watermark row to 0; no unavailable field in `protocol.ts:828-832` |
| Append watermark (postings/events) visible | no | no | no | `readWatermarks` has no caller outside `persistLedgerAndEvents` (`snapshot-storage.ts:110-152`); no route or component reads `posting_watermark`/`event_watermark` |
| Commit preview: rows appended, cursor after | no | no | no | `end_phase` declares no dry run (`clock.ts:15-20`) and `manager.ts:815-824` answers `DRY_RUN_UNSUPPORTED`; the HUD commits directly (`farm-summary.tsx:247-255` -> `GameScreen.tsx:692-700`) |
| Commit receipt: cursor before -> after, rows, commit id | no | no | no | The shared receipt shows cash before -> after only (`action-dialog.tsx:1043-1096`, `game-ui.tsx:489-585`); `TurnResultView` has no cursor fields (`protocol.ts:4816-4823`) |
| Rollback holds the cursor and says so | no | no | no | `rolledBack`/`failedIndex` are declared (`dispatcher.ts:369-370`) and forwarded (`manager.ts:1029-1056`) but never produced; `restoreSessionMutable` is test-only (`session-snapshot.ts:102`); the History tab says no seam has a before/after (`history-desk.tsx:690-691`, `780-800`) |
| Rollback probe (labelled, practice store) | no | no | no | The six probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate (`integrity-plan.ts:347-378`); no control starts a rollback |
| Rescan with skipped and re-read counts | no | no | no | Rescan exists after a rollback (`run-store.ts:1198-1210`, `snapshot-storage.ts:153-160`); no route or button exposes it |
| Replay occurrence table (each row once) | no | no | no | Replay is a frame scrubber (`RunDetail.tsx:390-522`); `ReplayFrameView` carries index, tick, day, phase and hash only (`protocol.ts:253-265`) |
| Gap or duplicate card naming row ids | no | no | no | Nothing compares expected with read rows; the Integrity desk's divergence log lists only conflicts, rollbacks and ignored args (`integrity-desk.tsx:1037-1100`) |
| Replay range bounded by the cursor, count previewed | partial | partial | no | From/To are free numbers (`RunDetail.tsx:465-486`); the server rejects indices outside the snapshot list (`runs.ts:504-519`); no count preview or unit label |
| Cursor evidence export | no | no | no | No export or copy of the cursor table; the only copy affordance is the state hash (`RunDetail.tsx:287-299`) |
| Commit rows in the job view | no | no | no | `JobView` has status, argv, exit code and progress only (`protocol.ts:872-885`); `job-list.tsx:26-71`, `live-output.tsx:123-137` |
| Empty state | no | no | no | An empty commit table renders nothing (`RunDetail.tsx:930-966`); replay says "No frames yet" (`RunDetail.tsx:426-428`); the prompt's line appears nowhere |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

Resolved since the last run: none of the previous report's seven gaps is fully closed in this tree, so each is re-stated below with today's evidence. Two are narrower than they were: the replay diff is bounded at the API - `routes/runs.ts:504-519` rejects `diffFrom`/`diffTo` outside the committed snapshot list with "diffFrom and diffTo must be valid frame indices" - although the inputs remain free numbers with no visible bound or count preview (`RunDetail.tsx:465-486`); and the committed-snapshot table now makes the stream inspectable newest-first with seq, tick, clock and state hash (`RunDetail.tsx:930-966`), while the badge calls the snapshot count "commits" and hides the 50-row cap (`RunDetail.tsx:904`, `runs.ts:81`, `746-757`). The raw three-id cursor (`RunDetail.tsx:913-916`), the null-to-zero coercion (`run-store.ts:1160-1163`), the unexposed watermarks (`snapshot-storage.ts:110-140`), the missing preview and receipt, the absent rollback probe, rescan and replay compare, and the absent Integrity-desk cursor evidence all still hold.

- **[Critical] Committing a phase has no preview, no confirmation and no cursor receipt.** The HUD's "Next phase →" button calls `advance('phase')` directly (`farm-summary.tsx:247-255` -> `GameScreen.tsx:692-700`), which submits `end_phase`; `end_phase` declares no dry run (`clock.ts:15-20`), so even the preview route answers `DRY_RUN_UNSUPPORTED` (`manager.ts:815-824`). The turn result carries no cursor field (`protocol.ts:4816-4823`), and the shared receipt shows cash before -> after but no save position (`action-dialog.tsx:1043-1096`, `game-ui.tsx:489-585`). A multi-day sleep commits several phases from one click, and the Sleep dialog only counts days (`day-clock.tsx:164-168`, `GameScreen.tsx:702-730`).

- **[Critical] The only cursor in the product is three raw ids, and it is hidden behind a Verify click.** `GET /api/runs/:runRef/integrity` returns `saveCursor` as `{ dayLogId, snapshotId, transcriptId }` (`protocol.ts:828-832`, `runs.ts:744`, `787`), rendered as `day log 12 · snapshot 40 · transcript 87` (`RunDetail.tsx:913-916`) and repeated in the Rollback drawer (`history-desk.tsx:638-640`). There is no range start, row count, last commit id or source. The Records tab only mounts after "Verify (read-only)" (`RunDetail.tsx:258-307`) and defaults to Boundaries (`RunDetail.tsx:814`).

- **[High] A missing cursor is shown as zero.** `checkpointRunImpl` maps a NULL `MAX(id)` to 0 for all three families (`run-store.ts:1160-1163`), and `readWatermarks` maps a missing meta row to 0 postings and 0 events (`snapshot-storage.ts:122-125`). `RunIntegrityView.saveCursor` has no unavailable state (`protocol.ts:828-832`), so "nothing committed yet" and "this store cannot publish a cursor" look identical.

- **[High] The rollback leg is unwired, so the prompt's peak moment cannot happen.** `ToolFailureData` declares `rolledBack` and `failedIndex` (`dispatcher.ts:369-370`) and the manager forwards them (`manager.ts:1029-1056`), but no production path sets them: the batch path applies calls independently and never restores the snapshot it takes (`dispatcher.ts:1808-1812`), and `restoreSessionMutable` has no production caller (`session-snapshot.ts:102`; test-only `zz-todo-v3-contracts.test.ts:255`). The journal, outcome banner and receipt all carry conditional "rolled back" text that can never render (`journal-panel.tsx:359-388`, `outcome-banner.tsx:376-381`, `game-ui.tsx:559-563`).

- **[High] A turn can look failed while the stream has already committed.** Calls apply independently (`dispatcher.ts:1808-1812`), so an earlier failing call plus a final `end_phase` still commits the phase and advances the cursor, while `TurnResultView.ok` is false because not every result succeeded (`manager.ts:1063-1070`). The journal footer then reads "Batch had problems" (`journal-panel.tsx:375-388`) with no cursor line - exactly the "never hide a cursor advance on a failed commit" case.

- **[High] Replay cannot show each committed row exactly once.** The Replay tab is a frame scrubber: a slider over snapshot frames with index, tick, day, phase and hash (`RunDetail.tsx:390-522`), and `ReplayFrameView` has no row or occurrence fields (`protocol.ts:253-265`). There is no gap or duplicate card anywhere, so it cannot answer "row 517 appears twice" or "row 519 is missing".

- **[Medium] The append watermark - the thing the prompt is named after - is never exposed.** `readWatermarks` is called only by `persistLedgerAndEvents` (`snapshot-storage.ts:110-152`) and `writeWatermarks` only after a commit (`snapshot-storage.ts:220-230`); no route, view or tool reads them. The "Save cursor" is a `MAX(id)` tuple over day_log, state_snapshot and transcript_entry; it is not the posting/event watermark.

- **[Medium] No rescan control.** The rescan behaviour exists - a rollback resets the watermarks and the next commit rescans (`run-store.ts:1198-1210`, `snapshot-storage.ts:153-160`) - but no player-facing control reports how many rows were skipped or re-read.

- **[Medium] The replay range picker is unbounded in the UI and can inspect the wrong frame.** From/To are free number inputs with no unit, bound or count preview (`RunDetail.tsx:465-486`); the server rejects indices outside the snapshot list only after submit (`runs.ts:504-519`). "Inspect frame" looks the state up by tick with `findIndex` (`runs.ts:575-577`), so when two snapshots share a tick - a reflection commit reuses the post-night tick (`phase-advance.ts:204-208`) - the second frame shows the first frame's state with no warning.

- **[Medium] No cursor evidence export.** There is no download or copy for the cursor or commit table; the only copy affordance is the state hash on the Verify card (`RunDetail.tsx:287-299`).

- **[Medium] The AI cockpit job view has no commit rows.** `JobView` carries status, argv, exit code, last log line and progress attempts/day/phase only (`protocol.ts:872-885`); `JobList` and `LiveOutput` render exactly those (`job-list.tsx:26-71`, `live-output.tsx:123-137`). There is no cursor before/after per attempt.

- **[Medium] "Commits" is really a snapshot count, and the 50-row cap is hidden.** `commitTotal` is `snapshots.length` (`runs.ts:745`, `794`), which includes the tick-0 opening snapshot and reflection writes, but the badge says `{n} commits` (`RunDetail.tsx:904`) while the table silently shows at most the newest 50 (`runs.ts:81`, `746-757`). The Snapshot drawer does this correctly - "Newest N of total" and "committed snapshot(s)" (`history-desk.tsx:634-637`).

- **[Low] Empty and boundary states.** An empty commit table renders no message, the replay description reads "0 frames · showing 1–0" when empty (`RunDetail.tsx:420-423`), and the prompt's "No commits yet. Your first session phase will start the stream." appears nowhere.

- **[Low] The cursor can go stale.** The integrity resource is fetched once per mount (`RunDetail.tsx:802`, `use-resource.ts:15-28`) with no refresh, and `invalidateAll` does not revalidate `$replay` (`queries.ts:82-86`).

- **[Low] Raw JSON on the evidence surface.** "Inspect frame" dumps the whole observation as pretty-printed JSON in a `<pre>` (`RunDetail.tsx:540-547`), against the prompt's "no JSON" criterion.

- **[Low] Accessibility specifics.** The replay range slider has no accessible name (`RunDetail.tsx:430-437`); the top-level Runs tab strip is plain buttons with no `role=tab` or `aria-selected` (`RunDetail.tsx:169-184`); the Save cursor value is not tabular and is a bare string rather than a labelled list (`RunDetail.tsx:913-916`, `1057-1074`); the snapshot state hash renders at 10px (`history-desk.tsx:620`); primary buttons are h-7/h-8, 28-32px, under the 44px target (`button.tsx:21-31`).

- **[Low] Terminology.** "Save cursor" appears with no explanation or glossary entry; neither "save position" nor "watermark" is used in the player-facing UI (`glossary.ts` has no such term).

## Proposed UX

- **Save Stream card** on the Runs detail Summary, always visible (not behind Verify), plus a compact chip in the Guided Farm "Run details" popover. Header: "Save stream" with one line - "Every phase commit appends rows; the save position is how far the stream is committed." Chip: `Save position: row 1 → 520 committed · 520 rows · last commit #88 (day 12 evening) · read from the run store`. Both ends are always written; numbers are tabular. A details row keeps the raw files one layer down: `Save files: snapshot #40 · day log #12 · transcript #87`. When the store cannot answer: `Save position unavailable for this store - <reason>`, never 0.
- **Watermark line** under the chip: `Watermark (the engine's append pointer): 420 postings · 100 events`, with a glossary entry that says "save position" first. If the team wants one row number, define it once and show the breakdown; never sum two watermarks silently.
- **Commit preview and confirmation.** The HUD's "Next phase →" opens a small confirm: `End evening, day 12. Save position now 520. This commits the phase and cannot be undone.` When the server can compute it from the live state minus the persisted watermark, add `12 rows to append: 3 postings, 9 events`; otherwise say `rows appended: shown in the receipt` rather than guessing. Multi-day sleep: `6 phases will commit; the save position advances once per phase.` The confirm target is 44px.
- **Commit receipt** in the shared `ToolReceipt` and the Journal: `Save position 520 → 532 · 12 rows (3 postings, 9 events) · commit #89`. When a phase committed despite a failed call: `Save position 520 → 532 - the phase committed even though call 2 failed`. When a commit is held: `Save position held at 520 · 0 rows written`.
- **Rollback card** in the Journal and History > Rollback: `Rollback held the save position at 520 - no rows were written`, with before and after both shown. Until the engine can produce a rollback, the card says `Rollback probe unavailable - the engine does not restore a batch today` and the seam checklist keeps its honest "no before/after" line; no fake probe and no "rolled back" badge that never fires.
- **Rescan control** in Save Stream: `Rescan the tail: 0 new rows · 520 already-committed rows skipped`; after a rollback: `Watermark was reset - rescanning from row 0: 520 rows re-read, 0 duplicated`.
- **Replay compare** in the Replay tab: a range picker bounded to `1..520` with a preview (`rows 100-200 · 101 rows`), then a table with Row, Kind, Expected, Read, Status, Written by. Status is icon + word: `read`, `skipped`, `duplicated`. A single `each row once` stamp appears only when every count is 1; otherwise the duplicate and gap cards are listed and "Continue replay" stays disabled until acknowledged.
- **Gap or duplicate card**: `Row 517 (posting) read twice - both from commit #86` and `Row 519 (event) missing between commit #86 and #87`; each row links back to its commit row.
- **Export**: `Copy cursor evidence` plus a CSV download from the Save Stream card - one row per commit with seq, day, phase, tick, save position after, and rows appended per kind. Season scope is the season's runs or the current run's full table, labelled.
- **AI cockpit**: in Live output, one commit line per attempt: `attempt 3 · day 12 evening · save position 520 → 532`; if the job view cannot carry it, a `Open save stream` link to the run detail.
- **Empty state**: `No commits yet. Your first session phase will start the stream.`
- Primary flow: notice the chip -> commit with preview -> read the receipt -> (probe held or unavailable) -> rescan -> replay compare -> copy evidence.

## Data and server needs

- Extend `RunIntegrityView` (`protocol.ts:825-843`): make `saveCursor` a view `{ rangeStart, rangeEnd, rowCount, lastCommitId, lastCommitDay, lastCommitPhase, source, unavailableReason? }`, keep the raw ids in a nested `raw` field, and add `watermarks: { postingCount, eventCount }`.
- `GET /api/runs/:runRef/integrity` (`runs.ts:735-808`): read `readWatermarks` (`snapshot-storage.ts:110-126`) and the last day-log commit; report unavailable with a reason instead of inheriting `0`.
- Do not inherit the store's `?? 0`: either `checkpointRunImpl` keeps null (`run-store.ts:1138-1170`, an engine change) or the route reads MIN/MAX itself and distinguishes empty from unavailable. Validate the watermark values as non-negative integers.
- Publish the commit result on `TurnResultView`/`ToolEnvelopeSummary` (`protocol.ts:4790-4823`): `savePositionBefore`, `savePositionAfter`, `rowsAppended: { postings, events, dayLog, snapshot, transcript }`, `commitId`, and `held: true` with `rowsWritten: 0` when a commit does not happen. `commitSessionPhase` already merges the durable checkpoint (`session-commit.ts:54-68`, `97-100`); it is simply not sent (`dispatcher.ts:299-302`).
- A commit-preview field or route: from the live state and the persisted watermark the app can compute `state.ledger.postings.length - posting_watermark` and the event equivalent before `end_phase` runs; `end_phase` itself stays dry-run-less (`clock.ts:15-20`).
- A replay-compare route (or an extension of `/replay`): per-row occurrences from ledger, events and snapshots with id, kind, expected, read count, status and the commit that wrote them. The store already reads ledger and event evidence and paged snapshots (`run-store.ts:178-182`, `194-201`).
- A read-only rescan route reporting `{ skipped, reRead, duplicated }` from the watermark comparison (`snapshot-storage.ts:153-160`).
- Diff range: label the inputs "frame index", clamp to `0..total-1` in the UI, and keep the server's existing rejection (`runs.ts:504-519`); address the state lookup by `(tick, index)` or return the exact chosen frame (`runs.ts:575-582`).
- `JobView` commit rows (`protocol.ts:872-885`): one per attempt with day/phase and cursor before/after, or a `saveStreamHref`.
- The History desk already fetches `RunIntegrityView` (`history-desk.tsx:954-957`), so the in-game cursor card and export need no new engine data.
- All of this displays engine values; watermark read/write and commit atomicity stay engine authority.

## Accessibility

- Current: the replay slider has no accessible name (`RunDetail.tsx:430-437`); the Runs tab strip has no tab semantics (`RunDetail.tsx:169-184`); the Save cursor is a bare string, not a labelled list, and is not tabular (`RunDetail.tsx:913-916`, `1057-1074`); the snapshot hash is 10px (`history-desk.tsx:620`); buttons are 28-32px (`button.tsx:21-31`).
- Required for the chip: focusable with an accessible name that matches the visible text - "Save position, committed through row 520" - and reads the range; at 360 px, From and To wrap onto two labelled lines with no horizontal overflow; tabular numbers; Commit and Replay are 44px targets.
- Status is icon + word (`read`, `skipped`, `duplicated`, `held`), never colour alone. A duplicate row is reachable from its count via a button or link.
- The replay table is keyboard navigable in row order; Escape from the compare returns focus to the cursor chip. Reuse the evidence Sheet (focus trap and return) rather than a custom dialog.
- Reduced motion: the cursor number swaps instantly with no roll; sound is opt-in. Meaning never depends on motion or sound.
- The empty and unavailable states are text, not a blank or a zero.

## Player mental model and learnability

- **Prerequisites:** the student knows a save is a stream of rows appended over time, and that a commit is a checkpoint rather than a file copy.
- **Likely misconception:** "watermark" means irrigation water. Others: the three numbers are one sequence, the save cursor counts commits, a failed turn wrote nothing, and rollback is an undo button. The card says "Save stream" and explains the save position in one line, with the watermark named second.
- **First success:** one commit whose receipt reads `520 → 532`, and whose chip then reads 532 - the same number, in two places, with the same meaning.
- **Teaching order:** save position → commit receipt → held/rollback → rescan → replay compare.
- **Safe practice:** the practice run (`session.practice`, `history-desk.tsx:747-761`) is the right host for a rollback probe; the live stream is never forced to fail.

## Usability risks

- **The save position advances on a turn that looks failed** - prevention: the receipt always shows the after value and says the phase committed even when a call failed; recovery: the chip and replay compare expose the range.
- **A missing cursor read as zero** - prevention: an unavailable state with a reason, never 0; recovery: check the store or open the run record.
- **A replay duplicate looks like a new row** - prevention: the occurrence column and the duplicate card; recovery: stop the replay and name the row.
- **A gap hides behind a plausible count** - prevention: range start and end always, and the count labelled as snapshots; recovery: the gap card.
- **Trust risk: the chip claims rows replay cannot read** - prevention: replay is bounded by the cursor and shows what it read; recovery: report the range.
- **A disabled Replay with an invisible reason** - prevention: with no rows the control says "nothing to replay yet - commit a phase"; recovery: commit.
- **An estimate dressed as settled** - prevention: a preview that does not know the rows says so, the receipt is the settled value, and ids are labelled differently from ordinals; recovery: re-read the receipt.
- **Mobile overflow in the replay table** - prevention: it stacks into labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** watchful - the save stream is the one place a mistake is permanent. Today the player never sees that place, so the feeling is absent rather than calm.
- **During:** precise attention to the number and the row count. Today the commit is a single unremarked click and the cursor is three ids behind Verify.
- **After:** steady when the rollback holds and every replay count is one. Today there is no closing evidence to be steady about.
- **Peak and ending:** the peak is the rollback that leaves the cursor still; the ending is a replay where every row appears once. Both are unreachable today, so the feature has no emotional arc.
- **To remove:** the dread of an unseen irreversible commit - give it a preview and a receipt.

## Juice and feedback moments

- **Save position advances once** (level 1): the number ticks to the new value and stops, tabular; reduced motion: instant swap; sound: none. It sits on a decision surface, so level 1 is the ceiling.
- **Rollback holds** (level 2, Guided Farm only): a "held" stamp beside the unchanged number; reduced motion: static stamp; sound: one low note, opt-in.
- **Replay exactly once** (level 1 on the evidence surface): every row gets a static `1` and one `each row once` stamp; reduced motion: no change; sound: quiet completion, opt-in. The prompt's level 3 is above the lens's evidence ceiling (0-1), so the celebration belongs to the Guided Farm receipt, not the replay table.

## Open questions

- What is one row: a ledger posting, an event, a snapshot, a transcript entry, or the sum of postings and events? The engine has two watermarks, so a single number needs an agreed definition.
- Should the player ever see raw row ids, or only ranges and counts?
- Is the watermark a player concept at all, or is it enough to show the save position on the commit receipt?
- How much replay detail is useful before it becomes noise - per row or per range?
- Can a rollback probe exist without an engine restore path, or should it be a practice-store simulation with its own label?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - **unmet**: there is no core task to complete, and the Replay tab dumps raw observation JSON (`RunDetail.tsx:540-547`).
- [ ] Every irreversible or expensive action has a preview and a confirmation - **unmet**: "Next phase →" commits immediately (`farm-summary.tsx:247-255`, `GameScreen.tsx:692-700`); the Sleep dialog explains that a sleep cannot be undone but previews no rows or cursor (`day-clock.tsx:164-168`).
- [ ] The result is visible in the journal/inbox and can be inspected - **partial**: turn receipts are in the journal (`journal-panel.tsx:344-401`) and inbox (`manager.ts:980-999`), but no commit or cursor result exists to inspect.
- [ ] A successful commit advances the cursor exactly once by the rows appended - **unmet**: no UI ties a commit to the cursor; the cursor is a post-hoc `MAX(id)` query (`run-store.ts:1139-1170`) and no rows-appended value is published.
- [ ] A failed commit rolls back with the cursor unchanged - **unmet**: no production path produces a rolled-back batch (`dispatcher.ts:369-370`, `1808-1812`), and no cursor receipt exists.
- [ ] Replay shows each committed row exactly once - **unmet**: replay is a frame scrubber with no occurrence count (`RunDetail.tsx:390-522`, `protocol.ts:253-265`).
- [ ] A gap or duplicate is named with its row ids - **unmet**: no gap/duplicate card exists.
- [ ] An unavailable cursor says "unavailable", never zero - **unmet**: missing max ids and watermarks become 0 (`run-store.ts:1160-1163`, `snapshot-storage.ts:122-125`).
- [ ] No raw row id or JSON appears on the cursor chip; the range reads as start to end in words - **unmet**: the cursor is exactly three raw ids on one line (`RunDetail.tsx:913-916`).
- [ ] The commit preview shows the rows appended and the cursor after before commitment, and the receipt shows both - **unmet**: no preview, no cursor receipt (`protocol.ts:4816-4823`).
- [ ] A rolled-back commit leaves the cursor unchanged and says so in the receipt - **unmet**: the rollback text is dead (`journal-panel.tsx:359-388`), and no cursor is shown.
- [ ] The replay table shows an occurrence count of 1 per row, and a duplicate or gap is named by row id - **unmet**: there is no replay table.
- [ ] A test names the watermark rule: one commit advances the cursor exactly once and replay reads each row once - **partial**: `tests/unit/persistence/integrity.test.ts:186-242` names append-only ledger/event rows and watermark tracking, and `:367-410` tests replay-cursor paging, but no test names the combined exactly-once rule.

## Core dependencies (out of scope)

- Watermark read/write and row parsing (`snapshot-storage.ts`), commit atomicity (`run-store.ts:1288`) and the durable checkpoint (`session-commit.ts:54-68`) are engine authority; the dashboard can only display them.
- Batch rollback/restore: the engine applies calls independently (`dispatcher.ts:1808-1812`) and `restoreSessionMutable` has no production caller (`session-snapshot.ts:102`); a real "cursor held on failure" card or probe needs that engine behaviour first.
- A pre-commit row count is only possible if the engine exposes the live watermark; otherwise the preview can show the cursor before only.
- If the engine does not publish a cursor for a store, the chip keeps an honest unavailable state.
- The season-scale persisted cursor artifact and the 365-day replay audit are engine and CLI work, not dashboard work.
