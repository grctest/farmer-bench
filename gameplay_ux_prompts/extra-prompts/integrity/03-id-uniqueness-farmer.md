# Id-uniqueness farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/03-id-uniqueness-farmer.md`. Focus: the Guided Farm / evidence-view experience of ids staying unique across sell and re-buy pivots.

## Player fantasy

You are the operator who keeps the farm's identity book. Every animal, machine and notice has a name that must never be reused. You sell a pen of livestock and buy it back - and you want to see fresh ids minted, not the ghosts of the ones you sold.

## Goals

- **See every collection:** the twelve id collections plus machine and operator ids, each with its uniqueness promise.
- **Understand retirement:** selling frees an array slot but must not free an id.
- **Re-buy safely:** new livestock and machines receive new ids even when the array length returns to its old size.
- **Keep notices fresh:** a notice minted after a pivot still gets a new id.
- **Check across collections:** one id must not appear in two places.
- **Leave evidence:** a seeded year with a sell/re-buy pivot shows no recycled id at any validated tick.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Identity Registry, the pivot timeline, the collision card, and the run report's id section.
- **Manual:** the read-only registry table and the sell/buy entity pickers - brief.
- **AI cockpit:** the job view's minted-id rows and any duplicate-id rejection - brief.

## Core loop

1. **Notice** the registry: collection rows with active, retired and minted counts, plus a "last minted" id.
2. **Choose** a sell pivot: sell a group of livestock and one machine; the ticket says "ids retired, not freed".
3. **Confirm** a re-buy after the dialog previews "new ids will be minted; no retired id will be reused".
4. **See** the registry update: active counts back to their old size, minted total higher, retired list longer, no collision.
5. **Plan** next: open the pivot timeline and the per-tick check, or export the evidence.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Identity Registry | Integrity desk > Identity Registry | - | Collection rows with active, retired and minted counts |
| Sell a group | Livestock or Machines > Sell | Group | Entities removed; their ids marked retired |
| Re-buy a group | Market > Buy | Group | New ids minted and tagged "new" |
| Mint a notice | Event or inbox > Notice | Event | A fresh notice id after any pivot |
| Run cross-collection check | Registry > Check all | - | Collision list across 12 collections plus machine/operator |
| Run per-tick check | Registry > Tick check | Day | Duplicate-id verdict for that validated tick |
| Export id evidence | Registry > Export | Season | Pivot timeline and id sets per tick |
| Choose a collection | Registry table | Collection | Picker of the twelve collections plus machines and operators, never a raw collection key |
| Choose a tick | Per-tick strip | Day | Bounded day picker within the season; the strip states "collections checked: n of 14" before running |

## Screens and panels

- **Registry table:** collection, active, retired, minted total, highest id, and a uniqueness badge.
- **Pivot timeline:** sell and re-buy events with counts before and after, and the ids minted in between.
- **Collision card:** the shared id, both collections, both owners, and the day it appeared.
- **Notice card:** notice id, its base, and the dedup result after the pivot.
- **Per-tick strip:** day, collections checked (for example 14 of 14), and duplicates found.
- **Empty state:** "No ids minted yet. Your first animal or machine will start the registry."

## Feedback and consequences

- **Before commitment:** the sale ticket says "3 livestock will be removed. Their ids stay retired." The buy dialog says "3 new ids will be minted."
- **After commitment:** the registry delta appears in the journal - "Bought 3 livestock: ids L-101 to L-103 (new)".
- **Warnings:** "An id was reused after a pivot" is a red card with both owners, never a toast that fades.
- **Never hide:** a retired id still referenced by another record, or a collision between collections.
- **Deal visible before commitment:** the sale ticket and the buy dialog state the id consequences before commit ("3 ids retired and kept", "3 new ids will be minted"); the per-tick check names the collections it will check.
- **In-dialog receipt:** after a re-buy, the registry keeps a receipt with the minted id range, the retired ids kept and the new minted total; after a check, a stamped "14 of 14 collections, 0 duplicates" or the collision list - until dismissed.

## Progression and unlocks

- **New player:** the registry appears after the first sale of an animal, with one collection.
- **Mid game:** all collections plus the pivot timeline after the first re-buy.
- **Later:** the cross-collection check and the per-tick evidence after one full season.

## Failure and recovery

