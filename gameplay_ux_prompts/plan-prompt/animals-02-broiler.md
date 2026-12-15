# Broiler batch - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-02-broiler.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Take a batch of chicks from the brooder to market weight in about nine weeks, nursing them through starter, grower and finisher feed and one big payday at sale - the classic "raise them well, then sell the whole batch" loop.

## Goals

- Make the batch feel like a single living unit with a clear age, weight, feed-conversion and health story.
- Teach phase feeding: the right ration at the right age, and why an abrupt switch costs gain.
- Make the one-shot sale legible: no value accrues daily; the batch is worth money only when sold at the right weight.
- Reward good brooder warmth, water, bedding and biosecurity; punish neglect visibly.
- Keep the cycle repeatable: a second batch can start right after the first.

## Where it appears

- **Guided Farm:** a Poultry card with a batch strip (age, weight, phase, FCR), a Batch detail screen, and suggestions such as "Your batch is approaching market weight - book a sale".
- **Manual:** livestock tools (`buy_livestock`, `manage_poultry`, ration, health, sale, manure) with the batch as the selected entity.
- **AI cockpit:** the model's broiler tool calls, the phase it chose, the sale decision and the resulting ledger line in the job view.

## Core loop

1. **Notice** the batch card: day of grow-out, average weight, current phase, feed conversion and any heat or health alert.
2. **Choose** - place chicks, adjust the brooder, change ration phase, treat, or sell the batch.
3. **Confirm** with a preview: cost, expected weight at sale, estimated carcass value, and the trade-off of selling now versus waiting.
4. **See** the outcome in the journal ("Batch sold at 3.5 kg average - 130¢/lb, grade A"), the inbox and the cash line.
5. **Restart** the brooder for the next batch from the empty-state card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Place chicks | Shop > Animals, or Batch > "Place batch" | Head count (300-2,500), housing | Debits cash at the published per-head price; starts the grow-out timer |
| Set brooder warmth / bedding | Batch > Home tab | Brooder settings | Warmth and dry bedding improve early survival; cold or wet bedding penalizes health |
| Move to pen | Batch > Home tab | Pen | Frees the brooder; overcrowding past capacity is refused |
| Change ration phase | Batch > Feed tab | Starter / grower / finisher | Matches feed to age; a mid-phase switch shows a 7-day transition penalty |
| Refill water | Batch > Feed tab | - | Keeps intake up; a water gap raises FCR and mortality |
| Treat / call vet | Batch > Health tab | Treatment, vet | Costs money, starts a withdrawal that blocks sale |
| Sell batch | Batch > Sell tab | Buyer (live or processing) | One settlement at graded live weight; this is the only moment value is realized |
| Spread manure | Holdings > Manure | Field, amount | Returns nutrients within setback and capacity |
| Compare sell now vs wait | Batch > Sell tab | Days to wait | Shows added feed cost against added weight value, with both sides labelled estimates |

- **Control notes:** head count is a bounded whole number (300-2,500, step 50, default 300) with the per-chick price and running total beside it; pen and buyer are pickers listing the farm's own pens and licensed buyers, never a free-text id; weight and FCR are read-only engine values with units.

## Screens and panels

- **Batch header:** chicks remaining, day N of ~63, average kg, phase chip (Starter <=21 d, Grower <=42 d, Finisher), FCR, mortality count, health meter.
- **Home:** brooder and pen cards with capacity bars, warmth gauge, bedding condition, stocking density and ventilation note.
- **Feed:** a three-step phase stepper with the active phase, the daily kg and water demand, and a warning when the player is feeding the wrong phase.
- **Growth:** a weight curve with the batch's dot, a target band for market weight (about 3.5 kg), and a "days to target" estimate.
- **Health:** disease cards, withdrawal countdown, treatment log.
- **Sell:** "Value is realized at sale" explainer, a live-weight slider-free quote table by grade, and a compare-now-vs-wait panel (feed cost per day versus weight gain per day).
- **Empty state:** "No batch in the brooder. Placing a batch costs X¢/chick and takes about nine weeks to market."

