# Field-delta-codec farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing feature.** The engine has a real field-level delta codec — dirty chunks computed and sorted deterministically, base64 little-endian Float32 payloads, a payload checksum plus a `checksumV2` over chunk ids and geometry (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:1-11`, `:15-39`, `:77-92`) — and persistence writes a `grid-chunk-delta-v1` record per layer (`src/farmbench/persistence/grid-snapshots.ts:22-35`, `:71-84`). The dashboard projects only *aggregate* traces of it: chunk counts, dirty-before/closed-chunks, a truncated checksum and a last-close day (`grid-telemetry.tsx:40-92`, `:402-451`, `:682-720`). There is no codec name or version on any surface, no sorted chunk list, no replay dialog, no geometry-mismatch banner, no fingerprint comparison and no Replay codec evidence row; snapshot replay is explicitly deferred to `get_grid_status` (`grid-telemetry.tsx:1064-1067`). The run-level replay that does exist (`api/client.ts:192-215`) replays session frames, not a field-delta checkpoint, and the release ladder never names a codec guarantee (`release-evidence.ts:20-130`).

## What the prompt asks for

- **See the record:** snapshot ids, checksums and a replay path visible before acting.
- **Mark the right chunks:** a tick marks the correct grid chunks dirty per layer.
- **Encode live:** the live codec packs sorted dirty chunks with per-chunk lengths and a deterministic payload.
- **Decode safely:** replay restores a byte-identical raster, rejects geometry mismatch, never mutates the base.
- **Persist the field delta:** the grid-record caller carries the field-level delta, not the bench delta.
- **Label the bench codec:** the snapshot-delta module is shown as a bench helper, not the persistence path.
- **Replay the season:** stop and replay from the persisted record reproduces rasters and final fingerprint.
- **Leave evidence:** a season report saying whether the persisted codec round-tripped.
- **Surface:** checkpoint Delta record card, replay dialog, mismatch banner, Season-report Replay codec evidence; Manual snapshot fields; AI job view with codec name, chunk ids and checksums.
- **Controls:** checkpoint named by day and codec with id in detail, read-only sorted chunk list, target day bounded to checkpoint range.
- **Feedback:** "48 chunks restored. Fingerprint matches." with a "creates a new branch" note and an in-place receipt.
- **Accessibility:** copyable chunk table, icon+word mismatch banner, live region, reduced motion, "delta = only what changed" explainer.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chunk count / dirty-chunk count | partial | partial | no | `chunks`, `dirtyBefore`, `closedChunks` columns and day-close line (`grid-telemetry.tsx:391-451`, `:707-714`); `SpatialFieldView` (`protocol.ts:4120-4157`) |
| Deterministic sorted chunk marker | no | no | no | Engine sorts chunks (`snapshot-delta.ts:42-60`) but the UI shows no chunk ids or "sorted" marker |
| Per-chunk lengths / byte totals | no | no | no | No chunk table exists; only aggregate counts and a field memory estimate (`grid-telemetry.tsx:1053-1061`) |
| Checksum visible | partial | partial | no | Per-field and live checksum via `shortHash` (`grid-telemetry.tsx:447-450`, `:1042-1048`) |
| Codec name and version | no | no | no | No codec field in `SpatialView` (`protocol.ts:4241-4271`) or any component |
| Bench vs persistence codec labelled | no | no | no | `snapshot-delta.ts` vs `grid-snapshots.ts:22-35` distinction is never rendered |
| Checkpoint detail / Delta record | no | no | no | Deferred: "Snapshot layers and checkpoints need a run store attached" (`grid-telemetry.tsx:1064-1067`) |
| Replay dialog with pre-commit codec/day | no | no | no | Run replay API exists (`api/client.ts:192-215`) but names no codec and offers no field-raster restore |
| Geometry-mismatch / codec-mismatch banner | no | no | no | No banner; LOD downgrade warnings are a different concept (`grid-telemetry.tsx:486-498`) |
| Fingerprint comparison receipt | no | no | no | Only a single checksum is shown; no before/after or match stamp |
| "Creates a new branch" note | no | no | no | Session branching exists in the API (`api/generated/index.ts` branch route) but is not tied to grid replay |
| Replay codec evidence row | no | no | no | No codec row in `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:20-130`) |
| Copyable chunk ids | no | no | no | No chunk table to copy from |
| "Delta = only what changed" explainer | partial | partial | no | Last-close line explains dirty vs closed chunks (`grid-telemetry.tsx:707-714`) but not the word "delta" |

## Gaps

