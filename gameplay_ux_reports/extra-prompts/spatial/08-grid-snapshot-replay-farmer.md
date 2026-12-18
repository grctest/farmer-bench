# Grid-snapshot-replay farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. The Grid telemetry board states plainly that "Snapshot layers and checkpoints need a run store attached; open get_grid_status for the persisted snapshot read" (`src/_astro/src/components/game/grid-telemetry.tsx:1064-1067`), and its layer buttons are display-only toggles that never change the farm (`1036-1041`). There is no checkpoint card, no replay dialog, no checksum verification action, no tamper state and no replay comparison. The season recap has no replay evidence row at all (`src/_astro/src/game/season-recap.ts:623-792`). The only related fact the UI does publish — a per-field checksum — is a live state value, not a saved-restore receipt (`src/_astro/src/components/game/grid-telemetry.tsx:447-451`). The prompt's magical promise, "the map you left is the map you get", has no player-facing surface.

## What the prompt asks for

- Snapshot ids, checksums and a replay path visible in the normal interface.
- A checkpoint producing a checksummed record of the field's live grid world.
- Restore returning byte-identical rasters and refusing a tampered checksum.
- Dirty chunks sorted and delta payload identical across replays.
- A real phase commit writing grid rows to storage, not only a test fixture.
- A persisted read returning the newest snapshot, verifying hashes and ordering by field.
- Stopping and replaying from a persisted record reproducing the uninterrupted run's final fingerprint.
- A season report distinguishing an in-memory check from a persisted replay.
- A checkpoint list sorted newest first with day, field, checksum prefix and size.
- A snapshot detail listing layers, grid dimensions, phase and checksum.
- A replay dialog stating what is restored and that the current run is kept as a branch.
- A post-replay comparison with both fingerprints and cells compared, and a receipt that stays in place.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Checkpoint list / snapshot ids | no | no | no | No checkpoint component exists; grid drawer says a run store is needed (`grid-telemetry.tsx:1064-1067`) |
| Checksum shown and copyable | partial | partial | no | `grid-telemetry.tsx:447-451`, `1042-1052` show short live/field checksums; no copy action |
| Snapshot detail with layers/dimensions | partial | no | no | Layer inventory and geometry exist separately (`grid-telemetry.tsx:463-485`, `961-1062`) but are not tied to a saved snapshot |
| Checksum verification / tamper state | no | no | no | No verify action anywhere; `src/_astro/src/game/verification-panel.ts:98-152` is field verification, not snapshot integrity |
| Replay dialog and branch choice | no | no | no | No replay control; `src/_astro/src/components/game/office-dialog.tsx:267` mounts only Field/other desks |
| Post-replay comparison | no | no | no | Compare view compares runs, not checkpoints (`src/_astro/src/islands/CompareScreen.tsx:136-149`) |
| Replay progress with text status | no | no | no | No replay operation exists in the frontend |
| Persisted versus in-memory label | no | no | no | The grid drawer only says the persisted read lives in `get_grid_status` (`grid-telemetry.tsx:1064-1067`) |
| Dirty chunk / closed chunk counts | partial | partial | no | `dirtyBefore` and `closedChunks` are shown in the Day close line (`grid-telemetry.tsx:707-714`), not as a replay delta list |
| Season replay evidence row | no | no | no | `src/_astro/src/game/season-recap.ts:623-792` has no replay row; unavailable rows are `not reported` (`11-23`) |
| Delete checkpoint with confirmation | no | no | no | No deletion control exists |
| Session/checkpoint persistence UI | partial | no | no | Session list shows resumable sessions (`src/_astro/src/components/common/session-list.tsx:52-60`), not grid checkpoints |
| Empty state | no | no | no | No checkpoint affordance to be empty |
| AI job view of snapshot/replay | no | no | no | AI components render job list and logs only (`src/_astro/src/components/ai/job-list.tsx`) |

## Gaps