## Feedback and consequences

- **Before commitment:** placement cost, brooder capacity, expected phase schedule, feed cost per day, and sale estimate range.
- **After commitment:** journal lines for each phase change, weekly weight check-ins, and a prominent final sale line with grade and payout.
- **Warnings:** heat window incoming, brooder too cold, water empty, wrong-phase ration, withdrawal active, batch past nine weeks with FCR worsening.
- **A hard rule shown in the UI:** the batch is `live_sale_only`; it must never show a rising daily asset value. Any "worth today" figure is labelled an estimate, not a settled value.
- **The deal before the button:** the placement and sale dialogs show cash before -> after, the round cost, and the one consequence that matters - the ~nine-week grow-out or the graded live weight - with the sale quote marked "estimate until graded".
- **Receipt in the dialog:** the sale ends on a receipt with the settlement line (live weight, grade, price per lb), the money lines and "Start the next batch", not a toast.

## Progression and unlocks

- **New player:** tutorial objectives "Place your first batch" -> "Keep the brooder warm" -> "Sell at market weight".
- **Mid game:** the phase stepper and FCR readout unlock after the first batch; the incubator/hatchery tab appears with the shared poultry lifecycle.
- **Later:** multiple batches, contract buyers and the AI cockpit batch comparison unlock as the farm grows.

## Failure and recovery

- "A broiler batch must be between 300 and 2,500 chicks." -> "Adjust the count".
- "This pen is at capacity. Move or sell birds first." -> "Open pen".
- "You are feeding grower ration to starter-age chicks - gain will suffer." -> "Switch to starter".
- "This batch is under a 4-day withdrawal and cannot be sold." -> "View withdrawal".
- "Heat stress is cutting intake. Add water and ventilation now." -> "Adjust care".
- "The batch was depopulated under a disease control order. Indemnity posted; sales are blocked in the control zone." -> persistent card.
- Rejections never destroy the batch and always name the enabling action.

## Workers and automation

- Chores (feed, water, bedding, mortality pickup, health watch) appear as work orders that crew can take; the crew panel shows coverage and gaps.
- The auto feeder and egg collector-style machines are shown as assets with condition and power; the batch screen says which chores they cover and which still need a person.
- AI mode: the cockpit shows the phase decisions, the sale timing reasoning and any skipped chore.

## Accessibility and comfort

- Keyboard path from map to batch card to tabs to dialog; focus trapped in the sale confirmation.
- Phase names are spelled out in text, not just color.
- Weight and FCR use tabular figures with units; "3.5 kg" is never shown as a bare number.
- The growth chart has a text summary ("day 45: 2.4 kg, on track for day 63").
- Reduced motion turns off the weight-ticker animation; no flashing on mortality events.
- At 360 px the phase stepper, growth-chart summary and quote table wrap without horizontal scrolling; steppers and sliders are 44 px tall on touch.
- Axe is clean for serious/critical issues on the batch screen and the sale dialog; the sale control is named "Sell batch", matching its visible label, not a tool id.

## Player mental model and learnability

- **Prerequisites:** the student knows a livestock batch has a head count, an age and a weight, and that animals are sold rather than continuously cashed out.
- **Likely misconception:** the batch is worth more every day it grows. Value is realized only at sale, so the header must show weight and feed cost without a rising "worth today" figure.
- **First success:** place one 300-bird batch, keep the brooder warm for a week and watch average weight climb along the growth curve.
- **Teaching order:** placing and brooder care, phase feeding (starter, grower, finisher), health and withdrawal, then the market-weight sale.
- **Safe practice:** the empty-state card states the per-chick cost and the nine-week timeline before the first placement, and a small starter batch is the low-stakes tutorial.

## Usability risks

