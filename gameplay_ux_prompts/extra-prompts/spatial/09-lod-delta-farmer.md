# LOD-delta farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/09-lod-delta-farmer.md`. Focus: the Guided Farm experience of watching a big map soften, being told why, and still being able to replay the day.

## Player fantasy

Your farm has grown past what the map can hold at full detail, and instead of blurring quietly the game sits you down: "This field needs more memory than we have. We are moving from 1 m to 5 m." You accept or reshape the field, and later you can replay the day from the changes it recorded.

## Goals

- **Be told**: the chosen cell size and any detail downgrade appear in the morning briefing.
- **See the budget**: the memory estimate against the limit is correct, bounded and clearly an estimate.
- **Stay on the ladder**: coarsening only steps 1 m, 5 m, 10 m, never further, and always marks the decision as degraded.
- **Hear the warning in time**: the downgrade warning is embedded in what the player reads, not lost on the way.
- **Replay the delay**: dirty-chunk ids are sorted and complete, so a delayed replay knows exactly what changed.
- **Encode deterministically**: delta bytes are sorted and checksummed so a coarsened delta cannot drift between runs.
- **Round-trip honestly**: restoring from the delta matches the pre-delay grid, or the mismatch is reported.
- **Leave evidence**: a season report with pass, fail or unavailable for the bounds, the warning and the replay.

## Where it appears

- **Guided Farm:** the morning briefing's downgrade banner, the map detail badge, the field memory card, the checkpoint detail's dirty-chunk list and the Season report's Map detail evidence card.
- **Manual:** the grid status read, the detail selector and the delta fields in the snapshot form.
- **AI cockpit:** the job view shows the LOD decision, the warning text and the delta record.

## Core loop

1. **Notice** the briefing: "Map detail reduced to 5 m for this field (memory limit)."
2. **Choose** to accept, switch to a smaller field, or raise detail after reshaping.
3. **Confirm** the detail change after the dialog shows memory before and after and what becomes smoothed.
4. **See** the map at 5 m with a "smoothed" badge, and the day replay correctly from its dirty chunks.
5. **Plan** the field layout: keep the big field at 5 m, or split it to keep 1 m.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the memory card | Field map > Detail | Field | Estimate versus limit and the current rung |
| Change map detail | Field map > Detail | 1 m / 5 m / 10 m | A preview of memory and smoothing |
| Confirm coarsening | Detail dialog | - | A new detail with a degraded-decision record |
| Inspect dirty chunks | Checkpoint detail | Day | Sorted chunk ids with layers and counts |
| Replay a delayed day | Checkpoint detail > Replay | Day | A restored grid and a match report |
| Open Map detail evidence | Season report > Map detail evidence | Season | Pass, fail or unavailable per guarantee |
| Preview a detail change | Detail dialog | Rung | Memory before and after, the smoothed layers and the current rung, with the estimate labelled |
| Read a dirty chunk | Checkpoint detail | Chunk | A sortable row with layer, change count and a copyable id |

## Screens and panels

- **Detail badge:** "5 m - smoothed" with the reason on hover and in the briefing.
- **Memory meter:** estimated MB against the limit, with the 1/5/10 ladder drawn.
- **Downgrade banner:** why it happened, what changed and which fields are affected.
- **Dirty chunk list:** a sortable table of chunk ids, layers and change counts for a delayed day.
- **Delta detail:** checksum, chunk count and byte size, with a "deterministic" note.
- **Evidence card:** bounds, warning reach, dirty chunks, delta determinism, round-trip and settlement rows.

## Feedback and consequences

- **Before commitment:** "This field at 1 m needs about 180 MB; the limit is 128 MB. It will run at 5 m."
- **After commitment:** "Map detail 5 m. 24 chunks changed. Replay from the delta matched."
- **Warnings:** the downgrade is never silent; it appears in the briefing, the badge and the journal.
- **Never hide:** a degraded decision or a delta mismatch; both stay in the record.
- **Deal before commitment:** the detail dialog states "1 m needs about 180 MB; the limit is 128 MB; it will run at 5 m" with the estimate labelled and the ladder drawn, before Confirm.
- **In-dialog receipt:** after Confirm the dialog keeps the degraded-decision receipt - old rung, new rung, reason, affected fields - with "Raise detail" and "Close".

