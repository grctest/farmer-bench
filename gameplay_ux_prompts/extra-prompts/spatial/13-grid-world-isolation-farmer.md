# Grid-world-isolation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md`. Focus: the Guided Farm experience of knowing two seasons with the same seed never bleed into each other.

## Player fantasy

You keep two farms open at once - maybe the same seed, maybe a what-if branch - and you can feel that each one is its own world. Change a row in one and the other's map fingerprint does not move. Close one and the other keeps ticking as if nothing happened.

## Goals

- **Know the session**: the player can see which world and rollup cache the current season owns.
- **Create per run**: each run gets its own world from the factory, not a module-global store.
- **Key by identity**: rasters key by seed and field so equal seeds in different worlds cannot collide.
- **Prove raster independence**: mutating session A's moisture leaves B's raster and checksum byte-identical.
- **Prove cache independence**: warming a zone mean in A does not serve B's read from A's entry.
- **Signal dirtiness locally**: a tick or zone commit bumps only the owning world's cache version and clears its entries.
- **Dispose safely**: dropping one world leaves the other ticking without stale or shared state.
- **Leave evidence**: a season report with pass, fail or unavailable for isolation.

## Where it appears

- **Guided Farm:** the season header's session chip, Records > Open seasons, the Compare view of two seasons, the field card's map checksum and the Season report's Isolation evidence card.
- **Manual:** the per-session grid status read.
- **AI cockpit:** the job view shows the world id, the cache version and any bump.

## Core loop

1. **Notice** the session chip and the open-seasons list.
2. **Choose** to open a second season with the same seed, or compare two existing ones.
3. **Confirm** opening after the dialog says the new season is independent.
4. **See** both seasons side by side with checksums; edit one and watch only its checksum change.
5. **Plan** the next step: close one season, or continue both; the other keeps running.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a second season | Records > Open seasons | Seed, field | A new independent world |
| Inspect a session | Session chip | - | World id, seed, cache version and checksum |
| Compare checksums | Compare view | Two seasons | Side-by-side fingerprints with change markers |
| Mutate one season | Field map | Any action | Only the active season's checksum changes |
| Refresh both | Compare view | - | Current values for each season |
| Close a season | Session menu | Confirm | The world is disposed; checkpoints remain |

- **Control notes:** the open-season form prefills the current season's seed and offers the field as a picker, never a free-text field id; the seed validates as a whole number with its allowed range shown beside the field.
- **Bounds and defaults:** closing a season requires an explicit confirm naming the checkpoints kept, and the compare refresh has no destructive default - it only re-reads both columns.

## Screens and panels

- **Session chip:** season name, seed and a short world id.
- **Open seasons list:** each season with its checksum prefix, cache version and last tick.
- **Compare panel:** two columns; changed cells are marked only in the edited season.
- **Isolation receipt:** "Season A changed; Season B unchanged", with both checksums.
- **Shared-cache warning:** an amber line if two seasons ever share a cache entry.
- **Empty state:** "One season open. Open another to compare them."
- **Evidence card:** world ownership, key isolation, raster, cache, dirty signalling and disposal rows.

## Feedback and consequences

- **Before commitment:** "Opening a second season with the same seed creates an independent world."
- **After commitment:** "Season A checksum 4c1e...; Season B 9a02... (unchanged)."
- **Warnings:** "Closing a season disposes its world; checkpoints stay."
- **Never hide:** a shared cache entry or a checksum change in the wrong season.
- **Deal before commitment:** the open dialog shows both seasons' checksum prefixes before the second world is created, so "same seed, still independent" is visible before the click.
- **Receipt in place:** opening keeps "Season B opened - world w-8f2a - cache v1 - checksum 9a02..." in the dialog with Open B and Close, instead of closing to a toast.

## Progression and unlocks

- **New player:** one season.
- **Mid game:** the Compare view for two seasons.
- **Later:** cache version detail and disposal controls.

## Failure and recovery

