# Post-commit immutability farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/06-postcommit-immutability-farmer.md`. Focus: the Guided Farm / evidence-view experience of committed ledger postings and events staying unrewritable.

## Player fantasy

You are the operator who wants the past to stay past. Once a posting or event is committed, it is a stone in the wall: you can read it, replay it, and append beside it - but you can never quietly edit it. You want to try to break that and be refused.

## Goals

- **See the sealed log:** every committed row with its id, day and integrity metadata.
- **Cover both kinds:** events and ledger postings go through the same append-only path.
- **Refuse rewrites:** an attempt to alter a committed row is rejected, not merely logged.
- **Show tampering:** an altered row fails verification on read, with both fingerprints.
- **Reproduce on reload:** a reload returns the original rows exactly.
- **Prove a season:** a seeded year shows no in-place update, or names the row that changed.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Commit Log, the row detail, the reload compare, and the run report's integrity section.
- **Manual:** the read-only commit log table - brief.
- **AI cockpit:** the job view's rejected mutation rows with the row id and code - brief.

## Core loop

1. **Notice** the commit log: rows in order, each with type, id, day, a short fingerprint and a "sealed" badge.
2. **Choose** a row and open it: content, commit day, and the append path that wrote it.
3. **Confirm** a labelled mutation probe on a practice snapshot: "This will attempt to rewrite row #412."
4. **See** the refusal: "Row #412 is sealed. Nothing changed." - with the row byte-identical.
5. **Plan** next: reload the snapshot and compare row by row, or export the evidence.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Commit Log | Integrity desk > Commit Log | - | Sealed rows in commit order |
| Inspect a row | Log > row | Row | Content, day, fingerprint and append path |
| Probe a rewrite | Row > Probe (labelled test) | Row | Refusal with a code; row unchanged |
| Probe tampering | Row > Tamper copy (labelled test) | One field | Verification failure with both fingerprints |
| Reload and compare | Log > Reload | Snapshot | Original and reloaded rows with match marks |
| Export evidence | Log > Export | Season | Row-by-row integrity report |
| Choose a row | Commit log table | Row | Picker by sequence and day with the type in words, never a raw row id |
| Choose a field to tamper | Tamper copy dialog | Field | Picker of the row's fields, one at a time, on a practice copy |

## Screens and panels

- **Commit log table:** sequence, type (posting or event), id, day, short fingerprint, sealed badge.
- **Row detail:** the full content, the fingerprint, and a note that the only correction is a new row.
- **Probe result:** refused or accepted; an accepted rewrite is a red finding.
- **Reload compare:** original versus reloaded, matching rows dimmed, mismatches highlighted with both values.
- **Empty state:** "No committed rows yet. Your first posting will open the log."

## Feedback and consequences

- **Before commitment:** the probe dialog names the row and says "nothing will change".
- **After commitment:** the refusal appears in the journal with the row id and code; the log is unchanged.
- **Warnings:** a row that was updated in place is a red card, not a toast.
- **Never hide:** a log-only acceptance, a tampered row accepted, or a reload that differs.
- **Deal visible before commitment:** the probe dialog names the row, the field and states "nothing will change; this runs on a practice copy" before running.
- **In-dialog receipt:** the refusal keeps a receipt with the row id, the code and "row unchanged"; tampering shows both fingerprints; the reload compare keeps a match stamp or the mismatch list until dismissed.

## Progression and unlocks

- **New player:** the sealed badge on the first posting.
- **Mid game:** row detail and the reload compare after the first Night batch.
- **Later:** the labelled probes after one clean season.

## Failure and recovery

- "Row #412 is sealed and cannot be rewritten." -> read it, or append a correction.
- "Reloaded row #412 differs from the committed row." -> that is a finding; keep both copies.
- "The integrity check is unavailable for this row." -> shown as "unavailable", never "passed".
- Corrections are new rows; the original is never edited.

## Workers and automation

None directly. The Night batch appends rows like any other actor, and its rows are sealed in the same log.

## Accessibility and comfort

- Fingerprints are monospace, grouped and copyable; a short form is shown first with the full value one layer down.
- The log is a keyboard table; Enter opens a row, Escape returns to it.
- Sealed, refused and tampered states are icon + word, never colour alone.
- Reduced motion: no shake or flicker on refusal; sound is opt-in.
- Plain words - "cannot be changed" - before "immutable".
- 360 px: fingerprints wrap at separators and the log stacks to labelled rows with no horizontal overflow; Reload and Export are 44 px targets.
- Axe reports no serious/critical violations, and the sealed badge's accessible name includes "sealed" and the sequence number, matching the visible content.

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
- **Trust risk:** a sealed badge with no enforcement - prevention: the probe demonstrates refusal; recovery: report the log-only path.
- **A missing check read as passed** - prevention: "unavailable" is its own state; recovery: export the row and file it.
- **A disabled Reload with an invisible reason** - prevention: with no snapshot, the control says "no snapshot to compare"; recovery: save one.
- **An estimate dressed as settled: the short fingerprint read as the full one** - prevention: the short form is labelled and the full value is one layer down; recovery: copy the full value.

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

- Should the player be able to append a correction from this desk, or only from the ledger?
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
- [ ] Every committed row shows the sealed badge, and a probe rewrite is refused with the row unchanged.
- [ ] A tampered copy fails verification with both fingerprints shown.
- [ ] The log works at 360 px with wrapped fingerprints and no horizontal overflow.
- [ ] A test names the immutability rule: a rewrite attempt leaves the row byte-identical and a reload reproduces it.

## Core dependencies (out of scope)

- Snapshot storage, row parsing and hashing are engine authority; the UI displays fingerprints and verdicts without recomputing them.
- The append path for events and postings belongs to the engine; the log can only show what was written.
- If a row has no published fingerprint, the log shows "unavailable" rather than a placeholder hash.