## Progression and unlocks

- **New player:** a small field at 1 m.
- **Mid game:** a larger field triggers the first downgrade with its explanation.
- **Later:** the dirty-chunk replay detail and the evidence card.

## Failure and recovery

- "Map detail cannot be reduced below 10 m; this field is too large." -> split the field.
- "The replay delta does not match the saved day." -> keep both records and file a finding.
- "The downgrade warning was not delivered." -> the badge still shows the detail; file a finding.
- "Memory estimate unavailable." -> say so and show the actual allocation instead.

## Workers and automation

Crew work on a coarsened field applies at the detail shown, and the crew card says "smoothed map" so nobody wonders why a row looks different. Automation may accept a downgrade, but the banner stays in the briefing until the player acknowledges it.

## Accessibility and comfort

- A detail change is written as "1 m to 5 m", not shown only as blur.
- Memory is MB with a bar and the numbers, and the ladder is labelled.
- The dirty-chunk list is a real table with copyable ids.
- Reduced motion: no blur animation; the badge changes instantly.
- "LOD" is explained as "map detail level" on first use.
- At 360 px the memory meter, downgrade banner and dirty-chunk table stack with no horizontal overflow; the rung buttons are 44 px targets.
- Axe is clean on the detail dialog, and the memory meter's accessible name reads "estimated 180 MB of 128 MB limit" to match the visible numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows more detail costs memory and that a map can be smoothed.
- **Likely misconception:** "5 m is a different field." The correction is the badge and the boundary overlay: same field, coarser cells.
- **First success:** seeing the 5 m badge and the memory meter drop together.
- **Teaching order:** memory card, downgrade banner, map badge, replay detail.
- **Safe practice:** a practice season; detail can be raised again on a smaller field.

## Usability risks

- **Coarsening happens silently** - prevention: the briefing banner and the persistent badge; recovery: change detail.
- **The player thinks yields changed because the map is blurry** - prevention: "smoothed display, same field" copy; recovery: the evidence card.
- **Trust risk: replay claims a match while a chunk is missing** - prevention: a sorted, complete chunk list; recovery: the delta detail.
- **The warning is lost between briefing and map** - prevention: the badge persists; recovery: the journal history entry.
- **The memory estimate is read as a measured allocation** - prevention: "estimate" on the number and the actual allocation beside it; recovery: the evidence card lists both.
- **Accepting a downgrade hides the way back** - prevention: "Raise detail" stays on the receipt; recovery: change the rung on a smaller field.

## Emotional experience and pacing

- **Before:** ambition for a big farm.
- **During:** watching the detail ladder with a clear reason.
- **After:** acceptance with trust - no feeling of being cheated.
- **Peak and ending:** the replay matching after a delayed day is the peak; the ending is a field that fits. Remove surprise.

## Juice and feedback moments

- **Downgrade** (level 2): the map softens one step and the badge appears; reduced motion: instant badge; sound: a low whoosh, opt-in.
- **Memory meter** (level 1): the bar fills to the limit and stops; reduced motion: static; sound: none.
- **Replay matches** (level 3): dirty chunks tick off and the checksum matches; reduced motion: static; sound: a soft completion.

## Open questions

- Should the player choose detail, or only accept the engine's decision?
- Is "memory MB" meaningful to students?
- How long should a downgrade warning persist?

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
- [ ] At 360 px there is no horizontal overflow, the rung controls are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: a delayed day's dirty-chunk list is sorted, complete and replays to a matching checksum.

## Core dependencies (out of scope)

- LOD selection, memory estimation and delta encoding are engine-owned.
- The grid tick cadence and chunk layout are engine-owned.
- If the engine cannot estimate memory, the UI shows unavailable rather than a guess.
