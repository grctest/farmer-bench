# LOD-delta farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/09-lod-delta-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard is honest about a detail downgrade: the grid field table shows allocated cell size, requested cell size, a "Degraded"/"Full" badge with the warning as its title and the deciding phase, a per-field list of downgrades with reasons (`src/_astro/src/components/game/grid-telemetry.tsx:411-498`), and a season recap LOD row that marks a downgrade as fail with notice counts (`src/_astro/src/game/season-recap.ts:695-705`). It also publishes a memory estimate in MB and a live checksum (`grid-telemetry.tsx:1042-1061`). Missing are the decision moment and the replay: no morning banner the player accepts, no memory-versus-limit meter, no dirty-chunk table, no delta checksum/byte size and no round-trip match report. The player is told after the fact, not asked before.

## What the prompt asks for

- The chosen cell size and any downgrade in the morning briefing.
- A correct, bounded memory estimate against the limit, clearly an estimate.
- Coarsening only along 1 m → 5 m → 10 m, always marked as degraded.
- The downgrade warning embedded in what the player reads, not lost on the way.
- Sorted, complete dirty-chunk ids so a delayed replay knows what changed.
- Deterministic, checksummed delta bytes that cannot drift between runs.
- Restoring from the delta matching the pre-delay grid, or reporting the mismatch.
- A season report with pass, fail or unavailable for bounds, warning and replay.
- A detail badge with reason, a memory ladder meter and a downgrade banner.
- A dirty-chunk table with sortable rows and copyable ids.
- A detail dialog previewing memory before/after and smoothed layers before Confirm, with a persistent receipt.
- Keyboard rung controls, 360 px stacking and axe-clean dialogs.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Allocated and requested cell size | yes | yes | no | `src/_astro/src/components/game/grid-telemetry.tsx:414-420`, `476-481`; type `src/_elysia/app/src/protocol.ts:4122-4129` |
| Degraded badge with reason and phase | yes | partial | no | `grid-telemetry.tsx:429-441` badge with `lodWarning` title; `486-498` reason list with `lodPhase` |
| LOD ladder stated | partial | partial | no | Table caption "LOD ladder 1 → 5 → 10 m" (`grid-telemetry.tsx:379-381`); no selector to move along it |
| Downgrade in season evidence | yes | no | no | `src/_astro/src/game/season-recap.ts:695-705` marks degraded fields as fail and counts `GRID_LOD_DOWNGRADE` notices (`644-646`) |
| Memory estimate in MB | yes | partial | no | `grid-telemetry.tsx:1053-1061` shows `estimateMB` at the current cell size; source `src/_elysia/app/src/sessions/observation.ts:5049-5050` |
| Memory estimate versus limit | no | no | no | No limit is published; `SpatialView` has `estimateLayers`, `namedLayers`, no memory ceiling (`protocol.ts:4259-4261`) |
| Dirty / closed chunk counts | partial | partial | no | `grid-telemetry.tsx:707-714` shows `dirtyBefore` minus `closedChunks`; fields at `protocol.ts:4154-4156` |
| Dirty-chunk list with ids/layers | no | no | no | No chunk table exists; `grid-telemetry.tsx:1064-1067` defers snapshots to `get_grid_status` |
| Delta checksum / byte size / determinism | no | no | no | No delta record in `protocol.ts:4241-4271`; live checksum is a different value (`5175-5180`) |
| Round-trip match / mismatch report | no | no | no | No replay receipt anywhere; Compare view compares runs (`src/_astro/src/islands/CompareScreen.tsx:136-149`) |
| Downgrade banner in morning briefing | no | no | no | Downgrade is a drawer list (`grid-telemetry.tsx:486-498`) and a recap row (`season-recap.ts:695-705`) |
| Detail dialog before/after preview | no | no | no | No detail control exists; start screen posts seed and mode only (`src/_astro/src/components/game/start-farm-screen.tsx:42-49`) |
| Smoothed label on values | partial | no | no | Badge says "Degraded" with a title, but layer values are not individually marked smoothed (`grid-telemetry.tsx:988-1028`) |
| Evidence rows for bounds/warning/replay | partial | no | no | `season-recap.ts:623-792` has LOD and Layer inventory; no bounds or replay row |

## Gaps