- **No codec identity anywhere.** The wire kind `grid-chunk-delta-v1` (`grid-snapshots.ts:25`) and the deterministic bench encoder (`snapshot-delta.ts:1-11`) have no projection field; `SpatialView` (`protocol.ts:4241-4271`) carries no codec, version or writer identity.
- **Aggregates replace the record.** The UI shows `chunks`, `dirtyBefore`, `closedChunks` and one checksum (`grid-telemetry.tsx:402-451`, `:682-720`) — the player cannot inspect chunk ids, lengths or a sorted order even though the engine has them.
- **No checkpoint surface.** `grid-telemetry.tsx:1064-1067` sends the player to `get_grid_status`; there is no Delta record card, replay dialog or restore receipt in the dashboard.
- **Wrong replay surface.** `api/client.ts:192-215` and `RunDetail.tsx:960` replay session frames and state hashes, not field rasters; reusing them without a codec label would be dishonest.
- **No failure story.** A geometry mismatch or missing base snapshot cannot be shown because no field carries those states; the LOD downgrade badges (`grid-telemetry.tsx:429-440`) are resolution changes, not decode failures.
- **No evidence.** Release evidence covers fairness, baselines, reference year, dominance, calibration, rankability, scoring and catalog (`release-evidence.ts:20-130`) but never replay codecs; `EvidenceCard` has no slot for one (`evidence-card.tsx:739-849`).
- **AI job view silent.** `AIScreen.tsx` renders job logs and run counts, not codec names or chunk checksums.
- **No explainer.** The glossary defines "Layer" and "Zone strip" (`glossary.ts:979-1002`) but not "delta", "codec" or "fingerprint".

## Proposed UX

- **Reuse building blocks, add no desk.** Put a **Delta record card** into the existing checkpoint detail area of the Run/Season view and a **Replay codec evidence row** into the existing `EvidenceCard`/`EvidenceDrawer` sections (`evidence-card.tsx:739-849`, `evidence-drawer.tsx:218`). Manual keeps a read-only grid-status table; the AI job view adds two fields — codec name and checksum — next to existing log chips.
- **Delta record card:** codec name in plain words ("field chunk delta v1 — saves only what changed"), version, base snapshot day, chunk count, byte total, and a full copyable checksum. A read-only, sorted chunk table shows `chunk id · layer · bytes · sorted ✓`; the word "sorted" is text, not a glyph.
- **Replay dialog:** opens from the checkpoint card, names the checkpoint by day plus codec (id in the detail line), shows target day bounded to the checkpoint range and a "creates a new branch — the original stays intact" note. A codec-mismatch banner is a live region with an icon and both codec names; Replay stays visible but disabled until the player chooses a newer checkpoint or acknowledges Inspect.
- **Pre-commit:** "Replay will decode 48 chunks from the field delta record" appears above Confirm; the dialog states the codec and byte total before any decode.
- **Receipt in place:** after replay the dialog keeps "48/48 chunks restored — fingerprint 4c1e… matches" with the branch name and a Compare action. A partial restore never says just "match"; it says `n of total` and keeps the original branch selected.
- **Failures:** geometry mismatch aborts and keeps the original; missing chunk aborts with the count; a writing-codec mismatch shows Inspect / Do not replay; a fingerprint difference files a finding with both values. Every probe is reversible.
- **Primary flow:** open checkpoint → read codec and chunk count → start Replay → read pre-commit decode count → confirm → read in-place receipt → Compare branch → open Replay codec evidence.

## Data and server needs

- Project a `DeltaRecordView` from the persisted `GridDeltaSnapshotRecord` (`grid-snapshots.ts:22-35`): writer kind/version, base snapshot, sorted `GridChunkDelta[]` with per-layer chunk ids and byte lengths, and both checksums (`GridDelta.checksum` / `checksumV2`, `snapshot-delta.ts:9-11`).
- Publish a second, explicit marker for which codec the *persistence path* used versus the bench helper; the engine owns both (`snapshot-delta.ts`, `grid-snapshots.ts:71-84`) and the UI must display, not infer, the distinction.
- Add replay endpoints scoped to practice runs that return a branch reference, chunks restored / total, geometry result and fingerprint pair. The current replay API (`api/client.ts:192-215`) is session-level and must not be relabelled as field replay.
- Surface a `pass / fail / unavailable` verdict per guarantee (dirty marking, encode, decode, persistence caller, bench separation, replay) in the run report; none exists today (`release-evidence.ts:20-130`).
- Redaction/privacy: none of these values are secret, but raw chunk ids and hashes belong in tables/disclosures, not row labels; seed values must never be echoed in a replay receipt (the baseline projection already uses one-way digests, `baseline-evidence.ts:45-47`).

## Accessibility

