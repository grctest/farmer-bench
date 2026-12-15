# LOD-delta farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/09-lod-delta-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine decides LOD on the 1/5/10 ladder with a bounded memory estimate, records a downgrade notice and publishes it to the Field desk's Grid telemetry drawer and the season recap (`lod.ts:97-131`, `grid-telemetry.tsx:428-497`, `season-recap.ts:662-671`), but the morning-briefing banner, map detail badge, memory meter with the ladder and the dirty-chunk/delta detail are missing.

## What the prompt asks for

- The chosen cell size and any detail downgrade announced in the morning briefing.
- A memory estimate against the limit, bounded and clearly labelled as an estimate, beside the actual allocation.
- Coarsening only on the 1 m / 5 m / 10 m ladder, always marked as a degraded decision.
- The downgrade warning embedded where the player reads, not lost on the way.
- Dirty-chunk ids sorted and complete so a delayed replay knows what changed.
- Delta bytes sorted and checksummed so a coarsened delta cannot drift between runs.
- An honest round trip: restore matches the pre-delay grid, or the mismatch is reported.
- A season report Map detail evidence card with pass, fail or unavailable per guarantee.
- A detail badge on the map with the reason, and a field memory card with the ladder drawn.
- Manual grid status reads, a detail selector and delta fields in the snapshot form.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Downgrade announced in the morning briefing | partial | partial | no | A `GRID_LOD_DOWNGRADE` notice is emitted (`grid-tick.ts:1543`, `:1591`), but the journal notices tab lists notices sorted by id (`journal-panel.tsx:647-724`) and the day recap has no notice feed |
| Map detail badge | no | no | no | FarmBoard renders field cards with crop rows and acreage only (`farm-board.tsx:126-195`) |
| Memory estimate vs limit | partial | partial | no | `estimateMB` per field (`protocol.ts:3691-3692`) rendered in the drawer (`grid-telemetry.tsx:1052-1060`); the limit `DEFAULT_MAX_GRID_MB` (`lod.ts:45`) is never shown |
| Ladder 1/5/10 drawn and current rung marked | partial | partial | no | Caption "LOD ladder 1 → 5 → 10 m" (`grid-telemetry.tsx:378-380`); the ladder is engine data (`lod.ts:105`) with no rung graphic |
| Downgrade marked as degraded | yes | yes | partial | `Degraded`/`Full` badge with the warning in `title` and a warning list (`grid-telemetry.tsx:428-440`, `:485-497`) |
| Warning visible where the player reads | no | no | no | The notice text is in the notices tab; no banner or badge carries it on the farm |
| Dirty-chunk list per delayed day | no | partial | no | `dirtyChunkIds` only in `get_grid_status` output (`grid.ts:239`); no table anywhere |
| Delta checksum, chunk count, byte size, determinism note | no | partial | no | `deltaChecksum` per layer in the tool (`grid.ts:237`); no size or determinism label, no `gridSnapshotDeltaStats` surface (`grid-snapshots.ts:210-221`) |
| Round-trip match or mismatch reported | no | no | no | The CLI replay reports `resumedMatches` (`replay.ts:370-379`); no dashboard read |
| Detail selector | no | no | no | `SPATIAL_DEFAULTS` pins `cellM: 1` (`run-config.ts:89-93`); `resolveSpatialConfig` admits 1/5/10 (`run-config.ts:119-131`) but no form or CLI flag selects it |
| Map detail evidence card | partial | partial | no | The season recap has an `LOD` row and a layer-inventory row (`season-recap.ts:662-671`, `:724-738`), not a dedicated evidence card |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read or one evidence row counts as partial); no = nothing in that mode.

## Gaps