- **No decision moment.** There is no "1 m needs about 180 MB; the limit is 128 MB; it will run at 5 m" dialog. The start screen offers only seed and mode (`start-farm-screen.tsx:42-49`), and the downgrade appears later as a badge.
- **No memory limit.** `estimateMB` is published (`grid-telemetry.tsx:1053-1061`) but no ceiling exists in `SpatialView` (`protocol.ts:4259-4261`), so a meter cannot be drawn honestly.
- **The ladder is text, not a control.** The caption at `grid-telemetry.tsx:379-381` names 1/5/10 m, but there is no selector, default or memory note per rung.
- **No dirty-chunk table.** Only counts are shown (`grid-telemetry.tsx:707-714`); no ids, layers or change counts, so a delayed replay cannot be inspected.
- **No delta record.** The projection has a live checksum over current state (`observation.ts:5175-5180`) but no delta checksum, byte size or determinism note for a coarsening event.
- **Warning delivery is unverifiable.** The recap counts notices (`season-recap.ts:644-646`) but there is no badge that persists into the briefing and journal with an acknowledgement state.
- **Layer values are not marked smoothed.** The layer inventory shows units and `seed only`/`advanced` (`grid-telemetry.tsx:988-1028`), not which values were coarsened at reduced detail.
- **Evidence states are coarse.** `season-recap.ts:11-23` reports `reported`/`not reported`; a "warning not delivered" finding cannot be a pass/fail row.

## Proposed UX

- **Morning banner:** "Map detail reduced to 5 m for this field (memory limit)." with Accept, "Use a smaller field" and "Raise detail" actions. Once acknowledged, a persistent "5 m · smoothed" badge remains on the map and in the briefing.
- **Detail card / dialog:** three rungs (1 m / 5 m / 10 m) with current rung marked and a remembered default. Preview states "1 m needs about 180 MB; the limit is 128 MB; it will run at 5 m", with the estimate dotted-underlined and the ladder drawn.
- **Memory meter:** estimated MB against the limit as a bar with both numbers ("estimated 180 MB of 128 MB limit"), labelled estimate and paired with the actual allocation when published. If no limit is available, show "Estimate available; limit unavailable".
- **Receipt:** reuse `src/_astro/src/components/game/action-dialog.tsx:1061-1129` to keep old rung, new rung, reason and affected fields with "Raise detail" and "Close"; the banner stays in the briefing until acknowledged.
- **Dirty-chunk table:** a real table with chunk id, layer, change count and copyable id, sorted by id, for a delayed day; link it from the checkpoint detail (which does not yet exist — see the replay gap).
- **Delta detail:** checksum, chunk count and byte size with a "deterministic" note; a round-trip result "Replay from the delta matched" or "Mismatch — both records kept, file a finding".
- **Smoothed labels:** carry a "smoothed at 5 m" chip on each affected layer value, not only on the field row.
- **Evidence card:** add bounds, warning reach, dirty chunks, delta determinism, round-trip and settlement rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Detail-change states:** a field row is `full`, `degraded — reason`, `coarsening pending` (after Confirm, before the next tick) or `replay mismatch`. Each state is a word plus an icon; the existing Degraded/Full badge (`grid-telemetry.tsx:429-435`) becomes the base for the two new states rather than a separate vocabulary.
- **Warning reach:** the banner stays until acknowledged, and the acknowledgement is per field; a second field that degrades later gets its own banner, so one dismissal never hides a new downgrade. The journal keeps a dated "map detail reduced" line that links back to the receipt.
- **Replay detail states:** `match — checksum verified`, `mismatch — both records kept`, `delta unavailable — in-memory check only`. A missing delta never renders an empty checksum that could be read as equal; "unavailable" is the value.
- **Memory honesty:** the meter shows "estimated 180 MB of 128 MB limit" with "estimate" dotted-underlined and the actual allocation beside it when published. If only the estimate is known, the second number reads "limit unavailable", not a guessed ceiling; the ladder still shows which rung the field actually runs at.
- **AI cockpit:** job view shows LOD decision, warning text and delta record, read-only and level 0-1. No celebration or sound in this mode.

## Data and server needs

- Publish a memory limit alongside `estimateMB` so a meter can be drawn; today only the estimate exists (`protocol.ts:4167-4168`, `observation.ts:5049-5050`).
- Publish a sorted dirty-chunk list with ids, layers and change counts for a delayed day; the projection has only `dirtyBefore` and `closedChunks` (`protocol.ts:4154-4156`).
- Publish a delta record: checksum, chunk count, byte size, a determinism flag and a round-trip verdict.
- Publish an acknowledgement state for the downgrade warning so the briefing can keep it until dismissed.
- Publish a per-layer "smoothed" flag at reduced detail, or state that layer values are field-wide means only (`protocol.ts:4169-4172`).
- No personal data is involved; chunk ids are copyable in a table, never in the banner or badge.

