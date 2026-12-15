# Catalog reference ban farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md`. Focus: the Guided Farm / evidence-view experience of stored state holding copied catalog ids rather than live catalog objects.

## Player fantasy

You are the operator who wants your saved farm to be a photograph, not a window into a living catalog. If the seed catalog changes tomorrow, your run should not silently change with it. You want to see the id you saved, the definition it resolves to today, and the bundle your run was pinned against.

## Goals

- **Separate id from definition:** every stored catalog reference shows the copied id and the resolved definition as two things.
- **Pin the bundle:** a run header shows which catalog bundle it was saved against.
- **Store only ids:** tools that copy catalog data into state keep ids, never object references.
- **Prove independence:** edit a catalog register between sessions and see the stored run unchanged.
- **Check reload:** a serialized and reloaded snapshot contains ids, not embedded catalog objects.
- **Keep a season clean:** a seeded year stays decoupled from catalog edits throughout.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Catalog Binding card, the run header bundle chip, the id-versus-definition row, and the catalog diff.
- **Manual:** the read-only binding table and the catalog editor's warning banner - brief.
- **AI cockpit:** the job view's tool calls that copy catalog data, with the stored id - brief.

## Core loop

1. **Notice** the binding chip: "Saved with catalog bundle #ab12 - 3 stored ids".
2. **Choose** a stored id and see both sides: the id in state, and the definition resolved from the catalog.
3. **Confirm** a labelled probe: edit a catalog price in a practice catalog.
4. **See** the result: "Stored run unchanged. The catalog now resolves differently; the run keeps its saved id."
5. **Plan** next: reload and compare, or export the binding report.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Catalog Binding | Integrity desk > Catalog Binding | - | Bundle hash, saved day and id count |
| Inspect an id | Binding > id row | Id | Stored id and resolved definition side by side |
| Edit a catalog entry | Catalog editor (practice) | Entry, value | New definition for new runs only |
| Reload and compare | Binding > Reload | Snapshot | Stored ids before and after |
| Probe a reference leak | Binding > Leak probe (labelled test) | Field | A held object is flagged, not stored |
| Export binding report | Binding > Export | Season | Run, bundle and id table |
| Resolve an id | Binding > id row | Id (picker over stored ids) | Stored id, resolved definition, catalog source and whether it still resolves |

## Screens and panels

- **Binding card:** bundle hash, saved day, id count, and a "pinned" badge.
- **Id row:** collection, stored id, resolved definition (read-only), and a "copied id" badge.
- **Catalog diff:** field, old value, new value, and "affects new runs only" when the run is pinned.
- **Leak card:** the state field that holds a catalog object, with the field path and the object type.
- **Reload compare:** stored id set before and after, with added, removed and unchanged rows.
- **Empty state:** "No saved run yet. Finish a run to pin it to a catalog bundle."

## Feedback and consequences

- **Before commitment:** "Editing this catalog entry will not change saved runs."
- **After commitment:** "Saved run #... unchanged. New runs use the edited catalog."
- **Warnings:** "This state field holds a catalog object, not an id." is a red finding with the field path.
- **Never hide:** a bundle mismatch, a held reference, or an id that no longer resolves.
- **Deal before commitment:** the practice edit preview names the entry, the old and new value, and repeats "saved runs keep their stored ids" before the edit is confirmed.
- **Receipt:** the binding card keeps "Saved run unchanged - bundle #ab12 - 3 stored ids" with a link back to the id table, until dismissed.

## Progression and unlocks

- **New player:** the binding chip after the first save.
- **Mid game:** id rows after the first reload.
- **Later:** the catalog diff and the leak probe, after one full season.

## Failure and recovery

- "This run was saved against a different catalog bundle." -> open the diff; the run still uses its saved bundle.
- "A stored field points at a live catalog object." -> the leak card names the field; the run opens read-only until it is reported.
- "The catalog hash is unavailable." -> shown as "unavailable", never "matches".
- A catalog edit never edits a saved run; the player can always return to the binding card.

## Workers and automation

None directly. A machine or crop definition is catalog data, and the binding card covers it the same way as any other stored id.

## Accessibility and comfort

- Hashes are monospace, grouped and copyable; the short form is shown first.
- Ids and names are distinguished by label, not just by styling.
- The binding table is keyboard navigable; the leak card is reachable from its row.
- Pinned, leaked and mismatch states are icon + word, never colour alone.
- Reduced motion: the diff appears without sliding; sound is opt-in.
- Keyboard path: the bundle chip opens the binding table, arrow keys move between id rows, Enter opens a row, Escape closes it and returns focus to the chip.
- 360 px: the id-versus-definition row stacks into two labelled lines with no horizontal scroll; Copy is a 44 px target whose accessible name includes the id it copies.

## Player mental model and learnability

- **Prerequisites:** the student knows a catalog defines items and state records what the farm owns.
- **Likely misconception:** editing the catalog changes my saved farm. The diff card says "affects new runs only".
- **First success:** editing a price and seeing the saved run unchanged.
- **Teaching order:** binding -> id versus definition -> catalog edit -> reload compare -> leak probe.
- **Safe practice:** the edit and the leak probe run on a practice catalog and a practice run.

## Usability risks

- **A catalog edit silently changes an old run** - prevention: the bundle chip and the diff; recovery: file the finding.
- **An id is mistaken for its definition** - prevention: two labelled columns; recovery: open the row.
- **A reload embeds objects** - prevention: the reload compare; recovery: the leak card.
- **Trust risk:** a bundle hash that does not match the run - prevention: saved and current hashes shown together; recovery: report the mismatch.
- **The truncated hash is read as the full bundle id** - prevention: the short form is labelled "short" and Copy yields the full hash; recovery: expand the row to see both hashes side by side.
- **The binding table traps the player on a phone** - prevention: Escape closes the row and focus returns to the chip; recovery: the table also reads as a stacked card list at 360 px.

## Emotional experience and pacing

- **Before:** curious - catalogs are meant to be shared.
- **During:** careful comparison of id, definition and bundle.
- **After:** secure when the edit does not touch the run.
- **Peak and ending:** the peak is the catalog edit leaving the saved run identical; the ending is a binding report you would trust.

## Juice and feedback moments

- **Binding verified** (level 1): the chip shows both hashes matching; reduced motion: instant; sound: none.
- **Catalog edit does not affect the run** (level 2): the diff card stays on "new runs only"; reduced motion: static; sound: none.
- **Leak found** (level 2): an amber card with the field path; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should students ever edit the catalog, or only the operator?
- How much of a hash is useful to show?
- Should a run pin its bundle forever, or follow a catalog update by choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stored state shows catalog ids, never object references.
- [ ] A catalog edit between sessions does not change a saved run's stored ids or behavior.
- [ ] The run header shows the bundle it was saved against.
- [ ] A held reference is shown as a leak with the field named.
- [ ] An unavailable hash says "unavailable", never "matches".
- [ ] The id row shows the stored id and the resolved definition as two labelled columns, never one merged value.
- [ ] The bundle chip names the saved bundle and the current bundle together; a mismatch is a worded finding, not a colour.
- [ ] The reload compare lists added, removed and unchanged ids with counts that sum to the stored total.
- [ ] The leak card names the field path and the object type, and a held reference is never displayed as a stored id.
- [ ] A test would fail if editing a catalog entry changed a saved run's stored id set.

## Core dependencies (out of scope)

- Catalog loading and hashing, and the no-reference guard, are engine authority; the UI displays the binding and the guard verdict.
- Serialization and reload of state belong to the engine; the compare view only shows what was stored.
- If a bundle hash is not published, the binding card keeps an honest unavailable state.
