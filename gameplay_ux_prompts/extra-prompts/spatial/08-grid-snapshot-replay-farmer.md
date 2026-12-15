# Grid-snapshot-replay farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md`. Focus: the Guided Farm experience of trusting a saved farm to come back exactly as it was.

## Player fantasy

You pause mid-season, save the farm, close everything, and come back later. The promise is simple and a little magical: the map you left is the map you get - same cells, same layers, same season fingerprint. If it is not, the game shows you the two versions instead of quietly moving on.

## Goals

- **Find the saved farm**: snapshot ids, checksums and a replay path are visible in the normal interface.
- **Snapshot honestly**: taking a checkpoint produces a checksummed record of the field's live grid world.
- **Restore in memory**: a restore returns byte-identical rasters and refuses a tampered checksum.
- **Encode deterministically**: dirty chunks are sorted and the delta payload is the same across replays.
- **Persist for real**: a real phase commit writes grid rows to storage, not only a test fixture.
- **Read the newest**: the persisted read returns the latest snapshot, verifies hashes and orders by field.
- **Replay the season**: stopping and replaying from the persisted record reproduces the final fingerprint of the uninterrupted run.
- **Leave evidence**: a season report that distinguishes an in-memory check from a persisted replay.

## Where it appears

- **Guided Farm:** the season menu's Checkpoints entry, the checkpoint card, the replay dialog, the post-replay comparison and the Season report's Replay evidence card.
- **Manual:** the checkpoint and replay forms plus the snapshot fields in the grid status read.
- **AI cockpit:** the job view shows snapshot ids, the replay call and the restored fingerprint.

## Core loop

1. **Notice** the checkpoint card with a snapshot id, a checksum and "Replay from here".
2. **Choose** a checkpoint, or take one now.
3. **Confirm** after the dialog explains what will be restored and that the current run is kept as a branch.
4. **See** replay progress, then the comparison: "restored map matches" with both fingerprints.
5. **Plan** the next step: continue from the replay, or return to the original run.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Take a checkpoint | Season menu > Checkpoints | - | A new snapshot with id and checksum |
| Inspect a snapshot | Checkpoint card | Snapshot | Day, field, layers, size and checksum |
| Verify the checksum | Snapshot card | - | A match or tampered state |
| Replay from a checkpoint | Checkpoint card > Replay | Checkpoint | A restored branch and a comparison |
| Compare restored and original | Replay result | - | Side-by-side fingerprints and cell counts |
| Delete a checkpoint | Checkpoint card > Delete | Confirm | The checkpoint is removed, the run stays |
| Choose a checkpoint | Checkpoints list | Snapshot | A table sorted newest first with day, field and checksum prefix; no free-text snapshot id |
| Confirm the replay | Replay dialog | Branch choice | "Keep the current run" is the default branch, with the restore summary beside it |

## Screens and panels

- **Checkpoint list:** date, day, field, id, checksum prefix and size, newest first.
- **Snapshot detail:** layers included, grid dimensions, phase and checksum.
- **Replay dialog:** what will be restored, the branch behavior and a warning that replay takes time.
- **Replay result:** side-by-side checksums, a "match" stamp and the number of cells compared.
- **Tampered state:** "This snapshot does not match its checksum" with a disabled replay action.
- **Empty state:** "No checkpoints yet. Finish a day to create one."

## Feedback and consequences

- **Before commitment:** "Replaying restores Day 120 exactly and creates a new branch. Your current run stays saved."
- **After commitment:** "Replay complete: 1,152 cells restored. Fingerprint matches."
- **Warnings:** a tampered checksum, an older snapshot, or a checkpoint from a different ruleset.
- **Never hide:** a mismatch, or the fact that only an in-memory round-trip was verified when a persisted replay is unavailable.
- **Deal before commitment:** the replay dialog shows the checkpoint's day, field, layers, checksum and verification level, plus "your current run stays as a branch", before Replay is enabled.
- **In-dialog receipt:** after replay the dialog keeps the comparison - both fingerprints, cells compared, "match" or "differs" - with "Return to original" and "Close".

## Progression and unlocks

- **New player:** an automatic daily checkpoint and a simple "replay this day".
- **Mid game:** manual checkpoints and the comparison view.
- **Later:** branch management and the persisted-replay evidence card.

## Failure and recovery

