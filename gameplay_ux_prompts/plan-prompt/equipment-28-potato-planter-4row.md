# Potato planter (4-row) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-28-potato-planter-4row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the potato specialist on a student farm: timing the seedbed, loading seed, and watching rows of potatoes go in at the right population before the window closes. The planter should feel like a precise, satisfying tool that rewards preparation and punishes rushing.

## Goals

- Make the planter understandable as a complete machine: buy/lease, attach, calibrate, plant, maintain, store for winter, keep or sell.
- Let the player plan 28 days ahead so the planter actually arrives before the potato planting window.
- Show seed, nitrogen and soil conditions as concrete numbers before the player commits a field.
- Make a bad planting (late, cold, crusted, miscalibrated) produce a visible, explainable stand and quality result, not a silent one.
- Teach the real trade-off: an expensive specialist machine versus hiring the work done.

## Where it appears

- **Guided Farm:** Shop card "Potato planter (4-row)"; a Plan-queue chore "Plant potatoes"; the field quick-action panel when a potato field is selected; the Inbox; the journal; the suggestion strip ("Order the planter 28 days before your potato window").
- **Manual:** Machinery domain tool forms for buy, lease, configure, calibrate, plant, service, repair, lay up, sell; the machine picker; the field/work-order form.
- **AI cockpit:** In the job trace, the planter decision should be readable as a sequence: order → wait for delivery → attach → calibrate → seed/N purchase → plant → service → lay up → sell. Cockpit shows alerts, refusals and the final economics.

## Core loop

1. **Notice** the potato window approaching and the planter's 28-day delivery lead.
2. **Choose** buy, lease or hire; compare the price, residual and lease figures.
3. **Confirm** the order with an arrival date, then prepare the tractor, operator, seed and nitrogen.
4. **See** the planter arrive, attach, and report a calibration state.
5. **Plant** a field and watch the pass progress, seed hopper level, acres done, and stand estimate.
6. **Review** the journal entry: acres planted, seed used, population error, fuel, hours and wear.
7. **Decide** what is next: service, repair, another field, or winter lay-up.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy planter | Shop → Equipment → Potato planter | Payment (cash), delivery date preview | Planter owned after the 28-day lead; cash down; asset in Holdings |
| Lease planter | Shop → Equipment → lease tab | Lease term preview | Planter usable for the season after the same lead; monthly lease cost posted |
| Compare with custom hire | Shop card "Hire a contractor" | Acres to plant | Side-by-side quote: own vs lease vs hire |
| Attach and configure | Machine detail → Configure | Tractor (150 hp+), operator, crop = potato | Saved setup with attach time (0.5 h) and travel time |
| Calibrate | Machine detail → Calibrate | Seed size, target population | Calibration status: OK / due / overdue; population-error preview |
| Buy seed potatoes | Shop → Inputs | Acres × 2,200 lb/ac | Seed lot reserved in inventory |
| Buy nitrogen | Shop → Inputs | Acres × 200 lb/ac recommendation | Fertiliser in inventory |
| Plant | Field → quick action → Plant potatoes | Field, planter, tractor, operator | Work order queued; pass completes; journal entry |
| Service | Machine detail → Service | Service option | Hours reset, cost posted |
| Repair | Machine detail → Repair | Full / express / yard repair | Condition restored after downtime |
| Lay up | Machine detail → Winter lay-up | Storage building | Planter stored; cannot be hitched until un-laid |
| Sell / auction | Machine detail → Sell | Private sale or auction | Cash proceeds, fees shown first |

- **Control specificity:** Calibrate pairs a seed-size select (small / medium / large cut seed, each with its target population band) with a target-population stepper in plants/ac bounded to what the 4-row planter can hold; Configure is a tractor picker that greys out tractors under 150 hp with the reason "Needs 150 hp" written beside them.
- **Bounds, units, defaults:** seed quantity defaults to acres × 2,200 lb/ac and nitrogen to acres × 200 lb/ac, both whole lb with a unit chip and an editable override; the arrival date is read-only, derived from the 28-day lead, and never typed.
- **Picker over id:** field (filtered to potatoes), planter, tractor and operator are all chosen from the farm's lists with human labels and current state (acres, hp, hours used); no machine or worker id is ever typed.

## Screens and panels

