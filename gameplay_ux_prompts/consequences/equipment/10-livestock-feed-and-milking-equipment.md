# Livestock feed and milking equipment - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/10-livestock-feed-and-milking-equipment.md`. Focus: the Guided Farm experience of feeding and milking a dairy herd with three bought specialist assets - the TMR mixer, the milking parlor and the bulk tank - and the herd-wide consequences when one of them fails.

## Player fantasy

You are the person who runs the dairy: you mix the ration, you run the milking, you keep the milk cold. You want to feel the daily rhythm of it and the real worry that comes with live animals - a bad ration that shows in every cow, a missed milking that raises cell counts, a tank that warms overnight and must be dumped. You want to see one machine's failure travel through the herd, the milk check and the processor's refusal, and you want the recovery to be real work, not a reset.

## Goals

- **See the baseline**: the three asset ids `tmr_mixer`, `milking_parlor` and `bulk_tank` with condition, hours, service, fuel, configuration stamps, herd head and health, SCC, ration policy, tank temperature and capacity, milk inventory.
- **Name the limit**: T1 specialist acquisition, 75 hp for the mixer, 6 parlor stalls, 2,000 L tank, 7 / 28 / 14-day leads, and the dairy bootstrap from the opening layer herd.
- **Feel the first effect**: a wrong ration lowers intake, a missed milking raises SCC, a cooling lapse raises tank temperature.
- **Watch it compound**: SCC and mastitis climb, spoilage share rises, milk grade falls, wear and missed milking windows accumulate.
- **See the spread**: one herd, shared milking capacity, contaminated milk, calves and water, processor standing.
- **Find it after the year boundary**: herd health, SCC, contamination, temperature history, service debt, damaged output.
- **Act on the first warning**: bad ration, missed milking, rising SCC, tank too warm, grounded machine, unsafe milk - cause, ids, deadline, action.
- **Recover at a real cost**: service, calibrate, clean, health work, cooling repair, dump and dispose, replace - once and bounded.
- **Face the buyer**: milk grade and SCC discount the check; refused milk has no easy outlet; a damaged machine sells low.
- **Reconcile**: feed and milk removal, repair, dump, receivables and NAV once.

## Where it appears

- **Guided Farm:** the Animals desk dairy page (herd, milk, tank), the Equipment desk specialist tiles, the ration mixer (components and policy), the milking routine card, the bulk tank card with temperature and spoilage, the herd health and alert cards, the dairy bootstrap card, and the milk check.
- **Manual:** the livestock, ration and machinery tool groups - herd picker, asset picker, ration form, milking form.
- **AI cockpit:** the job view with the ration/milking call, SCC and tank deltas, and any refused operator or configuration with its code.

## Core loop

1. **Notice** the dairy page: SCC, tank temperature, ration balance, milking due, mixer or parlor condition.
2. **Choose** the ration, the milking, the cleanout, the cooling service, or the repair.
3. **Confirm** with feed components, expected intake, milking count, expected SCC, cooling effect and cost.
4. **See** the herd and tank update, the milk check estimate, and the journal line.
5. **Check nightly**: the tank temperature and milk quality; the herd health; whether the processor will take tomorrow's milk.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy specialist asset | Shop | Mixer, parlor or tank | Posts cost and lead time; no phantom capacity before delivery |
| Bootstrap dairy herd | Animals desk | Herd, dairy path | Establishes dairy cows and the milking workflow with cost |
| Mix ration | Ration mixer | Components, herd | Sets intake, waste and hazard |
| Milk herd | Milking card | Herd, parlor | Adds milk; missed milking penalised |
| Clean parlor / unit | Milking card | Parlor | Lowers mastitis and SCC pressure |
| Service tank cooler | Tank card | Tank | Restores cooling capacity |
| Tank dump | Tank card | Share | Discards unsafe milk at a loss |
| Repair asset | Repair shop | Asset, parts | Posts downtime and cost |
| Sell milk | Milk check | Buyer | Settles grade, SCC discount and net |

