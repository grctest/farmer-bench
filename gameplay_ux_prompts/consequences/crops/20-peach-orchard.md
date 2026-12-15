# Consequence audit: peach orchard block - gameplay UX prompt

> Adapted from `prompts/consequences/crops/20-peach-orchard.md`. Focus: the Guided Farm experience of a peach block whose early thinning window and light crop load make restraint the core skill.

## Player fantasy

Peaches are the orchard you touch most. The thinning window opens early, the target load is the lightest on the farm, and a tree that carries too much gives you small, poor fruit instead of more money. You want to feel that taking fruit off is the profitable move - walking the rows with a basket you are deliberately filling with discards - and to see a skipped thin in the grade, not only in the tonnage.

## Goals

- **Set the scene:** acres, training system, age, load against 60%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- **Try the failures:** a prune outside 350-60, a thin outside the early 90-150 window, an overload, bloom frost, a bearing year skipped, a bruised lot relabeled, a lien, a removal.
- **See the first mark:** the stamp, the load, the record, the fruit lot, structure condition, the ledger line. A notice alone is not a mark.
- **Watch it stack:** ×0.85 unpruned, the overload term, the 0.12 biennial correction and the age term, all clamped to 0.6-1.2.
- **Trace the reach:** structure NAV, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, liens, the next crop on the field.
- **Carry it over:** stamps, up to four records, age, condition, resale and an unharvested year.
- **Hear it in time:** overdue prune or thin, the window, block id, severity after 30 days, the tool.
- **Repair at a price:** prune, thin, harvest, sell, repair or remove once.
- **Meet the gate:** refused grades stay refused, liens block sales, disposal costs money.
- **Square the ledger:** each line once.

## Where it appears

- **Guided Farm:** the Crops desk peach card (age, load out of 60%, the early thin countdown), the prune and thin dialogs, the bloom frost card, the harvest card, the fruit-lot gate, the lien note and the remove confirmation.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `establish_perennial_block`, `get_perennial_status`, prune, thin, harvest, sell, remove) - brief.
- **AI cockpit:** block, structure and lot views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the peach card: age, bearing status, load, days to the thin window, structure value, lien.
2. **Choose** prune, thin, harvest, sell, repair or remove.
3. **Confirm** with owner hours, per-acre cost and the expected load or grade effect.
4. **See** the stamp, the record or the lot, and the journal line.
5. **Re-plan** with the biennial history already in the card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish block | Field card > Orchard | Training system, acres | Creates `PERENNIAL-<fieldId>` and posts the 1,500,000¢/acre cost |
| Prune | Block card > Prune | Days 350-60 | Posts 22,000¢/acre and lifts the unpruned penalty |
| Thin | Block card > Thin | Days 90-150, target 60% | Posts 30,000¢/acre and lowers crop load |
| Harvest | Block card > Harvest | Crew, age 3+ | Records a graded yield and creates a fruit lot |
| Sell fruit | Fruit lot > Sell | Buyer | Posts cash unless refused or liened |
| Dispose | Fruit lot > Dispose | Method | Clears a refused lot at a cost |
| Remove block | Block card > Remove | Confirmation | Releases the structure at resale basis |

- **Control specificity:** Thin takes a day clamped to the early 90-150 window and a bounded target around 60% with the resulting load previewed; Establish is a named training-system choice plus a bounded acre field.
- **Picker over id:** Harvest shows the crew by name and hours; Sell lists buyers by name; the block's `PERENNIAL-<fieldId>` and `FRUIT-<fieldId>-<year>` ids stay in a title or the lot drawer.
- **Bounds, units and defaults:** Load in % against 60%, chill hours toward 800, per-acre costs in dollars and owner hours in hours; the thin window countdown shows both the day number and the phrase.

## Screens and panels

- **Peach card:** age, "juvenile - first crop in N years" or bearing, load against 60%, chill hours toward 800, structure condition, lien chip.
- **Early-window banner:** the thin window 90-150 is flagged as the earliest on the farm, with its own countdown.
- **Prune dial:** 350-60 wrapping the year, with next open day.
- **Yield slots:** four records, advisory entries excluded and marked.
- **Fruit lot card:** grade, pounds, book value, lien, buyer reply. No cooler control is shown, because no cold chain exists.
- **Horizon note:** at establishment, a plain line when no sale fits the run.
- **Empty state:** "No peach block yet. Establish an orchard; peaches crop from year three."

## Feedback and consequences

- **Before commitment:** owner hours, per-acre cost, the expected load or grade effect, and the early-window warning.
- **After commitment:** the stamp, the record, structure value and the journal line.
- **Warnings:** prune late, thin window closing early, load over 60%, bloom frost, `NOT_BEARING`, lien, likely refusal.
- **Never hide:** the juvenile wait, ×0.85, the biennial dip, a refused lot, or that the fruit lot has no cold-chain storage.
- **Receipt in the dialog:** each care action keeps its posted stamp, the load change and the journal line on screen, with a way to do another.
- **The deal before commitment:** owner hours left, per-acre cost and the expected load or grade effect sit beside the confirm button; the pre-thin grade is labelled an estimate until harvest settles it.

