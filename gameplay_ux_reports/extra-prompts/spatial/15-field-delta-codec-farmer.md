# Field delta codec - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - persistence really writes per-layer `grid-chunk-delta-v1` records (base rasters plus sorted chunk slices with explicit per-chunk lengths) and hashes each record on read (`grid-snapshots.ts:39-114`, `grid-tick.ts:1994-2121`), replay rebuilds them into a fresh world and verifies `checksumV2` after the delta overlay (`grid-snapshots.ts:223-267`, `grid-tick.ts:2116-2148`), and the CLI prints `resumedMatches` (`replay.ts:344-380`); but no dashboard surface names a codec or reports a chunk count - the season report says codec verification is not published (`season-recap.ts:754-757`), the snapshot drawer shows only day/phase/tick/state hash with the Grid seam "not published" (`history-desk.tsx:437-438`, `:442-509`), and the only chunk-level view is the raw `get_grid_status` tool (`registry/grid.ts:231-241`).

## What the prompt asks for

- **See the record:** snapshot ids, checksums and a replay path are visible before the player acts.
- **Mark the right chunks:** a tick marks the correct grid chunks dirty for each layer.
- **Encode live:** the live codec packs sorted dirty chunks with per-chunk lengths and a deterministic payload.
- **Decode safely:** replay restores a byte-identical raster without mutating the base and rejects a geometry mismatch.
- **Persist the field delta:** the caller that writes grid records carries the field-level delta, not the bench delta.
- **Label the bench codec:** the snapshot-delta module is shown as a bench helper, not the persistence path.
- **Replay the season:** stopping and replaying from the persisted record reproduces the rasters and final fingerprint of the uninterrupted run.
- **Leave evidence:** a season report that says whether the persisted codec actually round-tripped.
- Surfaces: checkpoint detail's Delta record card, the replay dialog, the codec mismatch banner and the Season report's Replay codec evidence card; Manual gets the snapshot fields in the grid status read and checkpoint form; the AI cockpit's job view shows codec name and version, chunk ids and checksums.
- Controls: replay names the checkpoint by day and codec; the chunk list is read-only and sorted; the target day defaults to the checkpoint day and is bounded; chunk lengths are shown in bytes with a total.
- Feedback: "Replay will decode 48 chunks from the field delta record" before, "48/48 chunks restored. Fingerprint matches." after; a mismatch, a missing base snapshot or an older codec warns; a zero-length chunk blocks or annotates.
- Failure states: an older codec offers Inspect, a geometry mismatch aborts and keeps the original, a fingerprint difference files a finding, and no delta record shows unavailable with a fresh-checkpoint offer.
- Accessibility: copyable chunk table, plain-text codec version, mismatch as icon plus word, keyboard through the list and replay, reduced motion, "delta" explained on first use, 360 px chunk rows without sideways scroll.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the delta record (codec, base, count, bytes, checksum) | no | no | no | Snapshot rows carry day, phase, tick and state hash only (`history-desk.tsx:472-499`); `RunIntegrityView` has no grid or codec field (`protocol.ts:786-804`) |
| Dirty chunks per layer | partial | partial | no | Engine dirty bits drive encoding (`grid-tick.ts:2065-2082`); `get_grid_status` returns `snapshotLayers` with `dirtyChunkIds` and a delta checksum (`registry/grid.ts:168-186`, `:231-241`) |
| Live encode is sorted and length-explicit | no | no | no | Engine only: sorted grid chunks with `chunkLens` authoritative on restore (`grid-tick.ts:2014-2063`); no UI reads it |
| Decode restores byte-identical, base untouched | no | no | no | Engine only: `decodeFieldDelta` copies the base and throws on length or geometry mismatch (`grid-tick.ts:2116-2148`); the CLI verifies (`grid-snapshots.ts:253-256`) |
| Persist the field delta | no | no | no | `persistGridSnapshots` writes `grid-chunk-delta-v1` per layer (`grid-snapshots.ts:39-83`); nothing in the dashboard shows the persisted kind |
| Bench codec labelled | no | no | no | Neither codec is named in the dashboard; `snapshot-delta.ts` is documented as worker-transfer deltas (`parallel/README.md:12`) |
| Replay reproduces rasters and fingerprint | partial | partial | no | CLI compares `resumedChecksum` with the replay checksum (`replay.ts:344-380`); the Replay tab shows state frames, a state hash and a state diff, not grid restore (`RunDetail.tsx:311-440`) |
| Replay codec evidence card | no | no | no | Explicit row: "Codec verification - No codec name, version or verification verdict is published to the dashboard" (`season-recap.ts:754-757`) |
| Chunk list | no | partial | no | Only the tool's dirty-chunk ids (`registry/grid.ts:231-241`); no lengths, no sorted marker |
| Replay dialog with codec, target day, branch note | no | no | no | The Replay tab is a frame slider with Inspect and Compute diff (`RunDetail.tsx:335-438`); branching is a practice header action (`history-desk.tsx:502-506`) |
| Codec mismatch banner | no | no | no | No component reads a codec kind |
| Restore receipt (n of total, fingerprint) | no | no | no | No restore surface in the client |
| Geometry mismatch abort | no | no | no | The engine throws `RangeError('delta chunk geometry mismatch')` (`grid-tick.ts:2139-2142`); no receipt reaches a player |
| Checkpoint form with snapshot fields | no | no | no | No checkpoint form exists in `src/_astro/src` |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No codec name anywhere.** The season report states it outright (`season-recap.ts:754-757`); the snapshot drawer and replay tab never mention `grid-chunk-delta-v1` or its inner `grid-delta-v1` payload.
- **The snapshot drawer has no grid rows.** It lists committed snapshots with a state hash (`history-desk.tsx:442-509`), and the Grid seam falls through to "not published" (`:437-438`); `RunIntegrityView` cannot carry a delta checksum even if the UI wanted one (`protocol.ts:786-804`).
- **The dashboard Replay tab is a frame viewer.** It pages state frames and diffs farm state (`RunDetail.tsx:311-440`, `runs.ts:463-538`); the raster rebuild with checksum comparison exists only in the CLI JSON (`replay.ts:344-380`, `grid-snapshots.ts:223-267`).
- **Chunk geometry lives in a tool.** `get_grid_status` is the only surface with dirty chunk ids and per-layer delta checksums (`registry/grid.ts:168-186`, `:231-241`); it is a raw action in the catalog, not a card with a sorted table and byte lengths.
- **The two codecs are nested, not parallel.** The persisted record is `grid-chunk-delta-v1` whose `delta` payload is `grid-delta-v1` (`grid-tick.ts:1994-2005`; a test asserts both kinds, `grid-tick-wiring.test.ts:439-440`). The prompt's "bench versus field" warning is really "inner shared payload versus field wrapper", and the UI must say which layer it is naming or the mismatch banner would be misleading.
- **No codec version or older-codec state.** The record kind is the only version marker (`grid-tick.ts:1905-1907`); there is no "older codec" badge or Inspect path.
- **A geometry mismatch is an exception, not a receipt.** `decodeFieldDelta` throws (`grid-tick.ts:2139-2142`); the CLI would fail the command, and a player sees nothing.
- **No branch identity or compare in the replay receipt.** Branching is a practice-only header action with no name (`history-desk.tsx:502-506`), so "48/48 restored - fingerprint matches" could not link to a branch.
- **No "delta" glossary entry.** The glossary has Layer, Day close, Zone strip and Headland (`glossary.ts:963-1002`) but not delta, codec, snapshot or replay.

