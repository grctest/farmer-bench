# Consequence audit: grape vineyard block - gameplay UX prompt

> Adapted from `prompts/consequences/crops/19-grape-vineyard.md`. Focus: the Guided Farm experience of a vineyard block where the training system chosen at planting sets years of yield and cost.

## Player fantasy

A vineyard is a trellis you live with. You pick a training system - pergola for yield, spur-pruned for economy - and then the vines, the posts and the structure value all follow that decision for years. You want to feel the choice in the first bearing season, not just read it in a tooltip, and to tend the dormant vine with the same care you would give a fence line that has to last.

## Goals

- **Lay out the block:** acres, training system, age, load against 70%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- **Probe the weak points:** a prune outside 345-60, a thin outside 110-170, an overload, a frost night, a bearing year skipped, a training factor claimed but not consumed, a lien or a relabel.
- **See the first mark:** the stamp, the load, the record, the `FRUIT-<fieldId>-<year>` lot, structure condition, the ledger line.
- **Watch it build:** ×0.85 unpruned, the overload term, the mild 0.07 biennial correction, the training yield factor and the age term inside the clamp.
- **Trace the reach:** structure NAV, owner hours, other blocks, the fruit lot, liens, the next use of the field.
- **Carry it over:** stamps, history capped at four, age, condition, resale and an unharvested year.
- **Hear it in time:** overdue prune or thin, the expected window, next open day, a severity step after 30 late days, the enabling tool.
- **Repair at a price:** prune, thin, harvest, sell, repair or remove once, with no free restoration.
- **Meet the gate:** refused grades stay refused, liens stop sales, disposal costs money.
- **Square the ledger:** each care, harvest, sale and removal line once.

## Where it appears

- **Guided Farm:** the Crops desk vineyard card (training system, age, load, next window), the establish dialog with the training comparison, prune and thin dialogs, the harvest card, the fruit-lot sale gate, the structure panel and the remove confirmation.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `establish_perennial_block`, `get_perennial_status`, prune, thin, harvest, sell, remove) - brief.
- **AI cockpit:** vineyard, structure and lot views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the vineyard card: training system, juvenile or bearing, load, next window, structure value, lien.
2. **Choose** prune, thin, harvest, sell, repair or remove.
3. **Confirm** with owner hours, per-acre cost and the expected load or grade effect.
4. **See** the stamp, the record or the lot, plus the journal line that names the cause.
5. **Compare** the training system's actual payoff with what the establish dialog promised.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish block | Field card > Vineyard | Training system, acres | Creates `PERENNIAL-<fieldId>` and posts the 2,200,000¢/acre cost |
| Prune | Block card > Prune | Days 345-60 | Posts 28,000¢/acre and lifts the unpruned penalty |
| Thin | Block card > Thin | Days 110-170, target 70% | Posts 26,000¢/acre and eases crop load |
| Harvest | Block card > Harvest | Crew, age 3+ | Records a graded yield and creates a fruit lot |
| Sell fruit | Fruit lot > Sell | Buyer | Posts cash unless a lien or refusal blocks it |
| Repair structure | Structure panel > Repair | - | Restores condition at a cost |
| Remove block | Block card > Remove | Confirmation | Releases the structure at resale basis |

- **Control specificity:** Establish is a two-step choice - training system as named cards (pergola, spur-pruned) with side-by-side yield and cost, then a bounded acre field defaulted from the field; Prune and Thin take a day clamped to 345-60 / 110-170 as a single wrap-aware control.
- **Picker over id:** Harvest shows the crew by name and hours; Sell shows the buyer by name with the refusal reason inline; no `PERENNIAL-<fieldId>` or lot id is ever the visible label.
- **Bounds, units and defaults:** Load in % against 70%, chill hours toward 700, per-acre cost and owner hours in their units; the training factors are labelled engine values and never editable.

## Screens and panels

- **Vineyard card:** training system badge, "juvenile - first crop in N years", load against 70%, chill hours toward 700, structure condition.
- **Trellis comparison:** at establishment, pergola versus spur-pruned with their yield and cost factors side by side, labeled as engine values.
- **Season dial:** prune 345-60 wrapping the year and thin 110-170, with today's marker and days late.
- **Yield slots:** four records, advisory entries visibly excluded from the biennial mean.
- **Fruit lot card:** grade, pounds, book value, lien, buyer reply.
- **Structure ledger:** condition, resale basis, and what removal would release.
- **Empty state:** "No vineyard yet. Choose a training system when you establish; grapes crop from year three."

## Feedback and consequences

- **Before commitment:** owner hours, per-acre cost, both training factors, and the expected load or grade effect.
- **After commitment:** the stamp, the record, the structure value and the journal line.
- **Warnings:** late prune, thin closing, load over 70%, frost, `NOT_BEARING`, lien, likely refusal.
- **Never hide:** the training trade-off, the juvenile years, the ×0.85 penalty, a mild biennial dip, or a refused lot.
- **Receipt in the dialog:** after establish, prune, thin or harvest, the dialog keeps the posted stamp, the structure value change and the journal line, with a way to do another.
- **The deal before commitment:** owner hours left, per-acre cost, both training factors and the expected load change sit on the confirm step; the training comparison is shown before the cost is confirmed, and the estimated grade is marked as an estimate until the lot exists.