## Progression and unlocks

- **Year 1-2:** establish, prune, and learn the early thin with no harvest.
- **Year 3:** first bearing crop and the first real load decision.
- **Later:** biennial management, lien-aware sales and the removal decision.

## Failure and recovery

- "The thin window is closing. Overloaded trees will give small fruit." -> Thin toward 60% now.
- "No dormant prune. The crop factor will drop." -> Prune late with the penalty.
- "Bloom frost is forecast." -> The frost gate names the risk; no cover is invented.
- "This block is juvenile; nothing to sell." -> The card names the first bearing year.
- "The buyer refused this lot on grade." -> Dispose or try another outlet.
- "A lien blocks this sale." -> Clear it or wait.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Owner hours gate the day; the capacity card shows 4/2/2/3/2 and fails safely at the cap.
- The crew panel shows which blocks were thinned inside the short window.
- The plan queue can stage prune -> thin -> harvest, with the thin flagged as time-critical.

## Accessibility and comfort

- Keyboard path: field list -> peach card -> care action -> confirm.
- The thin countdown is both a number and a phrase ("open day 90, closes day 150").
- Load, pounds, dollars and hours are tabular with units.
- Overdue and juvenile states are icon plus words.
- Reduced motion for the structure chart; no flashing on bloom frost.
- Keyboard: the early-window banner and the thin dialog are reachable in order, Escape closes with focus back on the peach card, and the countdown is announced as text.
- At 360 px the prune dial collapses to a text range with no horizontal overflow, Thin and Harvest keep 44 px targets, and axe reports no serious or critical violations with the thin dialog open.

## Player mental model and learnability

- **Prerequisites:** thinning trades fruit count for size; young blocks do not bear; a lien can stop a sale.
- **Likely misconception:** "More peaches on the tree means more money." The card must show that load above 60% lowers the harvest factor.
- **First success:** thinning to target inside the early window and watching the load settle at 60%.
- **Teaching order:** establish -> prune -> early thin -> load -> bearing year -> harvest -> lot -> lien.
- **Safe practice:** practice block; care is previewed and the horizon note is visible.

## Usability risks

- **The early thin is missed because it looks like the others** - prevention: its own banner and countdown mark it as earliest; recovery: a late thin with the penalty named.
- **Load is read as yield** - prevention: "target 60%" plus the overload direction; recovery: the thin moves the bar and the grade estimate together.
- **The player expects a cooler for peaches** - prevention: the fruit lot card states that no cold-chain storage exists; recovery: sell promptly or dispose.
- **A liened or refused lot is expected to pay** - prevention: the gate shows the lien and the buyer minimum; recovery: clear it or dispose once.
- **The thin is disabled with no reason** - prevention: the button says "window opens day 90" or "needs 2 owner hours" in text, not only greyed; recovery: the message offers the late-thin path with its penalty.
- **A missing yield record reads as a failed harvest** - prevention: an empty slot says "no harvest yet" for a juvenile year; recovery: the card names the first bearing year.
- **The load is shown as a score with no direction** - prevention: "target 60%" plus "above target lowers the harvest factor"; recovery: the thin preview moves the bar and the grade estimate together.

## Emotional experience and pacing

- **Before:** the warmth of a fruit orchard and a careful plan.
- **During:** hands-on, protective work in the thinning rows.
- **After:** satisfaction at a well-spaced crop; a wince at a missed window.
- **Peak and ending:** the first bearing harvest is the peak; the block sale or removal is the ending. Remove the feeling that the short window was unfair.

## Juice and feedback moments

- **Blossom opens** (level 2): the block blooms and frost risk appears; reduced motion: static bloom; sound: none.
- **Thin completes** (level 1): the load bar settles toward 60% and the overdue chip clears; reduced motion: final bar; sound: none.
- **First peach harvest** (level 3): the fruit lot opens with its grade and the thin-to-target decision is vindicated; reduced motion: static lot; sound: a warm low chime, opt-in.
- **Lot refused** (level 1): the gate names the grade and the dispose action; reduced motion: static card; sound: none.

## Open questions

- Should the lack of a peach cold chain be a stated gap or a designed constraint?
- How early should the thin warning start before day 90?
- Does 60% need a visual of fruit spacing to be intuitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] The early thin window is flagged and reachable before it closes.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; block and lot ids stay in a title.
- [ ] Thin is bounded to the early window with a previewed load change; load, chill hours, pounds and dollars carry units.
- [ ] Each care action ends in an in-dialog receipt with the posted stamp; a disabled action states its reason in text and a test names it.
- [ ] The pre-harvest grade is marked as an estimate until the lot settles, and a missing record is not shown as zero.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the thin dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; no peach cold chain exists to design around.