- The downgrade warning is not in the morning briefing. `lodBriefingWarning` (`lod.ts:71-73`) is designed to be embedded verbatim, but the dashboard's day recap shows cash, messages, alerts and deadlines, and the notices tab is a flat id-sorted list (`journal-panel.tsx:670-677`), so a downgrade competes with every other notice.
- The Field desk drawer is the only LOD surface (`grid-telemetry.tsx:346-497`) and it lives inside the Office dialog's Fields tab, not on the farm or the map. `farm-board.tsx` has no per-field detail chip.
- No memory meter: the estimate is one sentence (`grid-telemetry.tsx:1052-1060`), with no limit line, no bar and no actual allocation beside it. `SpatialFieldView.estimateMB` is documented as "layer-count memory estimate versus the allocated SoA bytes" (`protocol.ts:3691`) but only the estimate is projected.
- No detail selector or memory card. `resolveSpatialConfig` is the only authority (`run-config.ts:119-131`) and no UI or CLI flag passes `cellM`.
- Dirty chunks and delta details stay in the tool: `grid.ts:231-241` publishes `snapshotLayers[].dirtyChunkIds` and `deltaChecksum`, but the drawer's own copy says snapshots and checkpoints need a run store and defers to `get_grid_status` (`grid-telemetry.tsx:1063-1066`).
- No round-trip or determinism read is projected to the dashboard; `gridSnapshotDeltaStats` and `restoreGridSnapshotsForReplay` are persistence-side (`grid-snapshots.ts:210-221`, `:228-267`).
- `glossary.ts` has no "LOD" or "map detail" entry, so first use is unexplained.
- The AI cockpit's `JobView` carries no LOD decision, warning or delta record (`protocol.ts:833-846`).

## Proposed UX

- **Morning briefing banner:** when a `GRID_LOD_DOWNGRADE` notice is pending, one line at the top of the day recap: "Map detail reduced to 5 m for Field 3 - memory limit." A `Why` disclosure adds "about 180 MB at 1 m; the limit is 256 MB" and an `Acknowledge` button. It persists until acknowledged.
- **Map detail badge:** a small chip on each field card: `1 m` neutral, `5 m · smoothed` amber, `10 m · smoothed` orange. Hover and focus carry the reason; the board legend gains a `smoothed` entry.
- **Field memory card (Office > Fields > field detail):** a meter of estimated MB against the limit with the actual allocated MB beside it, the ladder drawn as three ticks (`1 m`, `5 m`, `10 m`), the current rung highlighted, and the note "Estimate only; the actual allocation is on the right."
- **Dirty-chunk table (Checkpoint detail):** columns chunk, layer, changed cells and checksum prefix, sortable, with a footer "24 chunks · 4 layers · 1,152 cells - deterministic delta" and copyable ids.
- **Season report Map detail evidence card:** rows `Ladder bounds`, `Warning reach`, `Dirty chunks complete`, `Delta determinism`, `Round-trip`, `Settlement`, each pass, fail or unavailable with one line of detail.
- **Primary flow:** a big field allocates -> the briefing explains the downgrade -> the map badge says 5 m -> the memory card reconciles estimate and actual -> a delayed day's chunks replay -> the evidence card records the match.

## Data and server needs

- Forward the LOD notice into the day recap with `{ id, code, message, fieldId, requestedCellM, cellM, estMB, maxGridMB, day, phase }`; the notice is already generated (`grid-tick.ts:1543-1591`) and the notices are on `TurnContext` (`protocol.ts:4187-4190`).
- Add `maxGridMB`, `ladder` and an actual allocation MB to the per-field spatial projection beside `estimateMB` (`protocol.ts:3644-3697`).
- Project dirty-chunk and delta stats from `GridSnapshotRecord.deltas` (`grid-snapshots.ts:22-28`) with `gridSnapshotDeltaStats` (`grid-snapshots.ts:210-221`) and the restored checksum from `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-267`).
- A detail-change route only if the product decides players may choose detail; today `resolveSpatialConfig` (`run-config.ts:119`) is the sole authority.
- Add the LOD decision and warning to `JobView` progress so the cockpit can show it without opening a run (`protocol.ts:833-846`).
- The UI formats engine numbers only; it never estimates memory itself (`lod.ts:49-55`).

## Accessibility