- **Control specificity:** the herd and asset are pickers (the herd shows head, SCC band and milking due; the parlor its stalls, hygiene state and condition), ration components are multi-select rows with kg fields, and the buyer is a picker with each outlet's grade gates on disabled rows.
- **Bounds, units and defaults:** each ration component is a bounded kg number with a default from the current policy; milking count defaults to the herd's due units; dump share is a bounded percentage defaulting low with the loss shown live; every field shows kg, L, °C or $.

## Screens and panels

- **Dairy header:** cows, milk today, SCC band, tank temperature, days to next health task.
- **Asset tiles:** mixer, parlor and tank with condition, hours, service, configuration and fuel.
- **Ration mixer:** component list with the hazard codes, a ration balance bar, expected intake and waste, and a switch penalty note.
- **Milking card:** milking due, units, operator, hygiene state, missed milking count.
- **Bulk tank card:** litres against 2,000, temperature against the safe maximum, spoilage share, dump notice, cooler capacity and service state.
- **Herd health board:** SCC trend, mastitis cards, scheduled health tasks, withdrawal.
- **Milk check:** litres, grade, SCC discount, net - estimate until settled.
- **Empty state:** "No dairy yet. The farm starts with a layer flock; establish a dairy herd and buy a mixer, parlor and bulk tank."

## Feedback and consequences

- **Before commitment:** ration intake and hazard, milking count, expected SCC direction, cooling effect, cost and downtime - estimates labelled.
- **After commitment:** settled milk litres and grade, SCC movement, tank temperature, feed and repair lines, journal.
- **Warnings:** feed hazard, missed milking, SCC rising, tank above safe temperature, cooler service due, machine grounded, milk unsafe, withdrawal active.
- **Never hide:** a spoilage share that will dump the load, an SCC discount already applied, or a herd health effect that outlasts the milking.
- **Deal before commitment:** the ration and milking dialogs show expected intake, milking count, expected SCC direction, cooling effect, cost and downtime in one block before Confirm, with cash before → after where money moves; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the ration, milking and dump dialogs keep a receipt - settled litres, grade, SCC movement, tank temperature and feed or repair lines - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** bootstrap a small dairy, buy a parlor and tank, learn ration, milking and cooling.
- **Mid game:** the TMR mixer, feed hazards, mastitis and SCC, tank cooling service, repair.
- **Later:** herd-wide programs, contamination incidents, processor refusal, auction and collateral.

## Failure and recovery

- "The ration is short on protein. Intake and milk will fall." -> Rebalance the ration.
- "A milking was missed. SCC pressure has risen across the herd." -> Resume milking; the pressure persists.
- "The bulk tank is at 9 °C. Milk spoilage share is rising." -> Service the cooler or dump.
- "This milk is unsafe and the processor refused it." -> Dump and dispose; the loss is posted.
- "The parlor is grounded. Milking is paused and the herd is waiting." -> Repair or use an alternate capacity.
- "An unqualified operator was refused for the parlor." -> Assign a qualified worker.
- Every refusal keeps the herd and asset selected and names the next valid action.

## Workers and automation

- The crew panel shows who milks, who mixes feed and who cleans; skill, fatigue and hygiene state are visible.
- Health tasks are scheduled work with due dates, not hidden dice.
- The plan queue can stage: mix -> milk -> cool -> clean -> health task.

## Accessibility and comfort

- Keyboard path: dairy page -> ration or milking -> confirm -> milk check.
- SCC, temperature, hazard and withdrawal are icon plus text with numbers.
- Milk in L or kg, temperature in °C, feed in kg, $ with tabular figures.
- Reduced motion: the tank gauge settles; a mastitis warning does not flash.
- SCC, TMR, hazard codes, spoilage, withdrawal and parlour hygiene have plain-language tooltips.
- The ration mixer and milking card fit 360 px with no horizontal overflow; component steppers and Confirm are 44 px targets; axe reports no serious or critical violations in the milking dialog.
- The SCC band and tank temperature are icon plus words with numbers ("SCC watch - 240k, tank 4 °C"), never colour alone.