- **The projection has no snapshot concept.** `src/_elysia/app/src/protocol.ts:4120-4173` publishes live grid telemetry, day-close receipts and application logs; no snapshot id, checksum record, delta payload or replay state is present.
- **The UI says so explicitly.** `grid-telemetry.tsx:1064-1067` defers the persisted snapshot read to an engine tool the player cannot see as a designed surface; layer buttons are display-only (`1036-1041`).
- **No verification action.** The verification panel is about field checks (`verification-panel.ts:5-6`, `98-152`), so a tampered checksum cannot be gated.
- **No branch model.** Sessions are opened and resumed (`session-list.tsx:14-68`), but there is no fork/branch choice, so "your current run stays saved" cannot be promised.
- **No replay evidence.** `season-recap.ts:623-792` covers Grid world, cache, checksums, LOD, Day close, Zone strips and layers; nothing distinguishes an in-memory round trip from a persisted replay.
- **Dirty chunks are a count, not a list.** `grid-telemetry.tsx:707-714` shows `dirtyBefore` minus `closedChunks`; there is no sorted chunk table with ids and layers for a replay detail.
- **Checksums are display-only.** `shortHash` is used for text (`grid-telemetry.tsx:450`, `1045`) with no copy shortcut or "copied" announcement.

## Proposed UX

- **Checkpoints entry:** add a "Checkpoints" item to the season menu (reuse the existing shell in `src/_astro/src/islands/GameScreen.tsx:829-840` for Shop/Records-style entry points) leading to a checkpoint table with day, field, id prefix, checksum prefix, size and verification level, newest first. Empty state: "No checkpoints yet. Finish a day to create one."
- **Checkpoint card / detail:** layers included, grid dimensions, phase and checksum, with a "Replay from here" action. Ids stay in a details disclosure with copy.
- **Verify action:** "Verify checksum" producing a match or "does not match its checksum" state; a tampered card disables Replay with the reason printed beside it, not only a red badge.
- **Replay dialog:** "Replaying restores Day 120 exactly and creates a new branch. Your current run stays saved." Show day, field, layers, checksum, verification level and branch default ("Keep the current run") before Replay is enabled.
- **Replay progress:** determinate bar plus text status ("restoring chunk 12 of 40"); Cancel keeps the original run. Reduced motion shows the final state in one step.
- **Post-replay receipt:** reuse `src/_astro/src/components/game/action-dialog.tsx:1061-1129` to keep both fingerprints, cells compared and "match"/"differs" in place, with "Return to original" and "Close".
- **Verification-level honesty:** if only an in-memory round trip was possible, the receipt says so and the season evidence row reads "in-memory check only"; never claim a persisted replay.
- **Evidence card:** add a Replay row to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Four checkpoint states:** a row is either `fresh` (verified, newest), `older` (still restorable, with a day gap note), `unverified` (checksum not computed — replay disabled with the reason) or `tampered` (broken seal, replay disabled, "does not match its checksum"). Every state is a word plus an icon plus a colour, never colour alone; the words match what the receipt later says.
- **Take-checkpoint flow:** a single "Take a checkpoint" action with no destructive default; the card appears in the list with its day and layers and the line "Saved as a copy — your run keeps going". A daily automatic checkpoint is shown as such ("automatic, day 120") so it is not mistaken for a player-made one.
- **Delete flow:** Delete names the day and the layers it will remove, refuses the last good checkpoint with a visible reason, and takes an automatic checkpoint before removal; the confirmation names what is kept, not only what is lost.
- **Branch management:** after replay, both the original and the restored branch are listed with their day and checksum prefix; switching between them is a labelled action, and the active branch is highlighted in the header and in both Compare columns.
- **AI cockpit:** job detail shows snapshot id, replay call and restored fingerprint, read-only and level 0-1. No celebration for a successful replay in this mode.

## Data and server needs

- Publish a bounded checkpoint projection: id, day, field, layers, dimensions, checksum, size, verification level (`in-memory` vs `persisted`) and a tamper state.
- Publish a replay operation with a branch result and a post-replay comparison (both fingerprints, cells compared, verdict). Today no route serves this (`grid-telemetry.tsx:1064-1067`).
- Publish sorted dirty-chunk rows (id, layer, change count) for a delayed-day detail; today only counts are projected (`protocol.ts:4154-4156`).
- Publish whether a real phase commit wrote grid rows to storage, so the UI can distinguish a fixture from a persisted replay.
- Publish a delete operation that refuses to remove the last good checkpoint.
- No personal data is involved; ids and full checksums live in a details disclosure with copy.

## Accessibility