- "This checkpoint is damaged (checksum mismatch)." -> choose another checkpoint.
- "Replay could not restore the rasters." -> keep the original run and file a finding.
- "The restored farm differs from the original." -> show both fingerprints and never overwrite the original.
- "No persisted checkpoint is available for this season." -> say so honestly; offer the in-memory check instead.

## Workers and automation

Crew work orders replay with the checkpoint, and the replay result lists the restored work orders. Automation may checkpoint daily, but it never deletes the last good checkpoint and never replaces the original run with a replay.

## Accessibility and comfort

- Checkpoints are a table with text statuses, not a row of icons.
- Keyboard: move the list, open a checkpoint, confirm or cancel the replay.
- Checksums are copyable with a short prefix; the full value is available on demand.
- Reduced motion: replay progress is a determinate bar and the map updates at the end.
- "Checkpoint" is explained as "a saved copy of the farm" on first use.
- At 360 px the checkpoint table becomes stacked rows and the replay comparison stacks with no horizontal overflow; row actions are 44 px targets.
- Axe is clean on the checkpoint card and the replay dialog, and the "match" stamp's accessible name includes both fingerprint values.

## Player mental model and learnability

- **Prerequisites:** the student knows a saved copy can restore a game.
- **Likely misconception:** "A snapshot saves only the field picture." The correction is the snapshot detail: it lists the grid layers it contains.
- **First success:** replaying a checkpoint and seeing the same map.
- **Teaching order:** checkpoint, detail, replay, compare.
- **Safe practice:** a replay creates a branch and the original stays, so nothing is lost by trying.

## Usability risks

- **The player overwrites the original run** - prevention: replay forks by default with an explicit dialog; recovery: return to the original branch.
- **A damaged snapshot is replayed** - prevention: the checksum gate disables replay; recovery: pick another checkpoint.
- **Trust risk: "match" is shown after an in-memory-only restore** - prevention: the verification level is labelled; recovery: persisted replay evidence.
- **The player expects an exact restore but the ruleset changed** - prevention: the ruleset is shown in the detail; recovery: choose a matching checkpoint.
- **The progress bar is the only sign the replay is running** - prevention: a text status ("restoring chunk 12 of 40") beside the bar; recovery: Cancel keeps the original run.
- **Deleting a checkpoint removes the only copy of a day** - prevention: Delete names the day and cannot remove the last good checkpoint; recovery: an automatic checkpoint is taken before deletion.

## Emotional experience and pacing

- **Before:** caution about rewinding.
- **During:** watching the replay progress.
- **After:** relief when the map returns identical; concern when it does not.
- **Peak and ending:** the fingerprint match is the peak; the ending is a branch you can trust. Remove the fear of losing progress.

## Juice and feedback moments

- **Checkpoint taken** (level 1): the card stamps with a checksum; reduced motion: static; sound: a camera click, opt-in.
- **Replay matches** (level 3): the map reassembles and the two fingerprints merge; reduced motion: static match; sound: a warm completion.
- **Tamper detected** (level 2): the card turns amber with a broken seal; reduced motion: static; sound: a low alert.

## Open questions

- Should checkpoints be automatic, manual, or both?
- How many branches can a student manage before it gets confusing?
- Should a mismatch block replay or allow "replay anyway" with a warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A checkpoint shows its id, checksum and the layers it contains.
- [ ] A tampered snapshot is rejected before replay.
- [ ] Replay from a persisted checkpoint restores the same final fingerprint as the uninterrupted run, or is labelled unavailable.
- [ ] Replay never overwrites the original run.
- [ ] The comparison shows what was compared and at what verification level.
- [ ] Checkpoints are ordered and readable by field.
- [ ] Checkpoints are chosen from a sorted table with day, field, checksum prefix and verification level; no snapshot id is typed.
- [ ] The replay deal (day, layers, branch behaviour, verification level) is visible before Replay, and the result ends in a side-by-side receipt.
- [ ] No raw snapshot id, chunk key or storage row appears on the card; ids live in the detail disclosure with copy.
- [ ] At 360 px there is no horizontal overflow, row actions are 44 px, and axe is clean with the replay dialog open.
- [ ] A test names the behaviour: a tampered checksum disables Replay and the card says "does not match its checksum".

## Core dependencies (out of scope)

- Snapshot storage, the SQLite commit and replay are engine and persistence concerns.
- The checksum and the delta encoding are engine-owned.
- If a persisted replay is not available, the UI shows the in-memory verification only, clearly labelled.