## Progression and unlocks

- **Year 1-2:** establish and learn the vine's two windows with no harvest.
- **Year 3:** first bearing crop, and the training system's payoff becomes legible.
- **Later:** load management, structure repair, lien-aware selling and the keep-or-remove call.

## Failure and recovery

- "The prune window closed. The crop factor drops." -> Prune late with the penalty, and set a reminder for next year.
- "Crop load is 88%. Berries will run small." -> Thin while the window is open.
- "This vineyard is juvenile; nothing to sell yet." -> The card names the first bearing year.
- "The buyer refused this lot on grade." -> Dispose at cost or try another outlet.
- "A lien blocks the sale of this lot." -> Clear the lien or wait.
- "The pergola yield factor was promised; check that it was actually applied."
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Owner hours gate the day; the capacity card lists the 4/2/2/3/2 hour costs and fails safely at the cap.
- The crew panel shows which blocks were pruned and which were skipped.
- The plan queue can stage prune -> thin -> harvest across the year with the windows marked.

## Accessibility and comfort

- Keyboard path: field list -> vineyard card -> care action -> confirm.
- The wrap window is read as "day 345 through day 60" and drawn as one dial.
- Load, chill hours, pounds and dollars are tabular with units.
- Overdue and juvenile states are icon plus words.
- Reduced motion for the structure-value trace; no flashing on frost.
- Keyboard: the season dial is one focusable control with left/right day stepping across the wrap, Escape closes each dialog and focus returns to the vineyard card.
- At 360 px the training comparison stacks as two full-width cards with no horizontal overflow, the dial stays readable as a text range, and axe reports no serious or critical violations in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** vines are woody perennials; training shapes the plant; pruning and thinning set the crop.
- **Likely misconception:** "The training system is a cosmetic skin." The establish dialog must show the pergola and spur-pruned yield and cost factors as a real trade-off.
- **First success:** choosing a system and finishing the first prune and thin inside their windows.
- **Teaching order:** training choice -> season dial -> prune -> thin -> load -> first crop -> lot -> lien -> structure.
- **Safe practice:** practice block; the comparison is previewed and the horizon note stays visible.

## Usability risks

- **Training is picked for looks** - prevention: the comparison shows both yield and cost factors before commitment; recovery: `get_perennial_profiles` repeats the trade-off later.
- **The wrapping prune window is missed** - prevention: the dial shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Crop load is mistaken for a score** - prevention: "target 70%" with the overload direction spelled out; recovery: thinning eases the bar with the grade effect shown.
- **Structure resale is mistaken for cash** - prevention: it is labeled NAV; recovery: the removal ticket shows the resale basis.
- **A training factor is shown but never consumed** - prevention: the lot card repeats the applied factor beside the grade, so a promised factor that did not apply is visible; recovery: the profile tool repeats the engine value.
- **The prune is disabled with no reason** - prevention: the button states "out of window - opens day 345" or "needs 2 owner hours" in text; recovery: the message offers the late-prune penalty path.
- **A missing yield slot reads as a failed crop** - prevention: an empty slot says "no crop yet" for a juvenile year; recovery: the card names the first bearing year.

## Emotional experience and pacing

- **Before:** the pleasure of planning a long-lived planting.
- **During:** deliberate, hands-on vine work across two seasons.
- **After:** quiet pride in a mature vineyard; a wince at a missed window.
- **Peak and ending:** the first bearing crop is the peak; selling or removing the block is the ending. Remove the feeling that the training choice was a coin flip.

## Juice and feedback moments

- **Trellis goes in** (level 2): the rows draw in the chosen style and structure value posts; reduced motion: static rows; sound: a wooden tap, opt-in.
- **Dormant prune** (level 1): the overdue chip clears and the block looks ordered; reduced motion: static; sound: none.
- **Load eased by thinning** (level 1): the bar steps toward 70%; reduced motion: final bar; sound: none.
- **First bearing crop** (level 3): the lot card opens with its grade and the training payoff is visible; reduced motion: static lot; sound: a warm low chime, opt-in.

## Open questions

- Can the training system ever be changed, or is it a permanent identity of the block?
- Should the vineyard hint at a future wine enterprise, or stay strictly a fruit lot?
- Is the 0.07 biennial dip worth surfacing, or does it only confuse?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] Both training systems show their yield and cost factors before commitment.
- [ ] The wrap-around prune window is reachable and readable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield slots and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `get_perennial_profiles` and block ids stay in a title.
- [ ] Establish shows both training systems as named options with yield and cost before commitment; acres are bounded and defaulted.
- [ ] Prune and Thin are bounded to their wrap-aware windows and show the expected load effect beside the choice.
- [ ] Each care action ends in an in-dialog receipt with the posted stamp and value change; a disabled action states its reason in text.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Training-system factors, owner-hour capacity and care windows are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.