- "This season's world is unavailable." -> reopen it from a checkpoint.
- "Two seasons share a cache entry." -> mark it, avoid mutating, and file a finding.
- "Closing the season failed." -> keep it open and retry.
- "Checksums changed in both seasons after one edit." -> file a finding with both values.

## Workers and automation

Crew belong to a season, and a crew action touches only its own world. The compare view labels which season a work order belongs to, so a shared crew cannot quietly move work between worlds.

## Accessibility and comfort

- Sessions are distinguished by name, color and a short id, never color alone.
- Checksums are copyable and shown in grouped characters.
- Keyboard moves through season columns and rows.
- Reduced motion removes the column swap animation.
- "World" is explained as "this season's map data" on first use.
- 360 px: the compare columns stack one season under the other with the changed marker kept on each row; no horizontal scroll at a checksum.
- Axe: the session menu is a labelled dialog with Escape and focus return to the chip; the chip's accessible name matches its visible season name and checksum prefix.

## Player mental model and learnability

- **Prerequisites:** the student knows two saves can exist at once.
- **Likely misconception:** "The same seed means one shared farm." The Compare view shows two worlds with equal starting conditions but separate state.
- **First success:** editing one season and seeing the other unchanged.
- **Teaching order:** session chip, open a second season, compare, edit one, close one.
- **Safe practice:** comparing is read-only, and closing a season keeps its checkpoints.

## Usability risks

- **The player edits the wrong season** - prevention: the active season is highlighted in the header and the compare view; recovery: undo or restore a checkpoint.
- **A shared cache leaks between worlds** - prevention: a per-session cache version; recovery: restart the season from a checkpoint.
- **Trust risk: two seasons show the same checksum after one was edited** - prevention: both columns refresh together; recovery: file a finding.
- **Disposal loses a season** - prevention: a confirmation that names the checkpoints kept; recovery: reopen from a checkpoint.
- **A disabled Open button with no reason** - prevention: when the seed matches an open season the field explains "same seed - the new season is independent" instead of disabling; if the engine blocks it, the reason is written under the button; recovery: pick another field or close a season.
- **The compare table overflows on a phone** - prevention: two columns collapse to stacked cards with the changed marker on each row; recovery: the checksum wraps and stays copyable.

## Emotional experience and pacing

- **Before:** curiosity about comparing seasons.
- **During:** careful attention to which season is active.
- **After:** trust that the seasons do not bleed.
- **Peak and ending:** the compare showing one changed and one untouched is the peak; the ending is a clean close. Remove the fear of cross-contamination.

## Juice and feedback moments

- **Second season opens** (level 1): a new column slides in; reduced motion: instant; sound: none.
- **Compare refreshes** (level 1): only the changed column ticks; reduced motion: static; sound: none.
- **Isolation confirmed** (level 2): a "separate" stamp appears between the columns; reduced motion: static; sound: a soft click.
- **Season closed** (level 2): the column folds with a checkpoint note; reduced motion: instant; sound: a low tone.

## Open questions

- Do students need multiple concurrent seasons at all?
- Should the Compare view be the primary surface for isolation?
- How should a shared-cache leak be surfaced without alarming the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each open season has its own world and cache, shown in the header.
- [ ] Editing one season never changes another season's checksum.
- [ ] Equal seeds in two seasons do not collide.
- [ ] Closing one season leaves the other running.
- [ ] A shared cache or cross-season checksum change is visible and reportable.
- [ ] The Compare view states what is read-only.
- [ ] The session chip and compare columns lead with season names; world ids appear only in the detail disclosure.
- [ ] The seed field is prefilled, whole-number validated, and the field is a picker rather than free text.
- [ ] Opening a second season ends with an in-place receipt naming both checksums and the new world.
- [ ] At 360 px the compare view has no horizontal overflow, and axe reports no serious or critical violations with the session menu open.
- [ ] A test names the behaviour: edit season A and assert season B's checksum is byte-identical.

## Core dependencies (out of scope)

- World creation and disposal, raster keys and the rollup cache are engine-owned.
- The cache key and versioning are engine-owned; the UI only displays their statistics.
- If a session's world is gone, the UI shows unavailable and offers its checkpoint.
