# Integrated two-enterprise loop - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - both halves are playable and their seams have real surfaces (a herd feed reserve, an apiary pollination readout, a manure mass ledger, a shared work-order queue and sale tickets), but nothing frames the farm as a loop: there is no loop board, flow diagram, loop-health sentence, shared-capacity strip, dual ticket or combined NAV panel.

## What the prompt asks for

- A Loop board with two enterprise cards and a flow diagram between them, plus a shared-capacity strip, a loop-health card, dual sale tickets and a combined NAV panel.
- Orient across both domains: fields and herd or apiary, their deadlines and shared capacity.
- Close the shared input: hay or silage into the ration, or hives placed into the live pollination factor - not merely observed.
- Work the partner enterprise while seeing which side is starved.
- Return the flow: manure hauled, composted and applied to soil nutrients, or honey harvested and graded - once, with no duplicate credit.
- Resolve competing work orders: scheduling, preemption, carry-over and overdue cancellation without losing either side's work.
- Sell both outputs through their proper outlets without bypassing withdrawal, lien or quality gates.
- Reconcile the year: both domains valid, combined NAV, shared costs, and a repeated seam cycle.
- Warnings: forage short, manure storage full, withdrawal active, pollination window narrow, one domain's order preempted.
- Never hide when a flow changed one side but not the other, or when an alert is a budget rather than measured consumption.
- Always separate the two enterprises' revenue and the shared cost line.
- Accessibility: a text equivalent of the diagram, word-only flow states, units (head-days, tons, litres, kg N, dollars), both cards readable in sequence, reduced motion, 8th-grade copy for head-day, ration, pollination factor and digestate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loop board with two enterprise cards | partial | partial | partial | The map shows field, herd, building and apiary cards independently (`farm-board.tsx:481-575`); no board presents them as one loop. |
| Flow diagram with quantity and state per arrow | no | no | no | No diagram exists, and there is no text equivalent. |
| Loop-health card ("short by 300 head-days") | partial | partial | partial | The Farm desk "Needs you" queue folds alerts and deadlines (`farm-desk.tsx:40-175`), and the forage engine already computes head-day shortfall (`forage.ts:769`), but no card speaks about a seam. |
| Shared-capacity strip | partial | partial | partial | Work Orders shows crew and machine slots plus active/queued/paused counts (`work-orders-desk.tsx:152-218`), and states the crew-hour bar is not published (`203-206`); cash is in the HUD (`farm-summary.tsx:231-233`). |
| Close the shared input: feed the herd | partial | yes | partial | Feed is a herd action (`action-catalog.ts:388-394`); the herd page shows feed reserve, days remaining and ration (`animals-desk.tsx:424-463`, `464-565`; `herd-plan.ts:491-545`). |
| Close the shared input: place hives into pollination | partial | yes | partial | `manage_bees` includes place/harvest (`action-catalog.ts:1093-1099`; `action-fields.ts:240-252`); the Pollination tab lists bloom overlap, delivery basis and settlement risk (`apiary-desk.tsx:670-727`) and Siting shows placement and drift (`740-830`); no card connects a placement to a crop quality line. |
| Return the flow: manure once to the nutrient ledger | partial | yes | partial | The Manure desk renders a mass strip (`manure-desk.tsx:625-694`; `manure-plan.ts:336-364`) and the spread wizard shows a nutrient preview and setback checks (`manure-spread-wizard.tsx:72-110`; `manure-plan.ts:372-430`); the soil pool change is not shown beside it. |
| Return the flow: honey harvested and graded | partial | yes | partial | `manage_bees` harvest is catalogued (`action-catalog.ts:1093-1099`); the apiary header shows honey kg (`apiary-desk.tsx:867`, `882`). |
| Competing work orders with winner, loser, resume | partial | yes | partial | The queue shows priority, due day and fairness by enterprise (`work-orders-desk.tsx:73-135`, `293-379`); paused rows carry TTL and auto-cancel (`380-450`). |
| Dual sale tickets plus combined cash | partial | partial | partial | The Settlement desk inspects one ticket at a time (`settlement-desk.tsx:185-186`, `382-420`, `518-580`) and the sale gate banner covers animal, dairy, florist and grain sales (`sale-gate-banner.tsx:35`); no two-ticket comparison with a shared cost line exists. |
| Combined NAV counting each asset once | partial | partial | partial | The HUD shows one net-worth line (`farm-summary.tsx:231-233`) and the Money desk a NAV breakdown (`finance-desk.tsx:754-781`; `finance-plan.ts:397-478`); no two-enterprise panel shows the basis and the combined total. |
| Budget alert labelled as a budget | partial | partial | partial | Feed days come from published nutrition fields or a flagged estimate (`herd-plan.ts:491-545`); no card distinguishes a budget from measured consumption, while "not published" is already house style (`farm-desk.tsx:250-260`). |
| Journal naming the receiving domain | partial | yes | partial | The journal explains codes (`language.ts`), but the farm delta tracks only cash, inbox, alerts, deadlines, day and phase (`feedback.ts:13-31`). |
| Accessibility of the loop | partial | partial | n/a | Units and tabular figures appear across the herd, apiary and manure desks; the diagram does not exist, so neither does its text equivalent. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **No loop framing anywhere.** A herd card and a field card are just two shapes on the map (`farm-board.tsx:481-575`); no card says these two feed each other.
- **No flow diagram and no text equivalent,** so "flowing", "short" and "blocked" have no representation.
- **No loop-health sentence.** A forage shortfall must be inferred by opening the herd page and reading feed days (`animals-desk.tsx:424-463`; `herd-plan.ts:491-545`), even though the engine already phrases a head-day shortfall (`forage.ts:769`).
- **No shared-capacity strip.** Crew and machine slots live in Work Orders (`work-orders-desk.tsx:152-218`), machine fuel in Equipment, and cash in the HUD; the desk itself admits the crew-hour bar is not published (`203-206`).
- **Pollination is a readout, not a committed input.** Overlap and settlement risk are listed (`apiary-desk.tsx:670-727`) and placement is on the Siting tab (`740-830`), but no line says what the placement changes in the crop; the field risk chip reports a factor and shortfall after the fact (`crop-plan.ts:266-287`).
- **Feed is per herd, not two-sided.** There are no head-days, no days of cover against a named lot, and no ration evaluation beside the reserve (`herd-plan.ts:1502-1557`).
- **The manure ledger is mass, not soil.** Filled, applied, hauled and composted are shown (`manure-plan.ts:336-364`), but the soil pool change and the one-ledger rule are not visible together.
- **Work-order contention is explained but not attributed.** The queue shows fairness by enterprise (`work-orders-desk.tsx:358-379`), yet no card names the winner, the loser and the resume path for a specific seam.
- **No dual ticket.** A single-ticket inspector (`settlement-desk.tsx:518-580`) cannot show the two enterprises' revenue side by side with the shared cost.
- **Combined NAV is one number in the HUD;** no panel counts each enterprise's assets once and shows the basis.
- **The journal delta never names the receiving domain** (`feedback.ts:13-31`).
- **No empty state teaches the partner enterprise.**
- **The handbook lacks head-day, ration and pollination-factor entries;** only digestate exists (`glossary.ts:601-605`).

