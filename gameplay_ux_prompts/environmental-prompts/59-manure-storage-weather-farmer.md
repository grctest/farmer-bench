# Manure storage and weather - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/59-manure-storage-weather-farmer.md`. Focus: the Guided Farm experience of running a pit, lagoon or stackpile through a year of fill, winter-spread bans, overflow risk, haul export and finished-compost application.

## Player fantasy

The farm's other crop is the manure you cannot see, and you are the manager of a small engineering system: a pit with a freeboard line, a lagoon that fills in a wet winter, a compost pile that must be turned, and a spreader that must wait for frozen ground to thaw. You want the tanks to feel physical - gauges, not notices - and every haul and application to settle into cash and nutrients.

## Goals

- **Read the facility**: design capacity, freeboard, fill fraction, MMP cadence and turn-due state on each pit, lagoon and stackpile.
- **Accrue honestly**: daily manure from the herd, debited once when applied - never double-counted.
- **Respect the weather**: frozen or wet days close spreading, and the winter-spread ban is shown with its reason and the next opening.
- **Avoid overflow**: when the Night pass fills a facility past its freeboard, the player sees the overflow charge and the cause.
- **Cure the compost**: turns consume labour and cure the pile; the turn-due card says when and why.
- **Haul and export**: a haul mints an already-settled lot; a bulk sale retires it without a second credit.
- **Apply with gates**: finished compost passes setback and winter gates only with a state-issued variance - a caller boolean never overrides the state.
- **Learn the cycle**: the recap shows nutrients applied, cash from export and the cost of overflow.

## Where it appears

- **Guided Farm:** the manure desk with facility cards, the fill gauge, the application planner, the compost batch card, the haul and sale flow, and the overflow banner.
- **Manual:** manure storage, application and export forms with facility and field pickers - brief.
- **AI cockpit:** the facility view with fill, freeboard, gates, the Night events, the calls made and the settled value - brief.

## Core loop

1. **Notice** the fill gauges and the weather gate on spreading.
2. **Choose** to apply, haul, turn, or hold - with capacity and weather in view.
3. **Confirm** the application with setbacks, nutrients and weather in view.
4. **See** the facility drop, the field gain and the journal line.
5. **Plan** the winter: freeboard before the wet season, export before overflow.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a facility | Manure desk > Facility | - | Capacity, freeboard, fill, MMP, turn state |
| Apply manure | Application planner | Field, rate, date | Draws volume once; nutrients to the field |
| Check the gate | Planner > Weather | Date | Frozen, wet or banned state and next opening |
| Haul | Facility > Haul | Destination, load | Mints a settled lot for export |
| Sell the lot | Export flow | Lot, buyer | Retires the lot; cash posts once |
| Turn compost | Compost card > Turn | Crew | Consumes labour; advances cure |
| Apply compost | Compost card > Apply | Field, date | Requires a state variance for winter or setback |
| Confirm an application | Planner > Review | Field picker, rate (bounded), date, variance status | Draws volume once after the gate passes |

- Planner controls: the field is a picker with acres and setback distance, the rate is bounded with a unit (t or mm) and defaults to the agronomic rate, the date is bounded to open days, and the facility is chosen from a list, never typed.

## Screens and panels

- **Facility card:** a vertical fill gauge with the freeboard line and the capacity number, fill percent, and a status word (normal, watch, overflow risk, overflowing).
- **Application planner:** field, rate, nutrients (N-P-K), setbacks, weather gate and variance status.
- **Compost batch:** age, cure percent, turn-due flag, labour per turn and the finished state.
- **Haul ticket:** load, destination, settled value and the note that the lot is already priced.
- **Overflow banner:** "The lagoon overflowed on 8 Mar: 1,200 L charged at the disposal rate." with the source line.
- **Week outlook:** frozen and wet days ahead as a band with uncertainty, so the player can plan the spread window.
- **Empty state:** "No manure stored. Animals fill the facilities; the first gauge appears with the first head."

## Feedback and consequences

- **Before commitment:** volume drawn, nutrients delivered, cost, weather gate and setback.
- **After commitment:** the gauge drop, the field nutrient line and the journal record.
- **Warnings:** freeboard below the margin, a winter ban, a turn overdue, a lot already settled.
- **Never hide:** the overflow charge, a variance requirement, or the fact that a haul is already priced.
- **In-dialog receipt:** the application ends with a receipt - volume drawn, nutrients N-P-K delivered, cost, setback, and the gauge before -> after - in the planner, not a toast.
- **Deal visible before commitment:** the review shows the weather gate, setback, variance status, nutrients and the gauge drop before Apply.

## Progression and unlocks

