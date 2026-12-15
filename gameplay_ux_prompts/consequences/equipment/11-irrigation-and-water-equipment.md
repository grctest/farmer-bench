# Irrigation and water equipment - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/11-irrigation-and-water-equipment.md`. Focus: the Guided Farm experience of keeping crops and animals watered through a drought - the pivot, the water system, the well and pump, and the winter that decides next spring.

## Player fantasy

You are the one who watches the sky and the soil: the pivot running in a dry July, the stock trough thawed in January, the well carrying the whole farmstead. You want to feel the compound value of water done right - a crop saved by a timely run, a herd never thirsty - and the sharp, cascading cost of a burst pipe, an expired water right or a pump that fails when everything depends on it.

## Goals

- **See the baseline**: `irrigation_pivot` condition, hours, fuel, service, field water and soil moisture, water right and well capacity, `water_system` condition, the `well` and `pump` assets, drought state.
- **Name the limit**: T2 pivot at 12 L/h with a 100 L tank and 28-day lead, the winterisation deadline on day 280, the well flow and the water-right status codes.
- **Feel the first effect**: a missed run during drought, an over- or under-watered field, a burst pipe, a pump failure, an expired right.
- **Watch it compound**: yield loss, drought compounding, freeze and burst damage, energy cost, overdue inspection debt.
- **See the spread**: one well feeding several fields, livestock water and milking and cooling, neighbours' water, power load.
- **Find it after the year boundary**: field water, soil moisture, burst and overdue debt, right expiry, condition, drought legacy.
- **Act on the first warning**: irrigation window, winterisation countdown, burst, backflow, pump/water-system failure - cause, ids, deadline, action.
- **Recover at a real cost**: irrigate, winterise, service the pivot, repair a burst, repair the well or pump, heat a trough, drain, replace - once and bounded.
- **Face the buyer**: drought-damaged crops are discounted; a damaged pivot, well or structure sells low.
- **Reconcile**: water and energy cost, repairs, fines, crop sales and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk pivot tile, the Irrigation plan (field, rate, depth, window), the soil-moisture card, the water system status card, the well and pump cards, the winterisation countdown, the burst repair card, and the stock-water trough card.
- **Manual:** the irrigation, water and infrastructure tool groups - pivot picker, field picker, asset picker, rate form.
- **AI cockpit:** the job view with the irrigation call, field water and soil moisture deltas, energy cost, and any refused run with its code.

## Core loop

1. **Notice** the irrigation card: soil moisture, drought band, crop stage, pivot readiness, water right, well capacity, winterisation days left.
2. **Choose** to irrigate, inspect, service, winterise, or repair.
3. **Confirm** with acres, mm applied, litres, energy cost, expected yield benefit and the field's current deficit - estimates labelled.
4. **See** the field water and soil moisture update, the energy and water lines post, and the journal record.
5. **Prepare for the next season**: winterise before the freeze, inspect the well and pump, keep the right current.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Irrigate | Irrigation plan | Field, rate, depth | Applies water within well and right limits |
| Inspect pivot | Pivot card | Pivot | Updates uniformity and condition |
| Service pivot | Pivot card | Pivot | Posts cost and restores uniformity |
| Winterise | Pivot card | Pivot | Drains before the deadline; posts cost |
| Repair burst | Burst card | Segment | Posts cost within the repair window |
| Repair well / pump | Infrastructure | Asset | Posts cost and restores condition |
| Heat trough / break ice | Trough card | Trough | Posts cost; restores stock water |
| Acquire / renew right | Water rights | Parcel, right | Posts cost; clears the expired code |

- **Control specificity:** the field, pivot and water right are pickers (the field shows soil moisture against target, the pivot its uniformity and readiness, the right its status and covered parcels), and rate and depth are bounded numbers, not free text.
- **Bounds, units and defaults:** rate is bounded by the well capacity in L/h, depth is bounded in mm with a default from the field's deficit, and acres default to the full field; a run is previewed with litres and energy cost updating as the depth changes.

## Screens and panels

- **Pivot tile:** condition, hours, fuel, service ring, uniformity factor, winterisation status.
- **Irrigation plan:** field soil moisture against target, deficit or excess, rate, depth, acres, litres, energy cost, and a run-window verdict.
- **Water right card:** right id, volume, status, expiry date, and the field parcels it covers.
- **Well and pump cards:** capacity, condition, due day, current flow, and the fields depending on it.
- **Water system status:** farmstead supply, freeze state, trough list with temperature.
- **Winterisation countdown:** days to the deadline, cost, and the burst risk if missed.
- **Burst repair card:** affected field and pipe, repair cost, remaining window, the fields blocked.
- **Empty state:** "No irrigation yet. Buy a pivot from the Shop and ensure the field has a water source and a right."

## Feedback and consequences

- **Before commitment:** mm applied, litres, energy cost, expected yield benefit, well and right margin - estimates labelled.
- **After commitment:** settled field water and soil moisture, energy and water lines, journal.
- **Warnings:** drought window, well capacity near limit, no or expired right, pivot uniformity low, freeze imminent, burst active, trough frozen, pump down.
- **Never hide:** that a burst blocks the field, that a right has expired, or that over-watering is as damaging as under-watering.
- **Deal before commitment:** the run dialog shows mm applied, litres, energy cost, expected yield benefit, well and right margin, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the run, winterise, burst-repair and right-renewal dialogs keep a receipt - settled mm, litres, energy lines, the fields unblocked or the new right status - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** one pivot, one field, one right; learn the window, the rate and the energy cost.
- **Mid game:** a shared well across fields, water-system freeze, stock water, pivot service.
- **Later:** burst repair windows, expired rights, drought years, multi-field priority, auction and collateral.

