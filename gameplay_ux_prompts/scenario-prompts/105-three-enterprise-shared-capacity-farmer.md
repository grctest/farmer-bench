# Three-enterprise shared-capacity farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md`. Focus: the Guided Farm experience of running three enterprises that compete for one labour pool, one cooler and one power budget.

## Player fantasy

You are the juggler. Dairy wants the cooler at dawn, the greenhouse wants the same hands at noon, and the apiary wants power for extraction while the milking parlour is running. One pair of hands, one cooler, one breaker panel - the skill is deciding who gets what today, and living with the answer. You want to feel the farm as one system, not three separate games stapled together.

## Goals

- **Activate three enterprises** and see each contribute its own daily ticks without starving the others.
- **See one finite pool**: hands, fleet hours and power in a single strip, not three optimistic counters.
- **Arbitrate fairly**: understand why one order runs and another waits, and give the waiting order a real resume path.
- **Share assets honestly**: the cooler and generator are used once per use and wear, fuel and power follow the same state.
- **Settle each enterprise once**: separate output receipts, shared costs posted once, and NAV holding all three asset buckets without double counting.
- **Read the day**: know at a glance which enterprise is being carried and which is carrying the farm.

## Where it appears

- **Guided Farm:** a Capacity board on the farmstead map with three enterprise lanes, a shared-resource strip, a contention dialog, a shared-asset card and a settlement split table; suggestion cards when one lane waits too long; journal and inbox lines for every arbitration and settlement.
- **Manual:** the labor, scheduler and enterprise tool groups - activate a domain, start or pause a work order, read capacity, set priority - with enterprise and order pickers instead of free-text ids; brief here.
- **AI cockpit:** a scheduler view listing the orders ranked, the resource each one wanted, the winners and losers and every rejected call with its code; brief here.

## Core loop

1. **Notice** the three lanes and the shared strip: who needs hours, who needs the cooler, who needs power, and what is already committed.
2. **Choose** a priority or a different order when two enterprises want the same resource.
3. **Confirm** the contention preview: who wins, who waits, for how long, and what the waiting enterprise risks.
4. **See** the arbitration resolve into a timeline, the shared asset debit once, and each enterprise's settlement line.
5. **Plan** tomorrow: shift a schedule, add a hand, shrink a load, or accept that one enterprise waits.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Activate an enterprise | Capacity board > Lane | Enterprise, setup | Adds a domain that starts contributing ticks |
| Read shared capacity | Shared strip | - | Hands-hours, fleet-hours and power available today |
| Start a work order | Lane > Order > Start | Order, priority | Queues the order into the shared pool |
| Set priority | Contention dialog | Order, rank | Reorders arbitration; the loser gets a resume chip |
| Pause or resume | Order card | Order | Frees capacity or re-enters the queue with conditions |
| Read shared asset | Shared-asset card | - | Cooler load, generator draw, wear, fuel and who used it |
| Read settlement | Split table | Day or period | Each enterprise's output and the farm-level shared costs |
| Retire an enterprise | Lane > Retire | Enterprise | Exits the domain and releases its share |

- **Priority and order controls:** priority is a ranked list with move-up/move-down buttons (never a typed rank), the order is a picker grouped by enterprise with the waiting time beside it, and the contention preview shows hours, kW or litres requested against free with the loser's resume time filled in from the scheduler.

## Screens and panels

- **Three enterprise lanes:** Dairy, Greenhouse and Apiary - each with today's needs, orders queued, hours wanted, output and a "waiting since" chip.
- **Shared strip:** one horizontal bar for hands-hours, one for fleet-hours, one for power kW, with committed and free segments and a text total.
- **Contention dialog:** two orders side by side, the resource they both want, the arbitration result, the reason and the loser's resume time.
- **Arbitration timeline:** the day as a sequence of order blocks, with preempted gaps and queued tails visible.
- **Shared-asset card:** cooler litres used and capacity, generator kW draw and fuel, wear since service, and the enterprise tags that used it.
- **Settlement split table:** each enterprise's revenue and direct costs; shared costs shown as a farm-level line with "not split per enterprise" when the engine does not publish a split.
- **Empty state:** "One enterprise active. Add a second to see shared capacity start to bind."

## Feedback and consequences

- **Before commitment:** hours needed versus free, kW versus service limit, cooler litres versus capacity, who will be delayed and for how long.
- **After commitment:** which orders ran, which queued, the shared asset debit once, and each settlement line.
- **Warnings:** cooler over capacity, power draw above service, one enterprise waiting more than a day, a work order about to miss its window.
- **Never hide:** why an order lost arbitration, the shared cost total, or that a per-enterprise split is unavailable.
- **Always separate:** an enterprise's own result from its share of a shared cost.

- **Deal before commitment:** the contention dialog states who wins, who waits, for how long and what the waiting enterprise risks (a closing crop window, spoilage, idle upkeep) before the priority is confirmed.
- **In-dialog receipt:** after arbitration the dialog keeps the result - orders run, orders queued, the shared-resource debit once, and each enterprise's settlement line - with "Adjust tomorrow" to reopen the schedule.

## Progression and unlocks

- **New player:** one enterprise and the shared strip.
- **First contention:** a second enterprise activates and the contention dialog appears.
- **Mid game:** three enterprises, a shared cooler and a generator, priority controls.
- **Late game:** seasonal peaks where all three contend at once, and a settlement history that shows which enterprise earned its keep.
- **Complexity grows by contention, not by new screens:** the same board handles one or three.

## Failure and recovery