- **Shop card:** name, 4-row badge, 3 m working width, "Potato only" crop chip, 150 hp requirement, 3 ac/h estimate, three clearly labelled price figures ("Buy $26,000", "Resale value $13,650", "Lease $585/month"), and a "28-day delivery" pill. A "What can it plant?" expander lists only potatoes.
- **Delivery tracker:** a small timeline card in Holdings: ordered day → arrives day → "ready to plant" with a countdown. If the arrival falls after the potato window, show an amber warning and the next valid window.
- **Machine detail panel:** condition gauge, engine hours, hours-until-service, calibration meter, attachment state, current operator, last field, and a "next best action" line.
- **Planting action dialog:** field summary (acres, soil temperature, seedbed status, stone class, frost risk), seed requirement, nitrogen recommendation, expected population, estimated pass time, and a cost preview. Confirm is disabled until seed, tractor and operator are valid.
- **Live pass card:** progress bar by acres, seed hopper remaining, estimated stand, and a pause/stop control that stops at the last completed boundary.
- **Journal entry:** plain-language summary plus an expandable "numbers" block: seed used, acres, population %, fuel litres, engine hours, condition change, cash change.
- **Winter lay-up card:** $85 cost, which shed it will use, and a "protected from frost" badge once stored.

## Feedback and consequences

- **Before commitment:** the full cost preview, seed and N requirement, arrival date, and any refusal reason ("Arrives after the potato window", "Needs a 150 hp tractor", "No seed potatoes in inventory").
- **During the pass:** live progress, seed level, and weather-driven wear indicator.
- **After the pass:** a journal line with a one-sentence result and a delta chip (`Population 96%`, `-220 lb seed`, `-$310`), plus quality/blight risk downstream.
- **Warnings:** cold soil, frost forecast, crusting, mud (wear ×2.5), frozen ground (×1.6), forced pass (×1.5). Each warning names the effect and the suggested next action.
- **Calibration lapse:** an amber banner "Calibration overdue by N days - population error is drifting" with the estimated stand loss and a one-click Calibrate.
- **High nitrogen need:** the planting dialog shows "Potatoes want about 200 lb/ac N here" as a recommendation, not an auto-purchase.
- **No final-stand fudge:** the projected stand equals planted population minus real losses; the UI must not quietly apply a corn-style germination factor. If it shows a stand percentage, it explains the source.
- **In-dialog receipt:** after a planting pass settles, the dialog keeps a receipt - field, acres planted, seed used, population achieved, fuel, hours, wear and cash - with "Plant another field" and "Service the planter" as next steps.
- **The deal is visible before commitment:** the planting dialog's cost block totals seed lb × price, nitrogen lb × price, fuel and labour, shows cash after, and repeats the arrival/window line before Confirm enables.

## Progression and unlocks

- Available from the start of the machinery tier that includes specialist planters, but Guided Farm only surfaces it when a potato contract or potato field exists.
- First use unlocks a short tutorial chain: order → arrive → attach → calibrate → plant one field → read the journal.
- Later objectives: plant two fields in one window, keep population above a target, survive a mud week without grounding the planter, and complete a winter lay-up + resale cycle.
- Complexity grows by showing more of the machine over time: price comparison first, then calibration, then wear/service, then lay-up/resale.

## Failure and recovery

Every refusal is specific, non-destructive, and names the next valid action:

| Situation | Message | Recovery |
|---|---|---|
| Arrival after window | "This planter arrives after the potato planting window closes. Order earlier or hire the planting done." | Hire, or plan next window |
| Wrong crop | "This planter is potato-only. Pick a potato field." | Field picker filters to potatoes |
| No seed | "No seed potatoes on hand. Buy 2,200 lb/ac for this field." | Shop shortcut |
| No tractor/operator | "Needs a 150 hp tractor and a qualified operator." | Auto-bind offers valid choices |
| Mud/frost | "The field is too wet/frozen for a safe pass. Wait, or force with extra wear." | Wait, or explicit "Force pass" with wear warning |
| Grounded | "Condition is too low to work. Repair first." | Repair dialog |
| Dry tank | "Fuel is empty. A refill has been queued for this machine." | Wait for refill or refuel |
| Cold start | "Winter diesel in a freeze - this may not start." | Try again after warming, or un-lay-up at a warmer time |

A failed attempt leaves cash, seed and the field unchanged. The journal keeps the refusal visible with a "retry when…" hint.

## Workers and automation

- A qualified operator is required; the crew panel shows the assigned worker, skill and hours used.
- Auto-bind proposes a valid tractor + operator pair, but the player can override.
- The plan queue can batch: buy seed, plant field A, plant field B, service - submitted as one round with a preview per step.
- Automation is limited to the planter's role: there is no robotic planting. The player can stage a plan and let queued work orders run at the Night tick, then read the results in the journal.

## Accessibility and comfort