- "Re-buy blocked: id L-042 is still referenced by a pledge. Release the reference or choose another pen." -> release or pick another.
- "Duplicate id found: machine M-7 and operator O-7 both use id 7." -> open the collision card and file the finding.
- "The per-tick check did not run on day 212." -> shown as "not checked", never as a pass.
- Every blocked action keeps the farm unchanged and stays in the journal.

## Workers and automation

Machines appear in the registry as their own collection, and an operator id covers the crew. No automation mints ids on the player's behalf; a re-buy is always the player's action.

## Accessibility and comfort

- Ids are monospace, grouped and copyable; the display name is always shown beside the raw id.
- The registry is a keyboard table; the collision card is reachable from its row with Enter.
- Uniqueness state is icon + word, never colour alone; "retired" and "new" have distinct labels.
- Reduced motion: the pivot timeline updates without sliding; sound is opt-in.
- Plain words - "sold", "bought", "reused" - come before collection names.
- Keyboard path: registry rows are reachable in order, Enter opens a collection or the collision card, Escape returns focus to the row.
- 360 px: the registry table collapses to per-collection cards with labelled counts and no horizontal overflow; Check all and Export are 44 px targets, axe reports no serious/critical violations, and the uniqueness badge's name includes "14 of 14 collections checked", matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows each animal or machine is a distinct object with an id.
- **Likely misconception:** selling an animal frees its id for the next purchase. The registry shows a retired list and the buy dialog promises new ids.
- **First success:** selling one animal, buying one back, and seeing a different id.
- **Teaching order:** registry -> sell pivot -> re-buy pivot -> notice path -> cross-collection check.
- **Safe practice:** the probe runs on a practice snapshot; the live farm's ids are never reused to prove a point.

## Usability risks

- **A reused id looks like the old animal** - prevention: the "new" tag and the retired list; recovery: open the pivot timeline.
- **Equal counts hide a collision** - prevention: the cross-collection check compares ids, not lengths; recovery: the collision card.
- **A notice collides after a pivot** - prevention: a fresh-id stamp on every notice; recovery: the notice drawer.
- **Trust risk:** a green uniqueness badge that only checks one collection - prevention: "collections checked: 14 of 14"; recovery: run the full check.
- **A missing check read as a pass** - prevention: "not checked" is a third state, never a green badge; recovery: run the tick check for that day.
- **A disabled re-buy with an invisible reason** - prevention: the buy control stays visible with "id still referenced by a pledge"; recovery: release the reference or pick another pen.
- **An id shown as decoration** - prevention: the display name comes first and the id one layer down; recovery: the pivot timeline explains each minted id.

## Emotional experience and pacing

- **Before:** curiosity - the pivot is a small experiment.
- **During:** careful comparison as counts shrink and grow again.
- **After:** confidence when every new id is genuinely new.
- **Peak and ending:** the peak is the re-buy that mints a fresh id; the ending is an exported registry with no collisions.

## Juice and feedback moments

- **New id minted** (level 1): the id appears with a small "new" tag; reduced motion: instant; sound: none.
- **Pivot completes clean** (level 2): the timeline row closes with before and after counts; reduced motion: static row; sound: one soft confirmation, opt-in.
- **Collision found** (level 2): the amber card holds both owners; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should students see raw ids, or only names with ids one layer down?
- How many collections before the registry needs grouping or search?
- Should retired ids remain visible for the whole season, or only in the pivot evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Sell then re-buy mints new ids and never reuses a retired one.
- [ ] The cross-check covers all twelve collections plus machine and operator ids.
- [ ] A collision names both owners and both collections.
- [ ] A tick where the check did not run is shown as "not checked", never "passed".
- [ ] No raw collection key or JSON appears on the registry; ids are monospace and always paired with a display name.
- [ ] The uniqueness badge states how many collections were checked.
- [ ] The sell and buy dialogs state the id consequences before commitment, and the registry receipt names the minted id range after.
- [ ] The registry works at 360 px without horizontal overflow and the collision card returns focus to its row.
- [ ] A test names the pivot rule: sell then re-buy mints new ids and no retired id is reused.

## Core dependencies (out of scope)

- Id minting and uniqueness across collections are engine authority; the UI displays the sets and the verdict.
- Notice deduplication is engine-owned; the notice card shows its result rather than computing a new id.
- If the engine does not expose a collection, the registry shows "not available" instead of an empty row that looks unique.