- Checkpoints are a table with text statuses, not a row of icons; the existing zone table is the pattern (`field-desk.tsx:754-857`).
- Keyboard moves the list, opens a card and confirms or cancels replay; focus returns to the Checkpoints entry on close.
- Checksums are copyable with a short prefix; the full value is available on demand and copy announces "copied".
- Reduced motion: replay progress is a determinate bar and the map updates at the end; existing CSS is at `src/_astro/src/styles/global.css:216-235`.
- "Checkpoint" is explained as "a saved copy of the farm" on first use; link from the empty state.
- At 360 px the table becomes stacked rows and the comparison stacks without horizontal overflow; row actions are 44 px targets.
- Axe-clean on the checkpoint card and replay dialog; the "match" stamp's accessible name includes both fingerprint values, not just a checkmark.

## Player mental model and learnability

- **Prerequisites:** the student knows a saved copy can restore a game.
- **Likely misconception:** "A snapshot saves only the field picture." The detail lists the grid layers it contains.
- **First success:** replaying a checkpoint and seeing the same map with both fingerprints matching.
- **Teaching order:** checkpoint, detail, replay, compare, return to original.
- **Safe practice:** a replay forks by default and the original stays, so nothing is lost by trying.

## Usability risks

- **The player overwrites the original run** - prevention: replay forks by default with an explicit dialog; recovery: return to the original branch.
- **A damaged snapshot is replayed** - prevention: checksum gate disables Replay with a visible reason; recovery: pick another checkpoint.
- **Trust risk: "match" shown after an in-memory-only restore** - prevention: verification level labelled; recovery: persisted replay evidence row.
- **The player expects an exact restore but the ruleset changed** - prevention: ruleset shown in the detail; recovery: choose a matching checkpoint.
- **The progress bar is the only sign of activity** - prevention: text status beside the bar; recovery: Cancel keeps the original run.
- **Deleting a checkpoint removes the only copy of a day** - prevention: name the day and refuse to remove the last good checkpoint; recovery: an automatic checkpoint is taken before deletion.

## Emotional experience and pacing

- **Before:** caution about rewinding.
- **During:** watching replay progress; this is an instrument surface, not a delight surface.
- **After:** relief when the map returns identical; concern when it does not.
- **Peak and ending:** the fingerprint match is the peak; the ending is a branch you can trust. Remove the fear of losing progress.

## Juice and feedback moments

- **Checkpoint taken** (level 1): the card stamps with a checksum; reduced motion: static; sound: a camera click, opt-in.
- **Replay matches** (level 3): the map reassembles and the two fingerprints merge; reduced motion: static match; sound: a warm completion, opt-in. Earned and skippable.
- **Tamper detected** (level 2): the card turns amber with a broken seal; reduced motion: static; sound: a low alert, opt-in.

## Open questions

- Should checkpoints be automatic, manual, or both, and how many can a student manage?
- Should a mismatch block replay or allow "replay anyway" with a warning?
- Will a run store ever be attached, or should the UI show "persisted replay unavailable" indefinitely?
- Is a branch a player-facing save or an evidence-side concept?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A checkpoint shows its id, checksum and the layers it contains.
- [ ] A tampered snapshot is rejected before replay.
- [ ] Replay from a persisted checkpoint restores the same final fingerprint, or is labelled unavailable.
- [ ] Replay never overwrites the original run.
- [ ] The comparison shows what was compared and at what verification level.
- [ ] Checkpoints are ordered and readable by field.
- [ ] Checkpoints are chosen from a sorted table with day, field, checksum prefix and verification level; no id is typed.
- [ ] The replay deal is visible before Replay, and the result ends in a side-by-side receipt.
- [ ] No raw snapshot id, chunk key or storage row appears on the card; ids live in the detail disclosure with copy.
- [ ] At 360 px there is no horizontal overflow, row actions are 44 px and axe is clean with the replay dialog open.
- [ ] A test names the behaviour: a tampered checksum disables Replay and the card says "does not match its checksum".

## Core dependencies (out of scope)

- Snapshot storage, the SQLite commit, the checksum, delta encoding and replay are engine and persistence concerns; the UI only displays published records.
- The run store attachment is a server capability; without it the UI shows an explicit unavailable state, not a simulated checkpoint.
- If a persisted replay is not available, the UI shows the in-memory verification only, clearly labelled.