- Full keyboard path through Shop → machine → configure → plant; focus is trapped in the action dialog and restored on close.
- Condition, calibration and population use both colour and a text/icon status.
- Numbers use tabular figures with explicit units (ac, lb, L, h, %).
- Weather/wear warnings are readable text, not colour alone.
- Reduced motion: the pass progress bar updates without animation.
- Screen-reader labels for the condition gauge, calibration meter and seed hopper.
- At 360 px the shop card, machine detail and planting dialog stack in one column with no horizontal overflow; the hopper gauge, calibration meter and population field keep their text values when colour is removed.
- Accessible names match visible content ("Population 96%", "Seed hopper 340 lb") and axe reports no serious or critical violations with the planting dialog open; steppers, the pause/stop control and machine cards are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has a potato field or contract, knows a planter needs a tractor and seed, and can read the Holdings list.
- **Likely misconception:** ordering when the window opens is early enough. The 28-day lead means the order must start a month before the potato window, and the delivery tracker must say so.
- **First success:** order in time, attach to a 150 hp tractor, calibrate, plant one field, and read the journal numbers against the field.
- **Teaching order:** order timing, attach and configure, calibration, seed and N needs, the planting dialog, the journal, then service and lay-up.
- **Safe practice:** a refused planting changes nothing, and the "force pass" mud/frost choice is explicit with its wear multiplier.

## Usability risks

- **Reading the three price figures as one number** - prevention: Buy, Resale value and Lease are labeled distinctly and never interchangeable; recovery: the compare-with-hire quote puts own, lease and hire side by side.
- **Planting with an overdue calibration** - prevention: an amber banner with the estimated stand loss and a one-click Calibrate; recovery: the journal shows the population error after the pass.
- **Planting after the window** - prevention: the delivery tracker warns in amber if arrival falls after the window; recovery: hire the planting done or plan the next window.
- **Assuming a stand percentage with a hidden germination fudge** - prevention: the projected stand equals planted population minus real losses and the source is explained; recovery: the journal breaks out the losses.
- **A greyed-out Confirm with no visible reason** - prevention: every unmet precondition (seed lot, 150 hp tractor, operator, window) is a named line above the disabled button; recovery: each line carries the shortcut that fixes it.
- **Estimating the pass from the published 3 ac/h when mud or frost slows it** - prevention: pass time is labelled an estimate and the active wear multiplier is shown beside it; recovery: the journal reconciles estimated against actual hours.

## Emotional experience and pacing

- **Before:** anticipation and planning pressure - order early enough.
- **During:** precise setup and an absorbed pass.
- **After:** satisfaction reading a clean journal entry; honest explanation if the stand is short.
- **Peak and ending:** the planter arriving and the first pass are the peak; the journal review is the ending. Remove the confusion of numbers that do not reconcile.

## Juice and feedback moments

- **Delivery arrives** (level 2): the tracker card flips from countdown to "ready to plant"; reduced motion: instant; sound: chime, opt-in.
- **Planting pass** (level 2): the pass progress bar and seed hopper drain; reduced motion: discrete updates; sound: planter rhythm, opt-in.
- **Calibration meter** (level 1): OK / due / overdue states with population error preview; reduced motion: same; sound: none.
- **Journal entry** (level 2): the delta chips settle (`Population 96%`, `-220 lb seed`, `-$310`); reduced motion: final chips; sound: none.

## Open questions

- Does the 28-day lead teach planning, or does it just frustrate students who did not know?
- Is the calibration meter understandable as a cause of population error without a lesson?
- When should the game recommend hiring versus owning for a small potato acreage?

## Acceptance criteria

- [ ] A student can order, receive, attach, calibrate and plant a potato field without reading JSON or a tool name.
- [ ] The three price figures are labelled distinctly and never appear as interchangeable aliases.
- [ ] The 28-day lead is shown before ordering and the arrival date is visible afterwards.
- [ ] Potato-only scope is enforced and explained; a corn or beet field cannot be planted.
- [ ] Seed at 2,200 lb/ac and the 200 lb/ac N recommendation are shown before planting.
- [ ] Calibration status and its population-error consequence are visible before and after a pass.
- [ ] Weather, condition, service hours and fuel each visibly affect the pass and its cost.
- [ ] A failed/refused planting changes nothing and offers a next action.
- [ ] Service, repair, lay-up, sale and auction are reachable from the machine detail and settle once.
- [ ] The journal entry can be inspected and matches the numbers in Holdings and Finance.
- [ ] The AI cockpit can replay the same sequence and show where the plan succeeded or was refused.
- [ ] No raw planter, tractor, worker or tool id appears in the shop card, planting dialog or journal; machines and people are pickers with human labels.
- [ ] Seed and nitrogen are bounded whole-lb fields with units, defaulted from acres, and their price plus cash after are shown before Confirm.
- [ ] An overdue calibration and a post-window arrival each show their cost in stand loss or dollars before the player commits.
- [ ] The pass ends in an in-dialog receipt that repeats field, acres, seed, population and cash, and offers another field.
- [ ] At 360 px the planting dialog has no horizontal overflow and axe is clean with it open; a test asserts the stand equals planted population minus real losses.

## Core dependencies (out of scope)

- Exact potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes.
- Published order rate versus condition-scaled actual rate can differ because condition scaling happens in the scheduler; the UI must label estimates as estimates until the pass settles.
- Custom-hire availability for potato planting is a catalog/contractor question; the frontend can only offer what exists.
