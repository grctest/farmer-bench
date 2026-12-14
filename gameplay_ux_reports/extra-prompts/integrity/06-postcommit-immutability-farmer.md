# Post-commit immutability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/06-postcommit-immutability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store already enforces append-only ledger and event rows with stored row hashes and refuses in-place changes (`snapshot-storage.ts:166-247`), and the run page shows a manifest state hash and a read-only verify button (`RunDetail.tsx:181-205`, `:276`), but there is no commit log, sealed badge, row detail, probe or reload compare.

## What the prompt asks for

- A sealed log of every committed row with its id, day and integrity metadata.
- Both events and ledger postings going through the same append-only path.
- An attempt to alter a committed row that is rejected, not merely logged.
- A tampered row failing verification on read, with both fingerprints.
- A reload returning the original rows exactly.
- A seeded year showing no in-place update, or naming the row that changed.
- Row detail explaining that the only correction is a new row.
- "Unavailable" for a missing integrity check, never "passed".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sealed commit log with id/day/fingerprint | no | no | no | No commit-log component; records deliberately skip `ledger` and `events` (`records.ts:17-30`) |
| Same path for events and postings | no | no | no | The store persists both in one function (`snapshot-storage.ts:145-229`); no UI says so |
| Rewrite attempt refused | no | no | no | No probe action; the refusal is engine-only (`snapshot-storage.ts:196-199`, `:215-218`) |
| Tamper detected with both fingerprints | no | no | no | `parseHashedRow` throws `ROW_HASH_MISMATCH` on read (`snapshot-storage.ts:233-247`); no UI shows it |
| Reload compare | no | no | no | No reload-compare component or route |
| Seeded evidence | no | no | no | No audit action or export |
| Row counts visible | partial | no | partial | The replay frame card shows "N ledger rows" and "N events" (`RunDetail.tsx:429-432`) |
| Frame hash visible | partial | no | partial | Each replay frame badge shows `stateHash` (`RunDetail.tsx:331-339`); the manifest hash is a row (`:276`) |
| Row-level verify | no | no | no | `VerifyRunView.checks` has manifest, archive and stateHash only (`protocol.ts:383-391`) |
| "Unavailable" integrity state | no | no | no | No row-integrity surface exists to carry it |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The store's append-only contract is real: `persistLedgerAndEvents` inserts with `ON CONFLICT ... DO NOTHING`, re-reads, and throws `ledger posting <id> changed after commit` or `event <id> changed after commit` when the payload or row hash differs (`snapshot-storage.ts:184-218`).
- On read, `parseHashedRow` recomputes the canonical hash and raises `PersistedDataError('ROW_HASH_MISMATCH')` when the stored digest does not match (`snapshot-storage.ts:233-247`); the `row_hash` columns arrive in migration v10 (`migrations.ts:197-198`).
- The player-facing evidence view stops at counts: the replay panel prints ledger and event lengths for one inspected frame (`RunDetail.tsx:429-432`) and dumps the observation as raw JSON in a `<pre>` (`RunDetail.tsx:433-441`).
- `VerifyRunView` checks manifest, archive and stateHash only (`protocol.ts:383-391`, `runs.ts:575-582`); it does not verify ledger or event row hashes, so the Verify button cannot detect a tampered row.
- There is no commit-log table, row detail, sealed badge, probe dialog, reload compare or export anywhere in `src/_astro/src`.
- `ReplayStateView` already carries `ledger` and `events` arrays (`protocol.ts:203-214`), so the missing log is primarily a frontend gap.
- The journal is localStorage and keeps the last 100 entries (`language.ts:78`, `:120-147`), so it is neither sealed nor a substitute for a commit log.
- The inbox is an in-memory array capped at 50 entries (`manager.ts:874-884`) written to `inbox.json` at finalize (`manager.ts:1021-1022`); it is not an append-only evidence log either.
- No row-level verdict is projected into `TurnContext` (`protocol.ts:1191-1254`), so even the counts come from a separate replay route.

## Proposed UX

- **Commit Log card** in the Integrity desk: a table of sequence, type (posting or event), id, day, short fingerprint and a sealed badge. The header reads "Append-only - 1,204 rows sealed" with the last commit day.
- **Row detail** drawer: the full canonical content, the fingerprint with a copy button, the commit day and the append path that wrote it, and the sentence "A correction is a new row; this row cannot be edited."
- **Rewrite probe** (labelled test): "This will attempt to rewrite row #412." On confirm, a refusal card: "Row #412 is sealed. Nothing changed." with the fingerprint before and after, identical.
- **Tamper copy probe** (labelled test): alters one field in an in-memory copy, then verifies; the result shows both fingerprints and the field that differs. An accepted tamper is a red finding.
- **Reload compare**: original versus reloaded rows, matching rows dimmed, mismatches highlighted with both values and the row id.
- **Evidence export**: a row-by-row report with type, id, day, fingerprint and verdict; JSON behind a disclosure.
- **Primary flow:** open the log → select a row → read its detail → run the rewrite probe → see the refusal → reload and compare → export.
- **Mode labels:** the log header carries the autonomy label (`Human`, `AI-assisted`, `AI`) so a player knows which actor appended the row.
- **Empty state**: "No committed rows yet. Your first posting will open the log."

## Data and server needs

