# Field-delta-codec farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md`. Focus: the Guided Farm experience of trusting that a replay reads the same saved record the farm wrote.

## Player fantasy

You save the farm mid-season and later ask it to replay. Under the hood there are two ways to pack "only what changed" - one used by the real save path, one used by a benchmark - and you want the record in front of you to say which one wrote this checkpoint. If they ever disagree, the replay should stop and show you both, not guess.

## Goals

- **See the record**: snapshot ids, checksums and a replay path are visible before the player acts.
- **Mark the right chunks**: a tick marks the correct grid chunks dirty for each layer.
- **Encode live**: the live codec packs sorted dirty chunks with per-chunk lengths and a deterministic payload.
- **Decode safely**: replay restores a byte-identical raster without mutating the base and rejects a geometry mismatch.
- **Persist the field delta**: the caller that writes grid records carries the field-level delta, not the bench delta.
- **Label the bench codec**: the snapshot-delta module is shown as a bench helper, not the persistence path.
- **Replay the season**: stopping and replaying from the persisted record reproduces the rasters and final fingerprint of the uninterrupted run.
- **Leave evidence**: a season report that says whether the persisted codec actually round-tripped.

## Where it appears

- **Guided Farm:** the checkpoint detail's Delta record card, the replay dialog, the codec mismatch banner and the Season report's Replay codec evidence card.
- **Manual:** the snapshot fields in the grid status read and the checkpoint form.
- **AI cockpit:** the job view shows the codec name and version, chunk ids and checksums.

## Core loop

1. **Notice** the checkpoint detail with its codec name and checksum.
2. **Choose** Replay.
3. **Confirm** after the dialog shows the codec and what will be restored.
4. **See** the replay verify chunks one by one and the final fingerprint match.
5. **Plan** the next step: keep the checkpoint, or delete it once a newer one exists.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the delta record | Checkpoint detail | Checkpoint | Codec name, chunk count, bytes and checksum |
| Inspect dirty chunks | Delta record | - | Chunk ids, layers and lengths in sorted order |
| Replay from the checkpoint | Checkpoint card > Replay | Checkpoint | A restored branch and a verification receipt |
| Compare codec versions | Delta record | Two records | Side-by-side codec names and checksums |
| Report a mismatch | Mismatch banner | Note | A pinned finding with both records |
| Open Replay codec evidence | Season report > Replay codec evidence | Season | Pass, fail or unavailable per guarantee |

## Screens and panels

- **Delta record card:** codec name and version, base snapshot, chunk count, byte size and checksum.
- **Chunk list:** chunk id, layer, length and a "sorted" marker.
- **Replay dialog:** the codec, the target day and a "creates a new branch" note.
- **Mismatch banner:** "This checkpoint was written with a different codec (bench). Replay may not restore exactly." with Inspect and Do not replay.
- **Restore result:** chunks restored out of total, the geometry check and the fingerprint comparison.
- **Evidence card:** dirty chunks, encode, decode, persistence caller, bench separation and replay rows.

## Feedback and consequences

- **Before commitment:** "Replay will decode 48 chunks from the field delta record."
- **After commitment:** "48/48 chunks restored. Fingerprint matches."
- **Warnings:** a geometry mismatch, a missing base snapshot, or a codec that is older than the current one.
- **Never hide:** a codec mismatch or a zero-length chunk; both block or annotate the replay.

## Progression and unlocks

- **New player:** an automatic checkpoint with a simple replay.
- **Mid game:** the delta record detail.
- **Later:** codec comparison and the evidence card.

## Failure and recovery

- "This delta was written by an older codec." -> offer Inspect, not a silent replay.
- "Chunk 12 has a geometry mismatch." -> abort the restore and keep the original.
- "The restored fingerprint differs." -> file a finding with both values.
- "No delta record for this checkpoint." -> show unavailable and offer a fresh checkpoint.

## Workers and automation

Crew work orders are part of the restored state, and the replay receipt lists them. Automation may checkpoint after each day, but it never replays over the original run and never suppresses a codec mismatch.

## Accessibility and comfort

- Chunk ids are a copyable table, and the codec version is plain text.
- Mismatch uses an icon and a word, not only amber.
- Keyboard: open the record, move the chunk list, start or cancel the replay.
- Reduced motion: no chunk animation; the list updates in place.
- "Delta" is explained as "only what changed" on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows a save can store only the changes.
- **Likely misconception:** "Any replay codec gives the same result." The correction is the codec name on the record and the mismatch banner.
- **First success:** replaying a checkpoint and seeing every chunk restored.
- **Teaching order:** checkpoint, delta record, replay, mismatch.
- **Safe practice:** replay branches, so the original stays intact.

## Usability risks

- **Replay silently uses the wrong codec** - prevention: the codec is named in the dialog and the receipt; recovery: inspect or abort.
- **A missing chunk is treated as unchanged** - prevention: the chunk count and full list; recovery: abort the restore.
- **Trust risk: a match stamp after a partial restore** - prevention: "48/48" is shown, not just "match"; recovery: file a finding.
- **The last checkpoint is deleted** - prevention: a confirmation that keeps the newest checkpoint; recovery: the dialog explains there is nothing to restore from.

## Emotional experience and pacing

- **Before:** trust in the checkpoint.
- **During:** watching the chunks restore.
- **After:** confidence when the counts match; concern on a mismatch.
- **Peak and ending:** the 48/48 with a fingerprint match is the peak; the ending is a clean branch. Remove silent failure.

## Juice and feedback moments

- **Delta record opens** (level 1): chunk rows sort into order; reduced motion: instant; sound: none.
- **Chunks replay** (level 2): rows tick off; reduced motion: static; sound: soft ticks.
- **Codec mismatch** (level 2): an amber banner shows both versions; reduced motion: static; sound: a low alert.
- **Replay matches** (level 3): the fingerprints merge; reduced motion: static; sound: a warm completion.

## Open questions

- Should students ever see chunk ids?
- What should happen when a checkpoint uses an older codec?
- Is a branch model the right way to replay?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The checkpoint detail names the codec used and the chunk count.
- [ ] Replay decodes the same codec that persistence wrote.
- [ ] A geometry mismatch or missing chunk aborts the restore and keeps the original.
- [ ] The restore receipt reports chunks restored out of total.
- [ ] A bench-only codec is labelled as not used for replay.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- The delta codec, chunk layout and checksum are engine-owned.
- Persistence chooses the codec; the UI only displays it.
- Older codecs may be unsupported, and the UI must say so rather than attempt a guess.