## Player mental model and learnability

- **Prerequisites:** animals eat a balanced ration; milk must be clean and cold; sick cows make less and worse milk; machines need service.
- **Likely misconception:** "the milk is fine as long as the cows look fine." The dairy header must show SCC and tank temperature before they become visible to the eye, so the player learns the hidden slope.
- **First success:** a full week of milking with a stable SCC and a tank that stays cold.
- **Teaching order:** ration -> milking routine -> cooling -> SCC and mastitis -> health tasks -> repair -> refusal and disposal.
- **Safe practice:** practice mode; the ration is previewed; milk can be dumped before it is refused.

## Usability risks

- **A cooling lapse is noticed only after the tank dumps** - prevention: the tank card shows temperature trend and spoilage share from the first warm tick; recovery: service the cooler before the load is lost.
- **A missed milking is not connected to SCC** - prevention: the milking card shows the missed count and the herd pressure together; recovery: resume and treat.
- **A ration switch looks free** - prevention: the switch penalty and expected intake change are shown before commit; recovery: phase the change over days.
- **Milk check numbers are trusted without a source** - prevention: the check labels estimate versus settled, and the SCC discount line is itemised; recovery: open the settlement receipt.
- **The parlor is grounded and milking is simply greyed** - prevention: the disabled Milking button names the reason ("parlor grounded - repair or use alternate capacity") with the repair action beside it; recovery: the herd stays selected so the next valid action is one click.
- **A tank with no temperature reading reads as cold** - prevention: a missing probe shows "not published - no reading" with the spoilage share held, never 0 °C or green; recovery: service the probe and the card fills in.

## Emotional experience and pacing

- **Before:** the morning responsibility of animals that depend on you.
- **During:** steady rhythm in the milking parlour; quiet focus on the ration.
- **After:** relief at a clean tank, or the sober weight of a dump.
- **Peak and ending:** the peak is a full tank of high-grade milk within temperature; the ending is the milk check and the herd's health record. Remove shame: a dump is a hard but teachable decision, shown as one.

## Juice and feedback moments

- **Milking completes** (level 2): the milk total ticks up and the tank gauge rises; reduced motion: final numbers; sound: a soft rhythmic pump, opt-in.
- **Tank at safe temperature** (level 2): the temperature dot settles green with a text label and the spoilage share drops; reduced motion: final dot; sound: none.
- **Milk check settles** (level 3): the grade, SCC discount and net land line by line on the receipt; reduced motion: final receipt; sound: a quiet stamp.
- **Tank dump** (level 3): the load dims and the loss line posts; reduced motion: final line; sound: one low note, opt-in.

## Open questions

- How much of the ration model should a student see, versus a simple balance bar?
- Should a tank dump be automatic or a player decision with a deadline?
- Is one herd enough, or should the dairy be a separate enterprise with its own failure modes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dairy bootstrap path is disclosed with cost before it runs.
- [ ] SCC and tank temperature are visible before they reach the processor.
- [ ] A missed milking, a bad ration and a cooling lapse each show their herd-wide effect.
- [ ] Unsafe milk is refused at every outlet and dumping posts the loss once.
- [ ] Feed, milk, repair and dump entries reconcile once in the ledger.
- [ ] No raw asset id (`tmr_mixer`, `milking_parlor`, `bulk_tank`), tool name or JSON appears on a player surface; the machine is named in words.
- [ ] Ration kg, milking count and dump share are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The ration and milking dialogs show the deal (intake, count, SCC direction, cost, cash before → after) before Confirm and end in a receipt with "Do another".
- [ ] The milking dialog is 360 px overflow-free and axe serious/critical clean, and SCC and tank temperature read without colour.

## Core dependencies (out of scope)

- Ration evaluation, SCC, mastitis, milk spoilage, cooling and herd health are engine procedures; the UI displays them.
- Milk grade, settlement multipliers, asset capacity and buyer gates are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