## Accessibility

- A detail change is written "1 m to 5 m", not shown only as blur; the existing badge already uses words (`grid-telemetry.tsx:429-435`).
- Memory is MB with a bar and the numbers, and the ladder is labelled; the meter's accessible name reads "estimated 180 MB of 128 MB limit".
- The dirty-chunk list is a real table with copyable ids; the zone strip table is the existing pattern (`field-desk.tsx:754-857`).
- Reduced motion: no blur animation; the badge changes instantly, consistent with `src/_astro/src/styles/global.css:216-235`.
- "LOD" is explained as "map detail level" on first use, linked from the banner.
- At 360 px the meter, banner and dirty-chunk table stack with no horizontal overflow; current tables scroll (`grid-telemetry.tsx:377`), so the new views need reflow.
- Axe-clean on the detail dialog; rung buttons are 44 px and the current rung is announced.

## Player mental model and learnability

- **Prerequisites:** the student knows more detail costs memory and that a map can be smoothed.
- **Likely misconception:** "5 m is a different field." The badge and a boundary overlay correct it: same field, coarser cells.
- **First success:** seeing the 5 m badge and the memory meter drop together.
- **Teaching order:** memory card, downgrade banner, map badge, replay detail.
- **Safe practice:** a practice season; detail can be raised again on a smaller field.

## Usability risks

- **Coarsening happens silently** - prevention: briefing banner and persistent badge; recovery: change detail.
- **The player thinks yields changed because the map is blurry** - prevention: "smoothed display, same field" copy; recovery: the evidence card.
- **Trust risk: replay claims a match while a chunk is missing** - prevention: sorted, complete chunk list and delta detail; recovery: keep both records and file a finding.
- **The warning is lost between briefing and map** - prevention: badge persists and the journal keeps a history entry; recovery: re-open the morning briefing.
- **The memory estimate is read as a measured allocation** - prevention: "estimate" on the number and actual allocation beside it (`grid-telemetry.tsx:1053-1061`); recovery: evidence card lists both.
- **Accepting a downgrade hides the way back** - prevention: "Raise detail" stays on the receipt; recovery: change the rung on a smaller field.

## Emotional experience and pacing

- **Before:** ambition for a big farm.
- **During:** watching the detail ladder with a clear reason; keep the dialog calm (level 1).
- **After:** acceptance with trust — no feeling of being cheated.
- **Peak and ending:** replay matching after a delayed day is the peak; the ending is a field that fits. Remove surprise.

## Juice and feedback moments

- **Downgrade** (level 2): the map softens one step and the badge appears; reduced motion: instant badge; sound: a low whoosh, opt-in.
- **Memory meter** (level 1): the bar fills to the limit and stops; reduced motion: static; sound: none.
- **Replay matches** (level 3): dirty chunks tick off and the checksum matches; reduced motion: static; sound: a soft completion, opt-in. Earned and skippable.

## Open questions

- Should the player choose detail, or only accept the engine's decision?
- Is "memory MB" meaningful to students, or should the meter use a relative scale?
- How long should a downgrade warning persist before acknowledgement is assumed?
- Can the engine publish a memory limit and a delta checksum, or must the UI mark both unavailable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The map detail is always visible when coarsened, with the reason.
- [ ] Coarsening uses only the 1/5/10 ladder and never goes below 10 m.
- [ ] A downgrade is marked in the decision record and the briefing.
- [ ] Dirty chunks for a delayed day are complete, sorted and replayable.
- [ ] A delta replay matches the pre-delay grid, or the mismatch is reported.
- [ ] The memory estimate is labelled as an estimate and shown beside the actual allocation.
- [ ] The detail rung is chosen from 1/5/10 only, with current rung, default and labelled memory estimate.
- [ ] The deal (memory before/after, smoothed layers, reason) is visible before Confirm, and a downgrade ends in a receipt that stays until acknowledged.
- [ ] No chunk id or layer id appears in the briefing or badge; they live in the table with copy.
- [ ] At 360 px there is no horizontal overflow, rung controls are 44 px and axe is clean with the dialog open.
- [ ] A test names the behaviour: a delayed day's dirty-chunk list is sorted, complete and replays to a matching checksum.

## Core dependencies (out of scope)

- LOD selection, memory estimation and delta encoding are engine-owned; the UI displays the decision and never invents a limit or a delta.
- Grid tick cadence and chunk layout are engine-owned; the UI shows published counts only.
- If the engine cannot estimate memory or publish a delta, the UI shows unavailable rather than a guess.
