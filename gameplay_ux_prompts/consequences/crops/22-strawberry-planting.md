# Consequence audit: strawberry planting block - gameplay UX prompt

> Adapted from `prompts/consequences/crops/22-strawberry-planting.md`. Focus: the Guided Farm experience of the one perennial block that fruits in year one - at a provisional, haircut value.

## Player fantasy

Strawberries are the quick win: the only planting that gives a new player a harvest inside a normal run. But the number you see is provisional - a cautious estimate with a haircut - and you want to feel the difference between a settled price and a hopeful one. You tend the rows, pick in the first year, and sell with your eyes open about what is verified and what is not.

## Goals

- **Set the scene:** acres, training system, age, load against 75%, prune and thin stamps, four yield slots, structure resale, register tolerance, cash, NAV.
- **Try the failures:** a prune outside 340-60, a thin outside 90-150, an overload, frost, a bearing year skipped, an unhaircut price demanded, a relabel or lien, a removal.
- **See the first mark:** the stamp, the load, the provisional lot tags, structure condition, the ledger line.
- **Watch it stack:** ×0.85 unpruned, the overload term, the 0.05 biennial correction and the age term inside the clamp.
- **Trace the reach:** structure NAV, owner hours, other blocks, the provisional fruit lot, liens, the next crop on the field.
- **Carry it over:** stamps, four records, age, condition, resale, provisional tags and an unharvested year.
- **Hear it in time:** overdue prune or thin, the window, block id, the provisional issue and the tool.
- **Repair at a price:** prune, thin, harvest, sell, repair or remove once.
- **Meet the gate and the haircut:** the lot sells only at haircut book value; no caller label removes it and no outlet pays the unhaircut number.
- **Square the ledger:** each line once.

## Where it appears

- **Guided Farm:** the Crops desk strawberry card (age, "bears this year", load out of 75%, next window), the provisional badge on the lot, the prune and thin dialogs, the harvest card, the fruit-lot gate with its haircut line, and the remove confirmation.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `establish_perennial_block`, `get_perennial_status`, prune, thin, harvest, `sell_perennial_fruit`) - brief.
- **AI cockpit:** block and provisional-lot views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the strawberry card: age, bearing status, load, next window, structure value, provisional badge.
2. **Choose** prune, thin, harvest, sell, repair or remove.
3. **Confirm** with owner hours, cost, the expected grade effect and the haircut on any sale.
4. **See** the stamp, the provisional lot and the journal line.
5. **Decide** whether to sell at the haircut now or hold, knowing the tag persists.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish block | Field card > Planting | Training system, acres | Creates `PERENNIAL-<fieldId>` and posts the 600,000¢/acre cost |
| Prune | Block card > Prune | Days 340-60 | Posts 12,000¢/acre and lifts the unpruned penalty |
| Thin | Block card > Thin | Days 90-150, target 75% | Posts 18,000¢/acre and lowers crop load |
| Harvest | Block card > Harvest | Crew | Creates a provisional `FRUIT-<fieldId>-<year>` at age 1 |
| Sell fruit | Fruit lot > Sell | `sell_perennial_fruit` | Posts haircut book value and re-discloses the provisional tag |
| Dispose | Fruit lot > Dispose | Method | Clears a refused lot at a cost |
| Remove block | Block card > Remove | Confirmation | Releases the structure at resale basis |

- **Control specificity:** Establish is a named training-system choice plus a bounded acre field; Prune and Thin take a day clamped to 340-60 / 90-150 as one wrap-aware control, and Thin previews the load against 75%.
- **Picker over id:** Harvest shows the crew by name and hours; the sale uses the single `sell_perennial_fruit` outlet shown as "Sell fruit (haircut applies)", never the tool name; lot ids stay in a title.
- **Bounds, units and defaults:** Load in % against 75%, chill hours toward 400, pounds and book value in their units, the haircut as a percent with the dollar amount beside it; the unhaircut value is shown but marked not payable.

## Screens and panels

- **Strawberry card:** age, "bears this year", load against 75%, chill hours toward 400, structure condition and resale, provisional badge.
- **Provisional card:** "First-year yield and price are provisional (`FAST_BEARING_PERENNIAL_PROVISIONAL`). The sale applies a haircut from the source register; the unhaircut value is shown for transparency only."
- **Season dial:** prune 340-60 wrapping the year and thin 90-150, today's marker, next open day.
- **Yield slots:** four records, advisory entries excluded and marked.
- **Fruit lot card:** grade, pounds, book value, haircut percent, unhaircut value (clearly not payable), lien, buyer reply.
- **Empty state:** "No strawberries yet. Establish a planting; it is the one block that can bear this year."

## Feedback and consequences

- **Before commitment:** owner hours, per-acre cost, the provisional disclosure, and the expected haircut at sale.
- **After commitment:** the stamp, the provisional lot and the journal line.
- **Warnings:** prune late, thin closing, load over 75%, frost, provisional lot, lien, likely refusal.
- **Never hide:** the haircut, the provisional constant id, the unhaircut value's non-payable status, ×0.85, or a refused lot.
- **Receipt in the dialog:** the sale keeps its ticket - book value, haircut, net, provisional tag - on screen with "Do another", never a toast.
- **The deal before commitment:** owner hours left, cost, the expected grade effect and the haircut at sale sit beside the confirm button, with the haircut percent applied in the preview rather than discovered at settlement.