## Proposed UX

- **Loop board** (Home, only when two enterprises are active): two enterprise cards - a herd or apiary card and a field card - with a flow diagram between them, two arrows, and each arrow carrying a quantity and a state word ("flowing", "short", "blocked"). The board never shows more than two enterprises.
- **Arrow as verb:** selecting an arrow opens the seam action - Feed herd (lot plus ration), Place hives (hives plus field), Haul manure, Apply manure - with the effect on both sides previewed.
- **Loop-health card:** one plain sentence, "Forage is short by 300 head-days; the herd will draw down reserves in 4 days", naming the missing side and linking to its action.
- **Shared strip:** hands-hours used and budget (or "not published"), machine hours, and cash available, each in one line with a unit.
- **Feed budget:** lot, head-days, days of cover and the ration evaluation, with a `budget` marker whenever the number is a plan rather than measured consumption, and `unavailable` when the engine cannot publish it.
- **Nutrient ledger:** manure in, applied, remaining and the soil pool change in one table, with a one-line "no second credit" note.
- **Dual sale tickets:** one itemized ticket per enterprise, then a combined cash line and the shared cost line beneath.
- **Combined NAV panel:** cash, each enterprise's assets once, liabilities, and both NAV bases as a table with a text total.
- **Empty state:** "One enterprise active. Adding the partner turns a farm into a loop."
- Progressive disclosure: the loop board only when the seam exists; one arrow expanded at a time; the combined NAV table behind the loop summary.

## Data and server needs

- Project a seam view with both enterprise ids and states, and per-arrow quantity, state and enabling action.
- Project the loop-health inputs: shortfall quantity, days of cover and the receiving side, computed by the engine, not the UI.
- Publish shared capacity: hands-hours used and budget when available, machine hours, and cash; keep "not published" otherwise.
- Publish measured feed consumption beside the budget when the engine has it, and an explicit unavailable state when it does not.
- Publish the manure nutrient ledger with the soil pool change if the engine tracks it, plus the once-only key.
- Attribute settlement receipts to the enterprise and the shared cost line so dual tickets reconcile.
- Publish combined NAV with per-enterprise asset rows and the basis of each.
- Type the herd/field inputs: `TurnContext.fields`, `workers` and `inventory` are `unknown[]` (`protocol.ts:4181`, `4189`, `4191`), so seam joins require UI re-parsing.
- Preserve `redactSeeds`: counts, lots and NAV are player-facing; hidden events stay sealed.

## Accessibility