- `ReplayStateView` already returns ledger and events per frame (`protocol.ts:203-214`); a dedicated route is needed to page the full log with row hashes rather than one frame at a time.
- A `CommitRowView` in `protocol.ts`: `{ seq, type: 'posting' | 'event', id, day, shortHash, fullHash, sealed, verified: boolean | null }`.
- The store's event reader returns payloads and hashes (`run-store.ts:866-899`); the replay route drops the hashes.
- A verify endpoint for row hashes: `VerifyRunView` would need `ledgerRows` and `eventRows` check fields, or a separate `/verify/rows` response.
- Probes must run on a practice run; a server-side probe hook is required before the UI can offer "attempt a rewrite" without risk.
- A reload compare needs the committed row set and the reloaded row set from the same run; both exist in the store, but no route exposes them together.
- Row hashes and ids are not seeds, so `redactSeeds` (`observation.ts:72-90`) leaves them intact.

## Accessibility

- Fingerprints are monospace, grouped and copyable; a short form is shown first with the full value one layer down.
- The log is a keyboard table: Enter opens a row, Escape returns to it, and the probe buttons are reachable from the row.
- Sealed, refused and tampered states are icon + word, never colour alone.
- The reload compare marks matches with the word "match" and mismatches with "differs", not colour only.
- Reduced motion: no shake or flicker on refusal; the refusal card is static.
- Sound is opt-in and never the only signal.
- The probe dialog states in text that it runs on a practice copy, so the destructive-sounding action is safe for screen-reader and keyboard users alike.

## Player mental model and learnability

- **Prerequisites:** the student knows a ledger is a record, not a draft.
- **Likely misconception:** a mistake can be edited later. The row detail says a correction is a new row, and the probe shows the refusal.
- **First success:** a refused rewrite that leaves the row identical.
- **Teaching order:** see the log → open a row → probe a rewrite → tamper a copy → reload and compare.
- **Safe practice:** both probes run on a practice run (`PlayScreen.tsx:400-403`); the live log is never touched.

## Usability risks

- **A logged rejection is read as success** - prevention: the result says "refused" and shows the row identical; recovery: compare the row before and after.
- **A tampered row is accepted** - prevention: both fingerprints are shown on mismatch; recovery: file the finding.
- **A correction is confused with an edit** - prevention: "correction is a new row" in the detail and beside every correction action; recovery: append.
- **Trust risk: a sealed badge with no enforcement** - prevention: the probe demonstrates the refusal; recovery: report a log-only path.

## Emotional experience and pacing

- **Before:** skeptical - a seal can be paint.
- **During:** deliberate, almost forensic attention to one row.
- **After:** assured when the refusal holds and the reload matches.
- **Peak and ending:** the peak is the refused rewrite; the ending is a reload where every row matches. Remove the suspicion that history can be quietly rewritten.

## Juice and feedback moments

- **Row sealed** (level 1): a small seal glyph and the fingerprint appear with the row; reduced motion: instant; sound: none.
- **Rewrite refused** (level 2): a firm amber card with the row id; reduced motion: static; sound: one low note, opt-in.
- **Reload matches all rows** (level 3, milestone): a match stamp over the compare table; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should the player be able to append a correction from this desk, or only from the ledger?
- How much fingerprint detail is useful before it becomes noise?
- Should one tampered row block the whole run or only that row?
- Is the commit log a student surface at all, or an operator-only evidence view?
- Should the Verify button include row hashes, or stay a manifest/archive check?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every committed ledger posting and event row is shown as sealed.
- [ ] A rewrite attempt is refused and the row is unchanged.
- [ ] An altered row fails verification with both fingerprints shown.
- [ ] A reload reproduces the committed rows exactly.
- [ ] A missing integrity check says "unavailable", never "passed".

## Core dependencies (out of scope)

- Snapshot storage, row parsing and hashing are engine authority (`persistence/snapshot-storage.ts`, `core/canonical.ts`); the UI displays fingerprints and verdicts without recomputing them.
- The append path for events and postings belongs to the engine; the log can only show what was written.
- If a row has no published fingerprint, the log shows "unavailable" rather than a placeholder hash.
- A safe rewrite/tamper probe needs a practice snapshot and an engine hook; it cannot be done from the live store.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The store's append-only contract is real: `persistLedgerAndEvents` inserts with `ON CONFLICT ... DO NOTHING`, re-reads, and throws `ledger posting <id> changed after commit` or `event <id> changed after commit` when the payload or row hash differs (`snapshot-storage.ts:184-218`).
  - On read, `parseHashedRow` recomputes the canonical hash and raises `PersistedDataError('ROW_HASH_MISMATCH')` when the stored digest does not match (`snapshot-storage.ts:233-247`); the `row_hash` columns arrive in migration v10 (`migrations.ts:197-198`).
  - The player-facing evidence view stops at counts: the replay panel prints ledger and event lengths for one inspected frame (`RunDetail.tsx:429-432`) and dumps the observation as raw JSON in a `<pre>` (`RunDetail.tsx:433-441`).
  - `VerifyRunView` checks manifest, archive and stateHash only (`protocol.ts:383-391`, `runs.ts:575-582`); it does not verify ledger or event row hashes, so the Verify button cannot detect a tampered row.
  - There is no commit-log table, row detail, sealed badge, probe dialog, reload compare or export anywhere in `src/_astro/src`.
  - `ReplayStateView` already carries `ledger` and `events` arrays (`protocol.ts:203-214`), so the missing log is primarily a frontend gap.
  - The journal is localStorage and keeps the last 100 entries (`language.ts:78`, `:120-147`), so it is neither sealed nor a substitute for a commit log.
  - The inbox is an in-memory array capped at 50 entries (`manager.ts:874-884`) written to `inbox.json` at finalize (`manager.ts:1021-1022`); it is not an append-only evidence log either.
  - No row-level verdict is projected into `TurnContext` (`protocol.ts:1191-1254`), so even the counts come from a separate replay route.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