## Progression and unlocks

- **First year:** establish, prune and thin, harvest and sell at the disclosed haircut.
- **Second season:** compare the haircut sale with holding, and watch the stand age.
- **Later:** replant decisions as the stand declines, and reading the register tolerance.

## Failure and recovery

- "No dormant prune. The crop factor will drop." -> Prune late with the penalty.
- "Load is above 75%. Berries will run small." -> Thin while the window is open.
- "This lot is provisional. It sells at book value after the haircut." -> Sell with the tag shown, or hold.
- "The buyer refused this lot on grade." -> Dispose or try another outlet.
- "A lien blocks this sale." -> Clear it or wait.
- "You asked for the unhaircut value. No outlet pays it." -> The gate explains the register constant.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Owner hours gate the day; the capacity card shows 4/2/2/3/2 and fails safely at the cap.
- The crew panel shows which blocks were pruned and thinned.
- The plan queue can stage prune -> thin -> harvest -> sell, with the provisional tag on the sale step.

## Accessibility and comfort

- Keyboard path: field list -> strawberry card -> care action -> harvest -> sale.
- Load is a percent with the 75% target; the haircut is a percent with dollar amounts beside it.
- Provisional status is icon plus words, never colour alone.
- Reduced motion for the structure chart; no flashing on frost.
- Plain copy for provisional, haircut and lien, with first-use tooltips.
- Keyboard: establish -> prune/thin -> harvest -> sale is tabbable end to end; Escape closes the sale gate with a discard guard, and focus returns to the strawberry card.
- At 360 px the provisional card pairs the haircut and unhaircut amounts without horizontal overflow, Sell and Dispose are 44 px targets, and axe reports no serious or critical violations with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** perennials can be assets before they are crops; this one can fruit in year one; a price can be an estimate.
- **Likely misconception:** "The lot is worth the unhaircut number shown." The provisional card pairs the two numbers and marks the unhaircut one as not payable, so the haircut reads as honesty rather than a bug.
- **First success:** the first-year harvest and the sale ticket that shows the haircut clearly.
- **Teaching order:** establish -> provisional disclosure -> prune and thin -> first-year harvest -> haircut sale -> second season.
- **Safe practice:** practice planting; the sale is previewed with the haircut before it settles.

## Usability risks

- **The haircut is read as a bug** - prevention: the provisional card names the register constant and explains the estimate; recovery: the sale ticket repeats the haircut line.
- **The unhaircut value is treated as reclaimable** - prevention: it is visually secondary and labeled not payable; recovery: the refusal at every outlet explains why.
- **Load is read as a score** - prevention: "target 75%" with the overload direction; recovery: the thin moves the bar toward target.
- **A liened lot is expected to pay** - prevention: the gate shows the lien; recovery: clear it or wait.
- **A missing haircut value reads as a full payout** - prevention: the lot card says "haircut not yet quoted" rather than showing 0% or the full amount; recovery: the sale preview applies the register value before settling.
- **Sell is disabled with an invisible reason** - prevention: the button states "provisional tag pending" or "lien active" in text; recovery: the gate names the action that releases it.
- **The provisional badge is colour alone on the lot** - prevention: the badge is a word plus an icon carried into the accessible name; recovery: the ticket repeats the tag.

## Emotional experience and pacing

- **Before:** eager - finally something that bears this year.
- **During:** hands-on care with a hopeful eye on the lot.
- **After:** satisfaction at a harvest, tempered by the honest haircut.
- **Peak and ending:** the first-year harvest is the peak; the haircut sale ticket is the ending. Remove the feeling of being cheated by a discount.

## Juice and feedback moments

- **First berries colour** (level 2): the block card turns red-green and the provisional badge appears; reduced motion: static card; sound: none.
- **Harvest into a lot** (level 2): the pound count settles and the haircut chip shows; reduced motion: final count; sound: a soft basket rustle, opt-in.
- **Haircut sale settles** (level 3): book value, haircut and net land on one ticket with the provisional tag; reduced motion: final ticket; sound: a quiet register chime, opt-in.
- **Second season opens** (level 2): the card carries its history forward; reduced motion: static history; sound: none.

## Open questions

- Is the haircut fixed, or does it vary with the register tolerance shown to the player?
- Is a one-year bearing block better as a tutorial crop or as a real investment choice?
- How much of the unhaircut value should be visible at all, if it can never be paid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The provisional status and haircut are disclosed before establishment and again at sale.
- [ ] The unhaircut value is never presented as payable at any outlet.
- [ ] The first-year bearing gate works and the lot carries its provisional tags.
- [ ] Prune and thin windows, including the wrap, are reachable and shown.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, provisional tags and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `FAST_BEARING_PERENNIAL_PROVISIONAL` and `sell_perennial_fruit` stay in a title or disclosure.
- [ ] The haircut is applied in the sale preview and repeated on the in-dialog ticket; the unhaircut value is never shown as payable.
- [ ] Load, chill hours, pounds and dollars carry units; a missing haircut quote is stated, not shown as zero or full.
- [ ] A disabled Sell states its reason in text; a test names the reason and the release action.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- The provisional haircut comes from the source register, not the UI; the register tolerance is engine truth.
- Owner-hour capacity and care windows are engine truth; buyer grades and lien rules are engine truth.
