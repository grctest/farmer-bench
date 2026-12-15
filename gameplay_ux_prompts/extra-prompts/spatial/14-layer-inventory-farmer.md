# Layer-inventory farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/14-layer-inventory-farmer.md`. Focus: the Guided Farm experience of opening the map and finding every layer that is supposed to be there.

## Player fantasy

You open the Layers drawer like a toolbox: moisture, nutrients, spray, and the quality channels that decide how the crop feels about the day. Each one has a value, a unit and a status - and the checksum at the bottom covers the whole toolbox, not just the top tray. When you save the farm, all of it comes back.

## Goals

- **See the inventory**: every declared layer and quality channel is listed before the player acts.
- **Allocate all**: allocation creates a buffer for every name in the layer list, not only moisture.
- **Advance all**: the day's phases update every running-day channel and weight per cell.
- **Hash all**: changing a non-moisture layer changes the cell checksum, proving it is covered.
- **Persist all**: a snapshot writes and restores every layer and channel byte for byte.
- **Explain the estimate**: the LOD estimate's extra layers are reconciled with the real inventory as a deliberate divergence.
- **Find dead layers**: a layer declared but never advanced or read is marked, not quietly shown.
- **Leave evidence**: a season report with pass, fail or unavailable for allocation, advancement, hashing and persistence.

## Where it appears

- **Guided Farm:** the Farm map's Layers drawer, the field card's layer values, a snapshot's "layers included" detail and the Season report's Layer evidence card.
- **Manual:** the grid status read with the layer list.
- **AI cockpit:** the job view shows layer names, values and the checksum.

## Core loop

1. **Notice** the Layers drawer with the inventory and a checksum.
2. **Choose** a layer to display, then take an action that should change a non-moisture layer.
3. **Confirm** the action after its preview names the layers it will touch.
4. **See** the layer value and the checksum change; snapshot and restore, and the values match.
5. **Plan** the next check: compare layers or take a checkpoint.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Layers drawer | Farm map | Field | The layer and channel inventory |
| Toggle a layer | Layers drawer | Layer | The map shows that layer only |
| Change a non-moisture layer | Field action | Action | A preview of which layers will change |
| Compare the checksum | Layers drawer | - | Before and after values side by side |
| Snapshot and restore | Season menu > Checkpoints | - | A layer-by-layer restore report |
| Open Layer evidence | Season report > Layer evidence | Season | Pass, fail or unavailable per guarantee |

- **Control notes:** the layer toggle is a list over the declared layer names, never a typed layer id; the checksum row has a copy action, and the snapshot form defaults to the latest checkpoint.
- **Bounds and defaults:** each layer value shows its unit and listed range, and the drawer holds no editable number - toggling is display-only.

## Screens and panels

- **Layer list:** name, unit, value range, last change and a status - "advanced", "seed only" or "unavailable".
- **Channel list:** the six quality channels with their weights.
- **Checksum row:** a short hash labelled "covers all layers".
- **Snapshot detail:** the layer inventory included, with a check per layer.
- **LOD note:** "The memory estimate counts 3 extra layers; the saved inventory is the list above."
- **Evidence card:** allocation, advancement, hashing, persistence, estimate and live-caller rows.

## Feedback and consequences

- **Before commitment:** "This spray changes the nutrient and spray layers; moisture stays the same."
- **After commitment:** "Checksum 7d2e... changed. Snapshot restored all 9 layers."
- **Warnings:** "This layer is declared but never advanced in this season."
- **Never hide:** a layer sitting at its seed value or a layer that is missing; both are labelled.
- **Deal before commitment:** a restore preview lists which layers will be overwritten and which are missing before Restore is enabled.
- **Receipt in place:** the restore keeps "9/9 layers restored - checksum 7d2e... matches" in the drawer with a link to the evidence card, instead of a toast.

## Progression and unlocks

- **New player:** moisture only.
- **Mid game:** the Layers drawer with nutrients.
- **Later:** quality channels, the snapshot inventory and the evidence card.