## Proposed UX

- **Delta record card (History > Snapshots, per committed row):** a disclosure under the existing snapshot row with "Save codec: field chunk delta v1", the base snapshot id, layer count, chunk count, total bytes and a grouped checksum with Copy. One sentence: "A delta stores only the chunks that changed; everything else is restored from the base snapshot."
- **Chunk table:** one row per layer/chunk - chunk id, plain layer name, length in bytes, a "sorted" marker - with a total footer; read-only, keyboard-navigable and copyable. No payload bytes are ever shown.
- **Codec provenance row:** "Written by field persistence" for the wrapper, and "Inner payload: shared chunk codec (worker transfer only)" for the bench helper, so the two names are never conflated.
- **Replay dialog from a snapshot:** the checkpoint named by day and codec with its id in the detail, a target day defaulting to the checkpoint day and bounded to its range, and a note "creates a new branch - the original run stays intact". Confirm is the only commitment.
- **Restore receipt in place:** "48/48 chunks restored - fingerprint 4c1e… matches", the branch name, and a Compare action; the dialog stays open until dismissed.
- **Codec mismatch banner:** a live region with an icon and words - "This checkpoint was written with a different codec (inner shared payload). Replay may not restore exactly." - with Inspect and Do not replay. Replay stays visible but disabled with the reason under it when a mismatch is proven.
- **Evidence card in the season report:** rows for dirty chunks, encode, decode, persistence caller, bench separation and replay, each pass, fail or unavailable with one evidence line.
- **Primary flow:** open a snapshot -> read the delta record -> inspect chunks -> Replay -> read the deal -> confirm -> watch n of total -> read the fingerprint receipt -> compare or branch.

## Data and server needs