## Failure and recovery

- "The field is below wilting point. The pivot is available but the window closes today." -> Irrigate.
- "No water right covers this parcel." -> Acquire a right; the run is refused.
- "The water right expired last month. Irrigation is refused until it is renewed." -> Renew.
- "A pipe burst in the north line. Two fields are blocked until it is repaired within 14 days." -> Repair.
- "The well pump is down. Crop, livestock and dairy water are affected." -> Repair or use generator capacity.
- "The stock trough is frozen. Animals cannot drink." -> Break ice or heat.
- Every refusal keeps the field and pivot selected and names the next valid action.

## Workers and automation

- Crew bindings show the operator and shift; an electrical or freeze repair exposure card warns before the job.
- A custom irrigation contractor is a dated booking with the same well and right gates, shown beside the owned pivot.
- The plan queue can stage: irrigate field A -> irrigate field B -> winterise -> inspect.

## Accessibility and comfort

- Keyboard path: irrigation card -> plan -> field -> confirm -> field card.
- Drought, burst, right and freeze are icon plus text with numbers.
- mm, L, kWh, $/ML, °C and acres with tabular figures and unit toggles.
- Reduced motion: the pivot does not animate; soil moisture gauges settle instantly.
- Deficit, wilt point, uniformity, water right and winterisation have plain-language tooltips.
- The irrigation plan and burst card fit 360 px with no horizontal overflow; the rate and depth steppers and Confirm are 44 px targets; axe reports no serious or critical violations in the run dialog.
- Drought, burst, right and freeze states are words in the accessible name ("right expired", "burst - 2 fields blocked"), not only a coloured icon.

## Player mental model and learnability

- **Prerequisites:** plants need water in a window; a well and a right supply it; freezing water breaks pipes; animals need water too.
- **Likely misconception:** "more water is always better." The plan must show the target band with deficit and excess both priced, so saturation is as visibly bad as wilting.
- **First success:** saving a crop with one well-timed run and seeing the deficit close.
- **Teaching order:** window and rate -> well and right -> energy cost -> winterisation and burst -> shared supply -> drought years -> stock water.
- **Safe practice:** practice mode; runs are previewed; a burst repair is quoted before commit.

## Usability risks

- **A run is made with an expired right because the pivot started** - prevention: the water-right card sits inside the irrigation plan and the gate refuses before dispatch; recovery: the refusal names the right and the renewal action.
- **A burst is repaired but the fields stay believed blocked** - prevention: the repair receipt lists the fields it unblocks; recovery: the field card refreshes from the repaired pipe state.
- **Over-watering is done to be safe** - prevention: the plan shows the target band with the excess cost and the saturation risk, not just the deficit; recovery: the field card shows waterlogged soil and its crop effect.
- **Winterisation is postponed past the deadline** - prevention: the countdown appears on day one of autumn with the burst risk and repair cost; recovery: the burst card gives the window and the fields affected.
- **The run button is disabled by the right gate with no visible cause** - prevention: the reason sits beside the button in text ("right expired - renew to run") with the renewal action inline; recovery: after renewal the field and pivot stay selected.
- **The soil-moisture gauge has no reading and is read as saturated or dry** - prevention: an absent probe value shows "not published - no reading" with the target band still drawn; recovery: an inspection fills it in and the plan refuses to guess.

## Emotional experience and pacing

- **Before:** a dry-week tension and the calm of a full reservoir.
- **During:** focused satisfaction watching the deficit close; a spike of urgency at a burst.
- **After:** relief at a saved crop, or the slow worry of an expired right.
- **Peak and ending:** the peak is a drought field recovering after one good run; the ending is the frozen winter with pipes intact. Remove dread: a burst should be a solvable emergency with a window.

## Juice and feedback moments

- **Irrigation run settles** (level 2): the soil-moisture gauge rises to the settled value and the deficit chip closes; reduced motion: final gauge; sound: a soft water patter, opt-in.
- **Winterisation complete** (level 3): the countdown flips to protected and the burst risk dims; reduced motion: static stamp; sound: a drained hiss, opt-in.
- **Burst repaired** (level 2): the affected fields unblock one by one; reduced motion: final list; sound: a clamp click, opt-in.

## Open questions

- Should the player manage one pivot or a priority order across many fields?
- How visible should the well's capacity be - a number, a band, or only failures?
- Is a water right an annual cost, a one-time purchase, or both in this teaching model?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A run without a valid right is refused with the right status named.
- [ ] Over-watering and under-watering are both shown against a target band.
- [ ] The winterisation countdown and the burst risk are visible before the deadline.
- [ ] A burst blocks the affected fields and its repair window and cost are shown.
- [ ] Pump failure visibly cascades to crop, livestock and dairy water.
- [ ] Water, energy, repair and crop sale entries reconcile once in the ledger.
- [ ] No raw right id, tool name or JSON appears on a player surface; the water right is named by volume and status in words.
- [ ] Rate, depth and acres are bounded by well capacity, unit-labelled and defaulted from the field's deficit; an unpublished value reads "not published", not 0.
- [ ] The run dialog shows the deal (mm, litres, energy cost, right margin, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The run dialog is 360 px overflow-free and axe serious/critical clean, and the right, burst and freeze states read without colour.

## Core dependencies (out of scope)

- Water application, drought severity, uniformity, burst outcomes, well capacity and right checks are engine models; the UI displays them.
- Energy cost, repair cost, structure condition and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