## Failure and recovery

- "This layer is unavailable for this field." -> show the reason.
- "Snapshot restore is missing a layer." -> block the restore and keep the original.
- "The checksum did not change after an edit." -> file a finding.
- "The memory estimate differs from the allocation." -> explain the documented divergence instead of calling it an error.

## Workers and automation

Crew actions advance layers, and the receipt names which layers changed. Automation cannot toggle a layer for display only, and it cannot snapshot a partial inventory without saying so.

## Accessibility and comfort

- Layer names are plain words with units, and the value scale pairs color with the number.
- Keyboard: move the list, toggle a layer, read its value.
- The map layer cross-fade is optional; reduced motion switches instantly.
- "Layer" is explained as "one kind of map data" on first use.
- The checksum is copyable in grouped characters.
- 360 px: the layer list becomes one column of rows (name, value with unit, status) and the checksum wraps instead of overflowing.
- Axe: the drawer is a labelled dialog with focus on the first layer and Escape returning focus to the Layers button; the status word is in each row's accessible name, not only in its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows a map can hold several kinds of data at once.
- **Likely misconception:** "Moisture is the whole map." The drawer corrects it by listing every layer and channel.
- **First success:** changing a non-moisture layer and seeing the checksum move.
- **Teaching order:** moisture, nutrients, quality channels, checksum, snapshot.
- **Safe practice:** a practice season; toggles are display-only and a snapshot restore is reversible from the original.

## Usability risks

- **A seed-only layer is assumed live** - prevention: the status label; recovery: the evidence card.
- **A snapshot is missing a layer** - prevention: an inventory check before restore; recovery: the restore is blocked.
- **Trust risk: the checksum is unchanged after a visible change** - prevention: before and after compared in the drawer; recovery: file a finding.
- **Too many layers to read** - prevention: grouping, paging and search; recovery: the focused layer view.
- **A disabled layer toggle with no reason** - prevention: an unavailable layer stays listed with "unavailable - not in this season" under it; recovery: the evidence card explains why.
- **A missing layer reads as zero** - prevention: the row says "not allocated" where the value would be; recovery: the snapshot inventory check blocks a partial restore.

## Emotional experience and pacing

- **Before:** curiosity about what the map holds.
- **During:** exploring the layers and their statuses.
- **After:** confidence in the checksum.
- **Peak and ending:** the snapshot restoring every layer is the peak; the ending is an inventory you can audit. Remove the idea that the map is just moisture.

## Juice and feedback moments

- **Layer toggled** (level 1): the map cross-fades to the layer; reduced motion: instant; sound: none.
- **Checksum changes** (level 1): the hash ticks to the new value; reduced motion: static; sound: none.
- **Snapshot restore** (level 2): layers check off one by one; reduced motion: the static list; sound: a soft click per layer.

## Open questions

- Which layers matter most to students?
- Should channel weights be visible in the Guided Farm?
- Is a checksum useful in the Guided Farm or only in evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The drawer lists every declared layer and quality channel with a status.
- [ ] Every declared name is allocated; none is silently missing.
- [ ] Changing a non-moisture layer changes the checksum.
- [ ] A snapshot round-trip restores every layer and channel.
- [ ] A seed-only or unavailable layer is labelled, never shown as zero.
- [ ] The LOD estimate's extra layers are explained.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Layers are named in plain words with units; raw layer ids appear only in a title or disclosure.
- [ ] Every drawer value has a unit and a range, and toggles change display only.
- [ ] The restore preview names the layers to be overwritten before commitment, and the receipt reports restored out of total in place.
- [ ] At 360 px the drawer has no horizontal overflow, and axe is clean with the drawer open.
- [ ] A test names the behaviour: change a nutrient layer and assert the checksum moves while moisture does not.

## Core dependencies (out of scope)

- Layer names, quality channels, allocation and hashing are engine-owned.
- Snapshot persistence of layers is engine-owned.
- The UI displays the inventory; it never allocates layers itself.