- Extend `RunCommitRowView` (`protocol.ts:761-768`) or add a `gridSnapshots` block to `RunIntegrityView` with snapshot id, codec kind, layer count, chunk count, byte total, per-layer delta checksum and base snapshot id; `gridSnapshotDeltaStats` and `gridSnapshotStatus` already compute the counts (`grid-snapshots.ts:204-221`, `:132-158`).
- Serve the CLI's `gridReplay` result - `restoredFields`, `checksum`, `resumedChecksum`, `resumedMatches` (`replay.ts:368-378`) - from a route, or compute it lazily with a preview since it replays a whole run into a fresh world (`grid-snapshots.ts:223-267`).
- Publish the codec id list from the engine rather than hardcoding strings in the UI; the record kinds live in `grid-tick.ts:1905-1907` and `snapshot-delta.ts:10-17`.
- Add a geometry-check outcome and base-snapshot presence per layer to the restore result; today both are exceptions inside `decodeFieldDelta` and `restoreFieldGrid` (`grid-tick.ts:1933-1984`, `:2116-2148`).
- Add a grid section to the frame diff (`FrameDiffView`, `runs.ts:511-518`) so Compare can say which chunks differ, not only which farm-state sections.
- Keep chunk ids and checksums in the redacted payload; they are not seed material, and no payload bytes should cross the wire.

## Accessibility

- Chunk ids are a copyable table with tabular figures, and the codec version is plain text, not an icon.
- A mismatch uses an icon and a word, never only amber; the banner is an `aria-live` region.
- Keyboard: open the record, move the chunk list, start or cancel the replay; focus returns to the snapshot row on close.
- Reduced motion: no chunk animation; the list updates in place and the receipt is static.
- "Delta" is explained on first use as "only what changed", and "codec" as "how the save packs those changes".
- At 360 px each chunk row collapses to "chunk 12 - moisture - 480 B" with its sorted marker, and the id table does not scroll sideways.
- Axe: the replay dialog's accessible name includes the codec and day it displays, and the mismatch banner is not the only place the state is written.

## Player mental model and learnability

- **Prerequisites:** the student knows a save can store only the changes and that a replay can rebuild a run.
- **Likely misconception:** "Any replay codec gives the same result." The correction is the codec name on the record and the mismatch banner.
- **First success:** replaying a checkpoint and seeing every chunk restored with a matching fingerprint.
- **Teaching order:** checkpoint -> delta record -> chunk list -> replay -> mismatch.
- **Safe practice:** replay branches, so the original stays intact.

## Usability risks

- **Replay silently uses the wrong codec** - prevention: the codec is named in the dialog and the receipt; recovery: inspect or abort.
- **A missing chunk is treated as unchanged** - prevention: the chunk count and the full sorted list with lengths; recovery: abort the restore.
- **Trust risk: a match stamp after a partial restore** - prevention: "48/48" is shown, never just "match"; recovery: file a finding with both fingerprints.
- **The last checkpoint is deleted** - prevention: a confirmation that keeps the newest checkpoint; recovery: the dialog explains there is nothing to restore from.
- **A disabled Replay with no reason** - prevention: on an older codec or a missing base snapshot the button stays visible with the reason under it; recovery: inspect or choose a newer checkpoint.
- **A partial restore looks complete** - prevention: the stamp is "n of total", a mismatch keeps the original branch selected; recovery: file a finding with both fingerprints.

## Emotional experience and pacing

- **Before:** trust in the checkpoint, with a hint of "what exactly is in there?".
- **During:** watching chunks restore, one quiet row at a time.
- **After:** confidence when the counts and fingerprint match; concern on a mismatch, with a clear next step.
- **Peak and ending:** the 48/48 with a fingerprint match is the peak; the ending is a clean branch. Remove silent failure.

## Juice and feedback moments

- **Delta record opens** (level 1): chunk rows sort into order with a short fade; reduced motion: instant; sound: none.
- **Chunks replay** (level 2): rows tick off and the counter climbs to n of total; reduced motion: static list; sound: soft ticks, opt-in.
- **Codec mismatch** (level 2): an amber banner shows both codec names; reduced motion: static; sound: one low alert, opt-in.
- **Replay matches** (level 3, milestone): the two fingerprints settle side by side; reduced motion: static; sound: a warm completion, opt-in.

## Open questions

- Should students ever see chunk ids, or only the layer summary and a count?
- What should happen when a checkpoint uses an older codec - inspect only, or a best-effort replay with a warning?
- Is a branch model the right way to replay, or should replay be a read-only verification that leaves no new run?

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
- [ ] The checkpoint detail names the codec in plain words and shows the chunk count; chunk ids stay in the table.
- [ ] Replay is disabled with a visible reason on a codec mismatch, and the reason names the writing codec.
- [ ] The receipt reports chunks restored out of total and the fingerprint comparison in place, with a link to the branch.
- [ ] At 360 px the chunk list has no horizontal overflow, and axe is clean with the mismatch banner shown.
- [ ] A test names the behaviour: write with the field codec, replay with the reader codec, assert a byte-identical raster.

## Core dependencies (out of scope)

- The delta codec, chunk layout and checksum are engine-owned (`grid-tick.ts:1994-2148`, `snapshot-delta.ts:10-134`).
- Persistence chooses the codec; the UI only displays it (`grid-snapshots.ts:39-69`).
- Older codecs may be unsupported, and the UI must say so rather than attempt a guess.
- Replaying a run into a fresh world is a CLI capability today (`replay.ts:344-380`); serving it from the dashboard needs an engine-backed route, not a client reimplementation.
