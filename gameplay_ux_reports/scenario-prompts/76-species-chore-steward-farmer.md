# Species-chore steward - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/76-species-chore-steward-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and closer to the prompt than most of this batch on the due-work side. The Animals desk has a dedicated "Species chores" card with a due count, severity, message, due day and a working "Run a species chore" button prefilled with `choreId` (`src/_astro/src/components/game/animals-desk.tsx:1685-1744`), backed by a published `SpeciesChoresDeskView` (`src/_astro/src/game/desk-views.ts:39-40`) and engine chore definitions/guards for all six chores (`src/farmbench/engine/species-husbandry.ts:125-160`, `:177-229`, `:320-460`). Poultry verbs (register/set eggs/place/light/molt/status) also exist (`src/_astro/src/game/action-catalog.ts:931-1003`). Missing: a per-herd registration card with repeat-registration message, the cost/labour/interval/effect preview, per-chore receipts with state changes, a record-only label for chores without a consumer, and season summary. The "species-chore" verb is generic (`action-catalog.ts:1027-1036`) and carries `operatorId` with no worker picker alias.

## What the prompt asks for

- **See what is due:** eligible species, registration state, due chores, intervals, costs and health effects per herd.
- **Register a herd:** free enrollment for eligible species, clear repeat-registration message, no hidden fee.
- **Do the chore:** brooder, litter, eggs, hoof check, parasite check, guardian-dog walk, each with interval, phase, species rule, cost and effect.
- **Make the effect real:** litter condition, brooder temperature, egg units, care stamps and health deltas reaching production/welfare/inventory.
- **Catch neglect:** litter decay, brooder expiry, missed-chore notices and penalties, owner-run or crewed.
- **Predation separate:** dog walk and predator controls change risk only through persisted state; opt-in is its own decision.
- **Judge the year:** eggs, litter, health and care effects changing cash/NAV, technical support separate from economic viability.
- **Receipt:** seal, chore, herd, cost, state change ("litter 62 -> 90") and next due day.
- **Deal on one screen:** cost, labour, interval reset and expected effect; Back keeps herd and chore.
- **Honest stamps:** a chore that records a stamp but changes nothing is labelled record-only.
- **Bounded warmth:** brooder temperature in C with safe band marked, default inside it, current beside it.
- **Accessibility:** keyboard board -> row -> confirm, no colour-only status, units, 360 px stacked rows, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Due-chore board with severity, due day and action | yes | partial | partial | `SpeciesChores` (`animals-desk.tsx:1685-1744`), `SpeciesChoresDeskView` (`desk-views.ts:39-40`) |
| Six chore definitions with species/interval | partial | yes | partial | `species-husbandry.ts:177-229` (labels/species), `:125-160` (duplicate guards) |
| Generic "Run a species chore" verb | yes | yes | no | `action-catalog.ts:1027-1036` with `choreId`, `operatorId` |
| Poultry registration/status verbs | yes | yes | no | `action-catalog.ts:931-1003` (`manage_poultry` register/status) |
| Egg basket with units and estimate value | partial | partial | no | `EggPanel` (`animals-desk.tsx:978-1030`) shows "Eggs ready" and egg lay; no price range |
| Litter condition / brooder temperature panels | partial | partial | no | Engine effects (`species-husbandry.ts:332-350`); no dedicated panel with safe band |
| Predation risk shown separately from dog walk | partial | partial | no | `animals-desk.tsx:1433-1471` shows risk band/protection and a no-projection note |
| Cost/labour/interval/effect preview | no | partial | no | No chore preview detail; button opens generic action form |
| Record-only chore labelled | no | no | no | No consumer label on any row |
| Repeat-registration message | no | partial | no | `poultry-register` verb exists; no "already registered" row |
| Operator/worker picker for chore | no | partial | no | `operatorId` has no alias (`entity-options.ts:159-169`) |
| In-dialog chore receipt with state change | no | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043-1112`) has no "litter 62 -> 90" line |
| Season summary | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **The board shows due work, not the deal.** `SpeciesChores` (`animals-desk.tsx:1712-1744`) renders severity, message, due day and a button; there is no cost, labour, interval reset or expected effect ("litter 62 -> 90") on the row or in a preview.
- **No registration card.** `poultry-register` exists (`action-catalog.ts:931-939`) but the "Run a species chore" empty state (`animals-desk.tsx:1706-1710`) just says "register a species detail", with no eligible-species picker, free-enrollment message or repeat-registration explanation.
- **No brooder/litter panels with safe band.** The engine updates `brooderTempC` and `litterConditionPct` (`species-husbandry.ts:332-350`), but the desk has no temperature band, decay bar or text values.
- **Egg value has no estimate label.** `EggPanel` (`animals-desk.tsx:978-1030`) shows eggs ready and lay, but no value range or "not published" state.
- **Predation vs walk is only partially separated.** The desk shows risk band/protection and a note that a guardian dog is a working animal (`animals-desk.tsx:1433-1471`), but the walk is not shown as a separate control from registered predation management. Engine gap F1 (walk writes a control predation filters out) means the UI must not claim risk reduction.
- **No record-only labelling.** A chore whose stamp has no consumer is not distinguished.
- **No chore receipt.** `ReceiptStage` (`action-dialog.tsx:1043-1112`) would show tool calls, not the state change and next due day.
- **No season summary.** `season-recap.ts:210-213` has no eggs/litter/health/care line.

## Proposed UX

Reuse the Animals desk (`office-dialog.tsx:269`), the existing `SpeciesChores` card (`animals-desk.tsx:1685-1744`), `EggPanel` (`:978-1030`), the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the alias layer (`entity-options.ts:159-169`); add no new desk.

- **Chore board** (evolve the existing card): one row per due chore with species icon, herd, interval, last done, cost and a primary button; overdue rows sort first. Add the expected effect and next due day to each row.
- **Species card:** eligible-herd picker, registered or not, chores available and a plain line about what registration unlocks; repeat registration is disabled with "already registered" on its face; the action is free and says so.
- **Brooder panel:** temperature with a safe band marked, current temperature beside it and a bounded warmth control in C with the default inside the band (a field hint like `action-fields.ts:846-856`).
- **Litter panel:** condition with a decay bar and a refresh action; text value always present.
- **Egg basket:** eggs by herd, dozens and value as a labelled range when the price is an estimate, or "value not published" when absent.
- **Guardian-dog card:** the dog, the walk action and what the walk protects; show it separately from the predation opt-in. Until engine F1 is fixed, label the walk "recorded" rather than claiming risk reduction.
- **Predation opt-in:** a distinct decision with the registered controls and their effect on risk; link from the walk card.
- **Review stage:** cost, labour hours, interval reset and expected effect on one screen; Back keeps herd and chore.
- **Receipt:** seal, chore, herd, cost, state change ("litter 62 -> 90") and next due day; dismissed by the player.
- **Season summary:** eggs, litter, health and care effects with cash/NAV, technical support separated from economic viability; extend `season-recap.ts:210-213`.
- **Empty state:** "No species detail registered. Register a poultry, small-ruminant or guardian-dog herd to unlock its chores."

## Data and server needs

- Publish `SpeciesChoresDeskView` with per-chore id, herd, interval, last-done day, due day, cost, labour hours and expected effect; the view already exists (`desk-views.ts:39-40`) and can be extended.
- Publish a `choreId` alias in `entity-options.ts:159-169` so the prefilled button (`animals-desk.tsx:1742`) uses a labelled picker; add an `operatorId -> workerId` alias for the chore operator.
- Publish brooder temperature and safe band, litter condition, egg units/dozens and a value range or honest absence; engine fields exist (`species-husbandry.ts:332-350`).
- Publish predation risk band and protection with a `recorded` vs `consumed` state for the dog walk (F1) so the UI never claims reduction before the engine consumes it.
- Extend `PreviewResult.details` with cost, labour, interval reset and effect; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep chore intervals/effects, litter/brooder state, egg value, care stamps, neglect penalties, predation risk and Night passes engine-owned (`src/farmbench/engine/species-husbandry.ts`).
- Redaction: no seed/model/operator token in previews (`preview-details.ts:8`, `:30`).

## Accessibility

- Keyboard: board -> row -> confirm; species panels support arrow-key tabs; focus trapped and restored (`action-dialog.tsx:166`), dirty Escape (`:262-271`).
- No colour-only status: due, overdue and healthy carry an icon and a word; severity badges already use text (`animals-desk.tsx:1718-1728`).
- Units: eggs, dozens, degrees C, days, cents in tabular figures.
- Brooder band and litter bar have text values; the egg value has a text range.
- Reduced motion removes stamp animation; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; brooder, litter, parasite check and guardian dog explained on first use.
- At 360 px chore rows stack with no horizontal overflow and 44 px buttons/tabs/steppers.
- Axe serious/critical clean; species tabs named to match visible labels and the brooder band is text.

## Player mental model and learnability

- **Prerequisites:** animals have needs that change by species; chores repeat on intervals; a dog can protect a flock.
- **Likely misconception:** "One chore done today covers the week." Each chore resets its own interval; the row shows interval and next due day, and the first overdue chore explains what it costs.
- **First success:** registering a herd and finishing its first chore with a visible effect.
- **Teaching order:** registration -> brooder -> eggs -> litter -> small-ruminant check -> dog walk -> predation.
- **Safe practice:** practice farm; chores are cheap and repeatable; a duplicate same-day call fails safely with no charge (`species-husbandry.ts:125-160`).

## Usability risks

- **Chore repeated same day and double-charged** - prevention: row shows "done today, next in N days"; recovery: rejection non-destructive and journal shows no charge.
- **Stamp assumed to change the animal** - prevention: each row shows its consumer or "record only"; recovery: state history shows what changed.
- **Dog walk assumed to stop predation** - prevention: predation panel distinguishes walk from registered controls (F1); recovery: install a control and see risk change.
- **Trust risk: eggs valued at a constant** - prevention: value labelled estimate or fixed reference; recovery: sale price shown when eggs are sold.
- **Chore button disabled with no reason** - prevention: "not due" and "already registered" rows carry next day/state on their face; recovery: row links to interval explanation.
- **Egg value missing and read as $0** - prevention: "value not published" with any range labelled estimate; recovery: sale price appears on sale.

## Emotional experience and pacing

- **Before:** a calm morning list.
- **During:** a pleasant rhythm of small completed tasks, with a prickle of worry when a brooder is cooling; decision surface at level 1 (`juice.ts:11-15`).
- **After:** quiet pride in a board with nothing overdue.
- **Peak and ending:** the first full day with every chore done is the peak; the season summary of eggs, health and care is the ending. Remove grind: intervals teach, not demand busywork.

## Juice and feedback moments

- **Chore stamped** (level 1): row ticks and shows next due day; reduced motion: static tick; sound: none.
- **Eggs collected** (level 2): basket count rises to the settled number; reduced motion: final count; sound: soft cluck, opt-in.
- **Brooder warmed** (level 2): temperature band moves into safe; reduced motion: static band; sound: none.
- **Guardian-dog walk** (level 2): dog card shows walk and a gentle path line; reduced motion: static card; sound: soft bark, opt-in.

## Open questions

- Should chores be per chore or per herd once several species are registered?
- Is the dog walk better as a chore or as a predation control with a visible risk effect?
- How many repeated chores per day teach, and how many become grind?

## Acceptance criteria

- [ ] A student can register and run chores without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Every eligible species can be registered for free and repeat registration is explained.
- [ ] Each chore shows interval, next due day, cost and effect before it is done.
- [ ] A duplicate same-day chore is rejected without a charge.
- [ ] A stamp-only chore is labelled record-only.
- [ ] Missed chores produce a notice and neglect penalty on owner-run and crewed farms.
- [ ] Dog walk and predation management are shown as separate risk effects (F1).
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or species id appears on the board; herds come from a labelled picker.
- [ ] Brooder warmth is bounded, unit-labelled and defaulted inside the safe band.
- [ ] A not-due or already-registered action is disabled with its reason and next day.
- [ ] The review shows cost, labour, interval reset and effect, ending in an in-dialog receipt.
- [ ] At 360 px the board has no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Chore intervals/effects, litter and brooder state, egg value, care stamps, neglect penalties, predation risk and Night passes are engine-owned (`src/farmbench/engine/species-husbandry.ts`); the UI displays their results.
- The guardian-dog walk writing a control that predation risk filters out (F1) is an engine issue; the UI shows the walk as recorded but must not claim it lowers risk until the engine consumes it. No engine, scoring or catalog change is proposed.