- A detail change is written as "1 m to 5 m", never shown only as blur or hatch.
- Memory is `MB` with a bar and the numbers, and the ladder ticks are labelled in metres.
- The dirty-chunk list is a real table with copyable ids and text statuses.
- Reduced motion: no blur animation; the badge and banner change instantly.
- "LOD" is explained on first use as "map detail level", ideally through the glossary.
- At 360 px the memory meter, banner and chunk table stack with no horizontal overflow; rung controls are 44 px.
- The memory meter's accessible name reads "estimated 180 MB of 256 MB limit" to match the visible numbers; axe-clean with the detail dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows more detail costs memory and that a map can be smoothed.
- **Likely misconception:** "5 m is a different field." The badge and a boundary overlay must show the same field with coarser cells.
- **First success:** seeing the 5 m badge and the memory meter drop together.
- **Teaching order:** memory card, downgrade banner, map badge, dirty-chunk replay.
- **Safe practice:** a practice season; detail can be raised again on a smaller field.

## Usability risks

- **Coarsening happens silently** - prevention: the briefing banner and the persistent badge; recovery: reshape the field or change detail.
- **The player thinks yields changed because the map is blurry** - prevention: "smoothed display, same field" copy; recovery: the evidence card.
- **Trust risk: replay claims a match while a chunk is missing** - prevention: a sorted, complete chunk list with a count; recovery: the delta detail.
- **The warning is lost between briefing and map** - prevention: the badge persists and the banner needs acknowledgement; recovery: the journal history entry.
- **The memory estimate is read as a measured allocation** - prevention: "estimate" on the number and the actual beside it; recovery: both values in the evidence card.
- **Accepting a downgrade hides the way back** - prevention: `Raise detail` stays on the receipt; recovery: change the rung on a smaller field.

## Emotional experience and pacing

- **Before:** ambition for a big farm.
- **During:** watching the detail ladder move with a clear reason and a meter that stops at the limit.
- **After:** acceptance with trust - no feeling of being cheated.
- **Peak and ending:** the replay matching after a delayed day is the peak; the ending is a field that fits. Remove surprise.

## Juice and feedback moments

- **Downgrade** (level 2): the map softens one step and the badge appears; reduced motion: instant badge; sound: a low whoosh, opt-in.
- **Memory meter** (level 1): the bar fills to the limit and stops; reduced motion: static; sound: none.
- **Replay matches** (level 3, milestone): dirty chunks tick off and the checksum matches; reduced motion: static; sound: a soft completion, opt-in.

## Open questions

- Should the player choose detail, or only accept the engine's decision?
- Is "memory MB" meaningful to students, or should the card lead with "your field is too big for 1 m"?
- How long should a downgrade warning persist before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The map detail is always visible when coarsened, with the reason.
- [ ] Coarsening uses only the 1/5/10 ladder and never goes below 10 m.
- [ ] A downgrade is marked in the decision record and the briefing.
- [ ] Dirty chunks for a delayed day are complete, sorted and replayable.
- [ ] A delta replay matches the pre-delay grid or is reported as a mismatch.
- [ ] The memory estimate is labelled as an estimate and shown beside the actual allocation.
- [ ] The detail rung is chosen from the 1/5/10 ladder only, with the current rung marked, a default, and the memory estimate labelled.
- [ ] The deal (memory before and after, smoothed layers, reason) is visible before Confirm, and a downgrade ends in a receipt that stays in the briefing until acknowledged.
- [ ] No chunk id or layer id appears in the briefing or badge; they live in the dirty-chunk table with copy.
- [ ] At 360 px there is no horizontal overflow, rung controls are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: a delayed day's dirty-chunk list is sorted, complete and replays to a matching checksum.

## Core dependencies (out of scope)

- LOD selection, memory estimation and delta encoding are engine-owned (`spatial/parallel/lod.ts`, `spatial/grid-tick.ts`).
- The grid tick cadence and chunk layout are engine-owned (`CHUNK_CELLS`, `GRID_TICKS_PER_YEAR`).
- If the engine cannot estimate memory, the UI shows unavailable rather than a guess.