- Checkpoint and replay dialogs are labelled dialogs: focus starts on the codec name, Escape returns to the checkpoint card, and focus returns after a restore.
- Codec mismatch uses icon + word ("codec mismatch — bench writer") and is an `aria-live="polite"` region; colour alone never carries it.
- Chunk ids and checksums use tabular/monospace figures, copy in full and wrap visually; "48/48" is written out, never a bare checkmark.
- Keyboard path: open record → move sorted chunk list → Replay / Inspect / Cancel. Reduced motion: no per-chunk tick animation; the list updates in place.
- "Delta" gets a first-use tooltip ("only what changed") and enters the glossary beside "Layer" and "Zone strip" (`glossary.ts:979-1002`).
- 360 px: each chunk row collapses to "chunk 12 · moisture · 480 B · sorted"; no sideways-scrolling table is the only view. Axe clean with the mismatch banner shown; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a save can store only the changes since a base snapshot; a codec is the packing rule for those changes.
- **Likely misconception:** "Any replay codec gives the same result." The codec name on the record and the mismatch banner correct this; a bench helper is never presented as the persistence writer.
- **First success:** replay a checkpoint and see every chunk restored with a fingerprint match.
- **Teaching order:** checkpoint → delta record → chunk list → replay → mismatch → evidence.
- **Safe practice:** replay creates a branch, so the original run is never overwritten; probes are labelled and reversible.

## Usability risks

- **Replay silently uses the wrong codec** — prevention: codec named in dialog and receipt; recovery: Inspect or abort.
- **A missing chunk is treated as unchanged** — prevention: chunk count and full sorted list; recovery: abort and keep the original.
- **Trust risk: a match stamp after a partial restore** — prevention: "n of total" plus both fingerprints; recovery: file a finding with both values.
- **The last checkpoint is deleted** — prevention: confirmation that keeps the newest checkpoint; recovery: dialog states there is nothing to restore from.
- **Disabled Replay with no reason** — prevention: on a codec mismatch or missing base, the button stays visible with the writing codec named under it; recovery: Inspect or choose a newer checkpoint.
- **A session replay is mistaken for a field replay** — prevention: label the existing frame replay as "session frames" and never as raster restore; recovery: open the Delta record card instead.

## Emotional experience and pacing

- **Before:** trust in the checkpoint, with a small doubt about which writer produced it.
- **During:** a methodical walk through sorted chunks; calm, no countdown.
- **After:** confidence when counts match; specific concern on a mismatch.
- **Peak and ending:** "48/48, fingerprint matches" is the peak; the ending is a clean branch. Remove silent failure. Decision surfaces stay level 0–1; the match gets a single level-2 settle, never a celebration.

## Juice and feedback moments

- **Delta record opens** (level 1): chunk rows sort into order; reduced motion: instant; sound: none.
- **Chunks replay** (level 2): rows tick off; reduced motion: static list; sound: soft ticks, opt-in.
- **Codec mismatch** (level 2): an amber banner shows both versions; reduced motion: static; sound: one low note, opt-in.
- **Replay matches** (level 2, not 3 — this is a verification, not a festival): the fingerprint pair settles; reduced motion: static; sound: a warm completion, opt-in.

## Open questions

- Should students ever see chunk ids, or only the codec name and "48/48 restored"?
- What should happen when a checkpoint uses an older codec — disable Replay, or offer a labelled conversion preview?
- Is a branch model the right way to replay, and how does a branch appear in Compare without implying two ranked runs?

## Acceptance criteria

- [ ] A student can replay a checkpoint without reading JSON or a tool name.
- [ ] The checkpoint detail names the codec in plain words and shows the chunk count.
- [ ] Replay decodes the codec the persistence path wrote, or stays disabled with the writer named.
- [ ] A geometry mismatch or missing chunk aborts the restore and keeps the original.
- [ ] The receipt reports chunks restored out of total, not just "match".
- [ ] A bench-only codec is labelled as not used for replay.
- [ ] Replay codec evidence rows read pass / fail / unavailable.
- [ ] The checkpoint is named by day and codec; chunk ids stay in the table.
- [ ] Replay is disabled with a visible reason that names the writing codec.
- [ ] The receipt keeps "n of total", the fingerprint comparison and the branch link in place.
- [ ] At 360 px the chunk list has no horizontal overflow and axe is clean with the mismatch banner.
- [ ] A test exists: write with the field codec, replay with the reader codec, assert a byte-identical raster.

## Core dependencies (out of scope)

- The delta codec, sorted chunk layout, payload encoding, payload checksum and `checksumV2` are engine-owned (`snapshot-delta.ts:1-92`).
- Persistence choosing and writing `grid-chunk-delta-v1` is engine/run-store owned (`grid-snapshots.ts:22-84`); the UI displays the writer, never selects one.
- Byte-identical decode, geometry rejection and final fingerprint are engine authority; a mismatch is a finding, not a UI repair.
- Older codecs may be unsupported; the UI can only say so, never attempt a guess.
