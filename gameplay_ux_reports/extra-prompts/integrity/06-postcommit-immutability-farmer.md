# Post-commit immutability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/06-postcommit-immutability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store is genuinely append-only and verifies row and state hashes on read, but the dashboard offers no sealed commit log, no rewrite or tamper probe and no reload compare a player could run.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/06-postcommit-immutability-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 301 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every committed ledger posting and event row is shown as sealed | gap holds | gap: postings render as plain rows with no sealed badge, and no commit log lists event rows [assertion: Error: expect(locator).toBeVisible() failed] |
| A rewrite attempt is refused and the row is unchanged | gap holds | gap: there is no rewrite probe and no refusal receipt - the postings list is read-only with no attempt path [assertion: Error: expect(locator).toBeVisible() failed] |
| An altered row fails verification with both fingerprints shown | gap holds | gap: no row verification exists, so an altered row has no failure state and no fingerprints are shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A reload reproduces the committed rows exactly | gap holds | gap: there is no reload-and-compare view; the postings list is a single live read [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing integrity check says "unavailable", never "passed" | verified | passed end to end |
| No raw row id, hash or JSON appears in the log's first layer; the short fingerprint is… | gap holds | gap: no commit log exists; the postings list prints raw posting ids and account ids in the first layer with no fingerprint column [assertion: Error: expect(locator).toBeVisible() failed] |
| Every committed row shows the sealed badge, and a probe rewrite is refused with the row… | gap holds | gap: no sealed badge is rendered on any row and no probe rewrite action exists [assertion: Error: expect(locator).toBeVisible() failed] |
| A tampered copy fails verification with both fingerprints shown | gap holds | gap: there is no tamper-copy dialog and no verification result to show two fingerprints [assertion: Error: expect(locator).toBeVisible() failed] |
| The log works at 360 px with wrapped fingerprints and no horizontal overflow | gap holds | gap: there is no commit log and no fingerprint column to wrap at 360 px [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the immutability rule: a rewrite attempt leaves the row byte-identical and… | UNEXPECTED FAIL | TimeoutError: apiRequestContext.delete: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-06-9ecf9-and-a-reload-reproduces-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-06-9ecf9-and-a-reload-reproduces-it-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test names the immutability rule: a rewrite attempt leaves the row byte-identical and…` fails before its gap marker: TimeoutError: apiRequestContext.delete: Timeout 20000ms exceeded..

### Notes

- The reported error is the `finally` cleanup in `stopSession`, not a page check: `DELETE /api/sessions/ae608c19-700d-48a9-ad25-189a0f8cb7fd` got no response within Playwright's 20000 ms limit in `stopSession` (`support/flows.ts:271`, spec line 237); the error-context snapshot shows the Guided Farm still open.

<!-- test-run-evidence:end -->

## What the prompt asks for

- Every committed row shown with its id, day and integrity metadata.
- Events and ledger postings covered by the same append-only path.
- A rewrite attempt rejected, not merely logged.
- An altered row failing verification on read, with both fingerprints.
- A reload returning the original rows exactly.
- A seeded season showing no in-place update, or naming the row that changed.
- A Commit Log, row detail, reload compare and a run-report integrity section.
- Labelled probes for rewrite and tampering, run on a practice snapshot.
- An in-dialog receipt for a refusal, a tamper mismatch and a reload match.
- Correction framed as a new row; no raw hash or JSON in the first layer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Commit log of postings and events | partial | partial | no | `RunDetail.tsx:790-877` lists snapshot rows only; the Integrity desk shows newest postings (`integrity-desk.tsx:542-571`) |
| Sealed badge per row | no | no | no | no component renders a seal; rows are plain table cells |
| Row detail with append path | no | no | no | no row-detail surface exists |
| Rewrite attempt refused | no | no | no | the store refuses at write time (`snapshot-storage.ts:190-201`); no player probe reaches it |
| Tampered row fails with both fingerprints | no | no | no | read-time verification throws (`snapshot-storage.ts:232-264`, `321-350`); no UI surfaces the mismatch |
| Reload compare | partial | partial | no | `RunDetail.tsx:311-443` compares replay frames and diffs them, not a reloaded commit log |
| Season evidence | no | no | no | no integrity report section exists |
| Empty state | no | no | no | no commit-log surface exists |
| Fingerprint presentation | partial | partial | no | the snapshot drawer prints the full hash (`history-desk.tsx:466-469`); commit rows truncate to 12 chars (`RunDetail.tsx:868-870`) |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- There is no commit log that unifies ledger postings and events. The Runs > Records tab shows snapshots with sequence, tick, clock and state hash (`RunDetail.tsx:841-874`); the Integrity desk shows only the newest postings (`integrity-desk.tsx:542-571`).
- The append-only guarantee is real but invisible: `persistLedgerAndEvents` throws "ledger posting X changed after commit" and "event X changed after commit" (`snapshot-storage.ts:199`, `218`), and read-time verification throws `ROW_HASH_MISMATCH` / `STATE_HASH_MISMATCH` (`snapshot-storage.ts:243-245`, `338-341`).
- The immutable opening state (`run-store.ts:920-949`) and the by-design retention of ledger rows on rollback (`run-store.ts:1093-1140`) are not explained anywhere.
- The rollback-seams card enumerates identity, round counter, locks, transcript length, grid and store checkpoint, but every seam reads `not published` because no before/after pair exists (`history-desk.tsx:380-470`).
- The Boundary verdicts card is prose that says tool commit, Night tick and reload publish no per-boundary verdict (`integrity-desk.tsx:286-325`); it offers no action.
- Fingerprints are either a full unlabelled hash or a truncated one, never a labelled short form with the full value one layer down.
- There is no rewrite probe, no tamper copy, no reload compare, no export and no empty state.

## Proposed UX

- **Commit Log** under Integrity (or Runs > Records): rows in commit order with sequence, type in words (`Posting` / `Event`), a display id, the day, a labelled short fingerprint and a `sealed` badge (icon + word).
- **Row detail**: the content as labelled fields, the full fingerprint copyable, the commit day and the append path that wrote it, plus one sentence: "A correction is a new row; this row is never edited."
- **Probe a rewrite** (labelled test): the dialog names the row and field and says "nothing will change; this runs on a practice copy". The result is a refusal receipt with the row id, the code and "row unchanged".
- **Tamper a copy**: pick one field, then show verification failure with the stored and recomputed fingerprints side by side.
- **Reload compare**: original versus reloaded rows, matching rows dimmed, mismatches highlighted with both values, and a match stamp when every row agrees.
- **Export evidence** for the season and a matching section in the run report.
- **Row picker** by sequence and day with the type in words, never a raw row id.
- **Empty state**: "No committed rows yet. Your first posting will open the log."
- Primary flow: see the log -> open a row -> probe a rewrite -> tamper a copy -> reload and compare -> export.

## Data and server needs

- A `CommitRowView` with type, row id, day, short and full fingerprint, and the append path; snapshot rows already exist (`protocol.ts:727-735`) but ledger and event rows need the same shape.
- A probe route that runs on a practice snapshot and returns `{ refused, code, rowId, unchanged, beforeHash, afterHash }`.
- A reload-compare route returning original and reloaded rows with per-row match marks.
- An export route and a run-report section.
- Mapping for `STATE_HASH_MISMATCH` and `ROW_HASH_MISMATCH` (`persisted-json.ts:15-29`) to player words instead of raw codes.

## Accessibility

- Fingerprints are monospace, grouped and copyable; the short form is labelled and the full value is one layer down.
- The log is a keyboard table: Enter opens a row, Escape returns focus to it.
- Sealed, refused and tampered states are icon + word, never colour alone.
- Reduced motion: no shake or flicker on refusal; sound is opt-in.
- Plain words - "cannot be changed" - before "immutable".
- 360 px: fingerprints wrap at separators and the log stacks to labelled rows with no horizontal overflow; Reload and Export are 44 px targets.
- The sealed badge's accessible name includes "sealed" and the sequence number, matching the visible content.

## Player mental model and learnability

- **Prerequisites:** the student knows a ledger is a record, not a draft.
- **Likely misconception:** a mistake can be edited later. The row detail says a correction is a new row.
- **First success:** a refused rewrite that leaves the row identical.
- **Teaching order:** see the log -> open a row -> probe a rewrite -> tamper a copy -> reload and compare.
- **Safe practice:** both probes run on a practice snapshot; the live log is never touched.

## Usability risks

- **A logged rejection is read as success** - prevention: the result says "refused" and the row stays identical; recovery: compare the row.
- **A tampered row is accepted** - prevention: both fingerprints are shown on mismatch; recovery: file the finding.
- **A correction is confused with an edit** - prevention: "correction is a new row" in the detail; recovery: append.
- **A sealed badge with no enforcement** - prevention: the probe demonstrates the refusal; recovery: report the log-only path.
- **A missing check read as passed** - prevention: "unavailable" is its own state; recovery: export the row and file it.
- **A disabled Reload with an invisible reason** - prevention: with no snapshot, the control says "no snapshot to compare"; recovery: save one.
- **The short fingerprint read as the full one** - prevention: the short form is labelled and the full value is one layer down; recovery: copy the full value.

## Emotional experience and pacing

- **Before:** skeptical - a seal can be paint.
- **During:** deliberate, almost forensic attention to one row.
- **After:** assured when the refusal holds and the reload matches.
- **Peak and ending:** the peak is the refused rewrite; the ending is a reload where every row matches.

## Juice and feedback moments

- **Row sealed** (level 1): a small seal glyph and the fingerprint; reduced motion: instant; sound: none.
- **Rewrite refused** (level 2): a firm amber card with the row id; reduced motion: static; sound: one low note, opt-in.
- **Reload matches all rows** (level 3): a match stamp over the compare table; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should the player append a correction from this desk, or only from the ledger?
- How much fingerprint detail is useful before it becomes noise?
- Should one tampered row block the whole run or only that row?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every committed ledger posting and event row is shown as sealed.
- [ ] A rewrite attempt is refused and the row is unchanged.
- [ ] An altered row fails verification with both fingerprints shown.
- [ ] A reload reproduces the committed rows exactly.
- [ ] A missing integrity check says "unavailable", never "passed".
- [ ] No raw row id, hash or JSON appears in the log's first layer; the short fingerprint is labelled and the full value is one layer down.
- [ ] A tampered copy fails verification with both fingerprints shown.
- [ ] The log works at 360 px with wrapped fingerprints and no horizontal overflow.
- [ ] A test names the immutability rule: a rewrite attempt leaves the row byte-identical and a reload reproduces it.

## Core dependencies (out of scope)

- Snapshot storage, row parsing and hashing are engine authority; the UI displays fingerprints and verdicts without recomputing them.
- The append path for events and postings belongs to the engine; the log can only show what was written.
- If a row has no published fingerprint, the log shows "unavailable" rather than a placeholder hash.