- **Switching ration phase late** - prevention: the phase stepper shows the active phase and its age boundary; recovery: the 7-day transition penalty is previewed and the switch can be deferred.
- **Selling under withdrawal** - prevention: the Sell tab is disabled with the days remaining shown; recovery: the withdrawal card links to the treatment log.
- **Reading the sale quote as a promise** - prevention: the quote is labelled an estimate until the graded settlement posts; recovery: the journal places estimate beside actual.
- **A withheld sale shown as an ordinary disabled button** - prevention: the Sell button carries the withdrawal chip with days remaining and the treatment that caused it; recovery: the chip opens the treatment log with each clock's end time.
- **A missing weight on a no-check-in day read as 0 kg** - prevention: the header keeps the last observed weight with its date and says "no check-in today"; recovery: a weekly weight entry action is one click away.

## Emotional experience and pacing

- **Before:** ownership and a little anxiety about 300 tiny chicks.
- **During:** a steady caretaking rhythm - warmth, water, bedding, weekly weight check-ins.
- **After:** satisfaction at a graded sale, or a sober lesson when heat or disease cut the batch.
- **Peak and ending:** the final weighing and sale settlement is both peak and ending; the empty brooder with a "start the next batch" button is the closing beat.

## Juice and feedback moments

- **Phase change** (level 2): the stepper advances and the ration icon swaps with the daily kg updated; reduced motion: instant chip swap with the new totals; sound: none.
- **Weight check-in** (level 1): the growth dot nudges along the curve inside the target band; reduced motion: numeric update only; sound: none.
- **Batch sale** (level 3): the payout counts up to the exact cents, the grade stamp lands and the cash line posts; reduced motion: final values with a highlight; sound: soft stamp, opt-in.

## Open questions

- Is a nine-week batch too long for a first livestock lesson, or does the weekly rhythm hold attention?
- Should heat and mortality alerts interrupt the player or wait in the inbox?
- Which mistake ends more first batches - wrong-phase feed or a missed withdrawal - and does the UI rank them the same way?

## Acceptance criteria

- [ ] A student can place, feed, care for and sell a batch without reading JSON or a tool name.
- [ ] Placement, ration switches and sale have a preview and confirmation.
- [ ] The sale and payout appear in the journal/inbox and are inspectable.
- [ ] The UI never shows unrealized daily value for a growing batch as if it were cash or NAV.
- [ ] The active ration phase and the phase boundaries are visible, with a warning for wrong-phase feeding.
- [ ] A mid-cycle ration switch shows the transition penalty before it is applied.
- [ ] Heat, water and bedding problems surface before the batch is lost.
- [ ] Withdrawal blocks the Sell action and gives the days remaining.
- [ ] The sale quote shows grade, live weight and price per lb, and no control can override them.
- [ ] Manure from the batch is visible and usable by the farm.
- [ ] After sale, the next batch can start from the empty state in two clicks.
- [ ] Every number (head count, kg, FCR, price per lb) is bounded, unit-labelled and defaulted where safe; the sale estimate is marked estimate until the graded settlement posts.
- [ ] The sale dialog shows cash before -> after and the grade/weight it is based on before the player commits.
- [ ] Confirming a sale ends on an in-dialog receipt with the settlement line and a "Start next batch" action.
- [ ] No engine id, JSON or raw tool name appears on the batch screen; pen and buyer are pickers with human labels.
- [ ] A test would fail if a rising "worth today" figure ever appeared for the live batch or if withdrawal stopped blocking the sale.

## Core dependencies (out of scope)

- Growth curves, FCR, mortality, heat coefficients and the exact phase boundaries are engine calibration.
- Carcass grading and the live/processing buyer gates are engine/catalog truth; the UI displays the settled grade and price.
- HPAI natural draw and control-zone rules are engine rules surfaced as events.
- Market prices for meat chickens and feed are catalog values; UI renders them.