- **New player:** one small pit and a field.
- **Mid game:** the lagoon, the winter ban, compost and export.
- **Later:** multiple facilities, MMP cadence and a nutrient balance view.

## Failure and recovery

- "Spreading is closed: the ground is frozen. The next open day is 3 days away." -> plan the application.
- "This facility needs a state variance to spread compost in winter." -> link to the variance request.
- "That lot was already settled at haul; selling again would double-count." -> the lot is retired.
- "Freeboard below 0.5 m. Haul or apply before the next storm." -> the options stay on the card.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Hauling, spreading and turning are work orders with machine and crew; the queue shows what waits on the weather gate.
- Automation can schedule a haul at a fill threshold, but the overflow margin and the winter gate remain visible.

## Accessibility and comfort

- The fill gauge also reads as a percentage and a status word.
- Weather gates are icon + text, never colour alone.
- Volume, nutrients and cash use units and tabular figures.
- Reduced motion: the gauge settles without sloshing.
- Plain language for "freeboard", "variance" and "MMP" with tooltips.
- At 360 px the planner stacks the gate, setback and nutrient lines with no horizontal overflow; the Apply and Cancel buttons are 44 px.
- Axe reports no serious or critical violations on the manure desk with the planner open; the fill gauge's accessible name includes the percentage and the status word.

## Player mental model and learnability

- **Prerequisites:** animals produce manure; stored manure can overflow; spreading has rules; compost needs turning.
- **Likely misconception:** "Storage is free." A full lagoon costs overflow charges, and a haul is a settled value, not a windfall - the gauge and ticket teach both.
- **First success:** applying manure to a field and watching the gauge drop and the nutrient line rise.
- **Teaching order:** gauge -> apply -> weather gate -> haul -> compost -> variance -> overflow.
- **Safe practice:** practice mode with a small pit and no overflow risk in the first weeks.

## Usability risks

- **Double-counting a hauled lot** - prevention: the lot shows "settled" and the sale retires it; recovery: the ledger shows one credit.
- **The winter gate feels arbitrary** - prevention: the reason and the next opening are shown; recovery: the variance path.
- **Overflow arrives unannounced** - prevention: the watch state and freeboard warning; recovery: the banner and the haul option.
- **Trust risk:** a fill number that jumps without a source - prevention: the card lists daily accrual and applications; recovery: the history tab.
- **Apply on a frozen day silently does nothing** - prevention: the gate row disables Apply with "ground frozen - next open day 3 days"; recovery: the planner offers to queue for that day.
- **The variance is assumed granted** - prevention: the variance status is a labelled row (none, requested, granted) beside the field; recovery: the request link.

## Emotional experience and pacing

- **Before:** routine confidence - the facilities are running.
- **During:** mild pressure as the wet season fills the lagoon.
- **After:** relief after a haul, or the sting of an overflow charge.
- **Peak and ending:** the peak is the pre-storm haul that protects freeboard; the ending is the season's nutrient and cash recap. Remove the feeling that storage is someone else's problem.

## Juice and feedback moments

- **Application completes** (level 2): the gauge drops and the field nutrient chip rises; reduced motion: final numbers; sound: one spreader pass, opt-in.
- **Compost turn ready** (level 2): the batch card marks the turn with the cure step; reduced motion: static step; sound: one pitchfork turn, opt-in.
- **Overflow avoided** (level 3): the watch chip returns to normal after a haul; reduced motion: static chip; sound: a soft relief tone, opt-in.

## Open questions

- Should the player see the disposal rate before an overflow, or is the risk enough?
- How many facilities can one desk show before the gauges become noise?
- Is the variance a paperwork action or a work order?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each facility shows capacity, freeboard, fill fraction and status.
- [ ] Spreading shows the weather gate, its reason and the next opening.
- [ ] An application draws volume once and the gauge reflects it.
- [ ] A hauled lot settles once and cannot be re-credited.
- [ ] Overflow charges appear with a cause and an amount.
- [ ] A winter or setback application requires a state variance, not a caller flag.
- [ ] No raw facility or field id appears; both are pickers and the rate is bounded, unit-labelled and defaulted.
- [ ] The weather gate, setback and variance status sit next to the Apply control before commitment.
- [ ] An application ends in a receipt with volume drawn, N-P-K and the gauge before -> after, and the gauge moves once.
- [ ] A hauled lot shows settled and cannot be sold twice; overflow charges carry a cause and amount.
- [ ] A test names the frozen-ground block and asserts the reason and next opening render.

## Core dependencies (out of scope)

- Fill, overflow, compost cure and nutrient content are engine storage models.
- Weather gating for frozen or wet days is engine weather; the UI displays the gate.
- Settled haul value and disposal rates remain engine economics.