- "The cooler holds 900 L and dairy plus apiary need 1,100 L today. Choose what goes in first." -> contention dialog.
- "Power draw is 62 kW against a 50 kW service. The apiary extractor is paused." -> shed or stagger.
- "The greenhouse order has waited 2 days and its crop window closes tomorrow." -> raise priority or add a hand.
- "This enterprise has no work order active and is still costing upkeep." -> lane card shows the idle cost.
- Every refusal stays in the journal with the order id, the resource and the next valid action.

## Workers and automation

- One crew pool serves all three lanes: the crew panel shows each hand's assignment, hours and fatigue, and which enterprise is short.
- Shared machines (cooler, generator, tractor) appear once with condition and a usage log tagged by enterprise where the engine publishes it.
- Automation rules (milking, irrigation, extraction) are per enterprise but draw on the same power budget; a paused rule names the resource it waits for.

## Accessibility and comfort

- The shared strip has a text equivalent: "Hands 38 of 40 hours used; power 44 of 50 kW; cooler 720 of 900 L."
- No color-only priority: ranks are numbers and the waiting chip carries a duration.
- Units everywhere: hours, kW, litres and dollars, with tabular figures.
- The contention dialog can be read top to bottom without the timeline graphic.
- Reduced motion stops the timeline blocks sliding; the final order is immediate.
- 8th-grade copy; "arbitration", "preemption" and "shared capacity" are explained on first use.

- At 360 px the three lanes stack vertically and the shared strip becomes three labelled text bars; the contention dialog and split table have no horizontal overflow, and the priority buttons are 44 px targets.
- Axe reports no serious or critical violations with the Capacity board and the contention dialog open; each lane and strip has an accessible name matching its visible label, and rank is a number plus a word.

## Player mental model and learnability

- **Prerequisites:** the student knows three enterprises exist, and that people and machines cannot be in two places at once.
- **Likely misconception:** that three enterprises mean three crews and three budgets. The single shared strip is the correction: one pool, one cooler, one power budget.
- **First success:** resolving the first contention and seeing both enterprises still function.
- **Teaching order:** one enterprise, add a second, meet contention, set priority, read the shared asset, read the split.
- **Safe practice:** practice mode with a small cooler and a generous crew; priorities are reversible before the day advances.

## Usability risks

- **The arbitration loser is assumed broken** - prevention: the card says "waiting for hands, resume at 14:00" with a resume chip; recovery: the contention dialog reopens.
- **Shared cost is assumed split per enterprise** - prevention: the split table labels shared cost as farm-level when no split is published; recovery: the farm total reconciles to the ledger.
- **Capacity is assumed to refresh per enterprise** - prevention: one strip, one total, with the three demands shown against it; recovery: the strip explains the shortfall.
- **Trust risk - a per-enterprise profit number looks authoritative** - prevention: show "unavailable" rather than allocating shared cost by guess; recovery: the farm-level total is always shown.

- **The waiting lane looks broken** - prevention: a "waiting since 06:00 - resumes 14:00" chip that names the contended resource; recovery: one click reopens the contention dialog with the same two orders.
- **A per-enterprise shared cost is shown as if it were allocated** - prevention: "farm-level - not split" sits on the line, never a guessed percentage; recovery: the split table reconciles to the farm total in the ledger.

## Emotional experience and pacing

- **Before:** ambition - three enterprises feel like three chances.
- **During:** triage pressure, then the satisfaction of a schedule that fits.
- **After:** a balanced day feels earned; a starved lane feels like a real cost.
- **Peak and ending:** the peak is the first day all three settle; the ending is the season split, where the player decides which enterprise stays. Remove the feeling that waiting is a bug.

## Juice and feedback moments

- **Contention resolves** (level 1): the winning order slides into its slot and the loser gets a waiting chip; reduced motion: both states change at once; sound: none.
- **Shared asset stays green** (level 2): the cooler and power bars settle under their limits with the numbers final; reduced motion: static bars; sound: a soft hum, opt-in.
- **Three settlements post** (level 3): the three enterprise lines settle in sequence, then the shared cost line; reduced motion: final table; sound: three soft chimes, opt-in.

## Open questions

- Is three enterprises the right teaching load, or does two produce the same lesson with less noise?
- Should priority be manual, automatic, or a hybrid the player can override?
- Would a per-enterprise shared-cost allocation be worth engine work, or is farm-level honesty the better lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hands, fleet hours and power are shown as one shared pool across all three enterprises.
- [ ] A losing work order shows why it lost and when it can resume.
- [ ] The shared cooler or generator is debited once per use, visible in the card.
- [ ] Each enterprise settles once and NAV counts every asset bucket once.
- [ ] Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.
- [ ] Retiring an enterprise releases its share and leaves no orphaned orders.

- [ ] No tool name, JSON or enterprise id on the Capacity board; lanes read "Dairy", "Greenhouse" and "Apiary".
- [ ] Every number is bounded and unit-labelled: hands-hours, kW, litres and dollars, with tabular figures and the day's totals beside each demand.
- [ ] The deal is visible before commitment: the contention preview names the winner, the wait and the risk before a priority changes.
- [ ] Arbitration ends in an in-dialog result with the shared debit once, and a per-enterprise cost shows "unavailable" rather than a guess.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the loser's resume path.

## Core dependencies (out of scope)

- Scheduler arbitration, capacity derivation and carry-over are engine rules; the UI explains their decisions and never re-ranks them itself.
- Labor hours, fatigue and qualification are engine rules; the UI displays the result.
- Power draw, cooler capacity and shared-asset wear are engine authority; the UI shows the same state to all three lanes.
- Per-enterprise settlement and NAV are engine and scoring authority; the UI reconciles receipts to the ledger.