- The loop diagram needs a text equivalent listing nodes, arrows, quantities and states.
- No colour-only flow state: short, blocked and flowing carry words.
- Units everywhere: head-days, tons, litres, kg N, dollars, with tabular figures.
- Both enterprise cards can be read in sequence without the diagram.
- Reduced motion stops the arrow animation; the quantity appears at once.
- 8th-grade copy; head-day, ration, pollination factor and digestate get glossary entries on first use (`glossary.ts:601-605` has digestate only).

## Player mental model and learnability

- **Prerequisites:** the student knows the two enterprises exchange something - feed, pollination, nutrients.
- **Likely misconception:** that the two enterprises run independently and the loop is automatic. The flow diagram and its short/blocked states correct that: each arrow is work.
- **First success:** seeing one arrow actually change the other side - forage consumed by the herd, or hives raising crop quality.
- **Teaching order:** one enterprise, add the partner, feed or pollinate, return the flow, resolve contention, sell both.
- **Safe practice:** practice mode with a small herd and one field; a feed or placement can be changed before the day advances.

## Usability risks

- **The flow is assumed automatic** - prevention: each arrow shows its state and the action that moves it; recovery: the loop-health card names the missing side.
- **Manure is assumed free fertilizer** - prevention: the nutrient ledger shows what it adds and what it costs to haul; recovery: the soil report reconciles.
- **Bee placement is assumed to pay immediately** - prevention: the crop stage and window are on the card before placing; recovery: the pollination line shows zero until flowering.
- **Trust risk - a forage budget alert is read as measured consumption** - prevention: label it `budget` and show measured consumption beside it, or `unavailable`; recovery: the feed log reconciles.
- **A flow action is disabled with an invisible reason** - prevention: a greyed "Apply manure" says "Storage full" or "Field within setback" on its face; recovery: the manure card and the field picker's disabled reason.
- **A pairing is assumed to pay immediately** - prevention: the pollination arrow shows zero with "window opens day 40" until flowering; recovery: the crop stage card names the window.

## Emotional experience and pacing

- **Before:** curiosity about how the two halves fit.
- **During:** balancing attention - both sides have needs and only some hours.
- **After:** pride when the loop closes; a lesson when one side was starved.
- **Peak and ending:** the peak is the first cycle where the herd's manure visibly feeds the crop that feeds the herd; the ending is the combined NAV. Remove the feeling that the second enterprise is a chore: make the seam the reward.

## Juice and feedback moments

- **Flow arrow completes** (level 2): the arrow fills and both node totals update; reduced motion: numbers change at once; sound: a soft connecting click, opt-in.
- **Pollination benefit posts** (level 2): the crop quality line lifts with the hive count named; reduced motion: final line; sound: a faint buzz, opt-in.
- **Both enterprises sell** (level 3): the two tickets settle in turn, then the combined cash line; reduced motion: final tickets; sound: two soft coins, opt-in.
- **Order preempted** (level 1): the loser card shows a waiting chip and the resume time; reduced motion: static; sound: none.
- Feed, placement and haul previews stay at level 1.

## Open questions

- Which pair teaches the seam best first: cattle and forage, or bees and crops?
- How much of the loop should be a diagram before it becomes decoration?
- Should a shared cost ever be allocated per enterprise, or is the farm-level line the honest lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Both domains stay valid through the year and advance in the canonical order.
- [ ] A shared input is consumed by the receiving domain, not merely displayed.
- [ ] Pollination placement persists and is read by crop quality or yield.
- [ ] Manure returns to one nutrient ledger with no duplicate credit.
- [ ] Competing orders show a winner, a loser and a resume path.
- [ ] Both outputs sell through their own outlets without lot cross-contamination.
- [ ] Combined NAV counts each enterprise's assets once.
- [ ] A budget alert is labelled as a budget, and measured consumption shows "unavailable" if the engine cannot publish it.
- [ ] No raw tool name, JSON or herd/field/hive id appears on the board; entity pickers show human names with head, acres or hive counts.
- [ ] Feed, manure, hive and sale quantities are bounded by their source, unit-labelled (kg, tons, hives, lb) and defaulted; every figure is tabular.
- [ ] Each dialog shows current state (lot remaining, storage, window) next to the choice and the effect on both sides before commitment.
- [ ] Each action ends in an in-dialog receipt with one journal line per domain, and the Loop board is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: manure crediting the one nutrient ledger once, and hive placement persisting so crop quality reads it.

## Core dependencies (out of scope)

- Cross-domain state coexistence, canonical tick order and invariants are engine rules; the UI shows both domains' state.
- Forage production, ration evaluation, pollination factors and manure nutrient math are engine models (`forage.ts:769`; `crop-plan.ts:266-287`); the UI displays their results.
- Shared scheduler capacity, preemption and carry-over are engine authority; the UI explains the decisions.
- Separate lot settlement, combined NAV and scoring are engine authority; the UI reconciles the tickets.
