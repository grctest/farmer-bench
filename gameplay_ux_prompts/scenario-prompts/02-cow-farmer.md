# Cow farmer (dairy / beef cattle only) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/02-cow-farmer.md`. Focus: the Guided Farm experience of a cattle-only enterprise - dairy, cow-calf or finishing - across a full 365-day season.

## Player fantasy

You run cattle and nothing else. Your days are milking and cooling, a calf on the ground, a pen of feeders putting on weight, and a manure pile that must go somewhere legal. You want to feel the herd as a living ledger - a cow in milk, a dry cow, a bull's genetics, a tank that has to stay cold - and to understand, every day, why the tank is warm, why a sale is blocked, and what the next calf is worth.

## Goals

- **Read the herd**: see cows by stage (lactating, dry, pregnant, calf, feeder), calving dates, feed cover, tank temperature and manure standing on one screen before deciding anything.
- **Acquire and house**: buy dairy cows, cow-calf pairs or feeders at a published price, and see housing capacity and pasture/feed needs before the truck arrives.
- **Reproduce**: breed naturally or by AI, read heat and gestation, check pregnancy, assist a difficult birth, and give colostrum in time.
- **Feed well**: mix a TMR or set a ration that matches the phase, with bunk space, transition penalty and reserve days visible.
- **Milk and grow**: collect milk, cool the tank, read components and SCC, dry a cow off, and follow a beef calf from birth to finish weight.
- **Stay healthy and legal**: treat, call a vet, honour withdrawal, keep movement certificates and standstills straight, and handle manure within setbacks and winter bans.
- **Sell honestly**: milk lots, cull cows, calves and graded carcasses each on a ticket you can read line by line.
- **Close the year**: a recap that reconciles cash, herd value and NAV so the next season is a decision, not a gamble.

## Where it appears

- **Guided Farm:** a Cattle card on the farmstead map; a Herd screen with Home, Dairy, Breeding, Feed, Health, Manure, Sell and History tabs; a tank card, a calving-pen card and a manure gauge; suggestion cards ("The tank is 5 C - service the cooler"); journal lines, inbox results and the daily chore list.
- **Manual:** the livestock tool group (buy, manage, ration, health, sale, manure, dairy) with entity pickers instead of free-text ids - brief here.
- **AI cockpit:** a herd view showing calls, reasoning summary, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Cattle card: cows, lactating count, calves due, tank temperature, feed days, manure standing, any alert.
2. **Choose** one honest action: house, feed, milk, cool, breed, calve, treat, spread, sell.
3. **Confirm** after a preview that names cost, affected animals, expected milk or gain, and risk.
4. **See** the result: a journal line, an inbox entry, updated gauges, cash and tank.
5. **Plan** the next step - usually tomorrow's milking, a calving watch, or a manure haul - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy cattle | Shop > Animals or Herd > Add | Class (dairy cow, beef cow-calf, feeder), head, housing | Debits the published price, creates the herd with starter reserves |
| Assign housing or pasture | Herd > Home | Barn, pasture, paddock | Sets capacity and grazing; overstocking raises condition and mortality pressure |
| Mix and feed | Herd > Feed | Components, ration id, kg, phase, transition days, bunk cm/head | Draws real lots; a sudden switch applies the transition penalty |
| Milk and cool | Herd > Dairy | Cow or pen, cooler | Collects milk, fills the tank; warm milk risks a dump |
| Breed / calve | Herd > Breeding | Method (natural, AI), sire, dams | Starts gestation; calving, dystocia and colostrum arrive on the due date |
| Treat / call vet | Herd > Health | Animal, treatment, vet | Posts cost and starts withdrawal that blocks milk and meat |
| Schedule health | Herd > Health > Programme | Task kind, interval | Queues vaccines and diagnostics; the fridge must stay cold |
| Handle manure | Herd > Manure or field action | Facility, field, amount | Registers storage, hauls or applies within setbacks and season bans |
| Sell | Herd > Sell | Milk lot, cull cow, calf, carcass | Posts one quote with grade, condition and premiums itemized |
| Mix and feed (detail) | Herd > Feed > New ration | Ration picker labelled by phase with its ingredient list; kg per head bounded by bunk space and reserve days, step 0.5 kg, defaulting to the phase's recommended rate; transition days defaulting to 7 | Draws real lots; an over-bunk entry shows "bunk allows 18 kg/head" inline before Review |

## Screens and panels

- **Herd header (always visible):** cow count by stage, lactating cows, calves due, tank temperature, SCC chip, feed days, manure days, withdrawal chip, standstill chip.
- **Dairy:** tank card with milk kg, fat and protein, SCC, cooler condition and a "dump" action; lactation curve per cow with days in milk and dry-off date; a parlor or robot card that states whether milking is possible.
- **Breeding:** calving calendar, heat and breeding window, gestation bar, pregnancy-check results, sync protocol and embryo-transfer records, a dystocia-risk card with "assist birth" and "give colostrum".
- **Feed:** current ration, adequacy meter, TMR components, bunk space, reserve coverage, and a switch dialog that shows the transition penalty first.
- **Health:** body condition, lameness, mastitis, vaccine and diagnostic history, fridge temperature, withdrawal countdown, movement certificate and standstill.
- **Manure:** storage level, MMP status, field application records, N/P/K units per field, setback and winter-ban warnings.
- **Sell:** milk ticket, cull quote with age, condition and health, calf lots, carcass grade, and a confirm dialog.
- **Empty state:** "No cattle yet. The Shop sells dairy cows, cow-calf pairs and feeders; a barn and a milking parlor unlock the first milk sale."

## Feedback and consequences

- **Before commitment:** purchase price, housing capacity and feed need; ration cost and transition penalty; treatment cost and withdrawal length; cooler power cost; sale quote with the milk price decomposed into base, components and SCC deduction.
- **After commitment:** journal in plain language ("Collected 1,240 kg milk at 4.1% fat, 3.3% protein; SCC 180k; tank 3.8 C"), inbox with a link to the herd, cash and inventory deltas, settled gauges.
- **Warnings:** heat stress, mastitis, lameness, warm tank, manure storage near full, winter spreading ban, disease quarantine or standstill.
- **Never hide:** why a tank was dumped, why a milk or meat sale is blocked, whether a value is an estimate or a settlement, or the difference between a base quote and a net ticket.
- **The deal is visible before commitment:** the Review step restates the animals affected, milk or gain expected (labelled an estimate), ration or treatment cost, the tank or withdrawal consequence, and cash before -> after.
- **In-dialog receipt:** a milk collection, treatment or sale ends with a receipt in the dialog - seal, settled kg or quote, component and SCC lines, the lesson, and "Do another" - not a toast after the dialog closes.

## Progression and unlocks

- **New player:** "House your first cows" -> "Milk and cool a tank" -> "Sell your first milk lot".
- **Mid game:** breeding and calving, calf raising, health programme, manure records.
- **Later:** embryo transfer and sync protocols, robotic milker, beef finishing and graded carcasses, multiple herds.
- **Depth switch:** in cohort detail the herd is a set of groups; in individual detail cows carry ids, condition and history - the same screens render both, with a badge that says which mode is active.

## Failure and recovery

- "The tank is above 4 C. Milk will be dumped if it is not cooled." -> Service cooler.
- "This cow is under a 5-day treatment withdrawal. Milk cannot be sold." -> View withdrawal.
- "No parlor or serviced robot is available. The herd cannot be milked." -> Build or service the parlor.
- "Manure storage is at 92% and the next haul is 3 days out." -> Haul or spread within the rules.
- "This field is inside the winter spreading ban." -> Store until the season opens.
- "The animal is under a movement standstill and cannot leave the farm." -> View certificate.
- "The calf needs colostrum in the next 2 hours." -> Give colostrum.
- Every rejection stays in the journal with a plain-language code and the next valid action, and the typed input is preserved.

## Workers and automation

- Milking, feeding, bedding and health watch appear as assignable work orders; the crew panel shows who is assigned, hours, and what is skipped when nobody is free.
- The milking parlor and robotic milker are machines with condition, power and last service - and the manual milk action is never hidden.
- The plan queue stages sequences ("milk, then cool, then sell") and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Cattle card -> tabs (arrow keys, Home/End) -> dialog -> confirm; focus trapped in dialogs and restored on close.
- No color-only status: withdrawal, standstill, heat and SCC each carry an icon and a word.
- Units everywhere with tabular figures: "1,240 kg", "4.1% fat", "SCC 180k cells/mL", "3.8 C", "cm bunk".
- The lactation curve, tank-temperature log and manure gauge each have a text summary and a data-table toggle.
- Reduced motion disables the count-ups and tank animations; numbers land on the settled value.
- 8th-grade copy; SCC, dry-off, dystocia, colostrum and MMP are explained on first use.
- 360 px width is the reference phone: the herd header chips wrap, the tank card stacks above the tab strip, and the TMR component table scrolls inside its own container instead of widening the page.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the Sell dialog open, and each control's accessible name matches its visible label ("Cool the tank", not "cooler_toggle").

## Player mental model and learnability

- **Prerequisites:** cows need feed, water and shelter; milk comes from a calving; a lactation rises, peaks and declines; manure is both nutrients and a liability.
- **Likely misconception:** a cow gives milk forever and more feed always means more milk. The Dairy tab must show the lactation curve and the dry-off date, and a feed change must show an expected response band with its transition cost.
- **First success:** milking a cow, cooling the tank and selling the first milk lot.
- **Teaching order:** house -> feed -> milk and cool -> sell -> calving and colostrum -> health and withdrawal -> manure -> breeding aids (sync, embryo transfer) -> finishing.
- **Safe practice:** practice mode with a starter herd; milk sales can be previewed and cancelled; calving assistance is rehearsed without losing the cow.

## Usability risks

- **The tank temperature is read as the barn temperature** - prevention: the tank card names the sensor and shows the head-weighted milk temperature; recovery: link to cooler service.
- **A high SCC is blamed on the tank, not the cows** - prevention: the SCC card lists the top contributing cows; recovery: open the cow list sorted by SCC.
- **A withdrawal block reads as a bug** - prevention: Sell states the drug, the days remaining and the affected cows; recovery: link to the Health countdown.
- **A sale quote is read as net** - prevention: the quote is labeled "base, before grade, fees and transport"; recovery: open the full ticket preview.
- **Trust risk - the milk price looks settled when it is an estimate** - prevention: components and SCC deductions are marked estimate until the tank settles; recovery: the settled ticket shows each adjustment with its source.
- **A missing component test reads as a perfect tank** - prevention: "not tested" rows with the last test date, never 0% fat or 0 SCC; recovery: run the test from the Dairy tab before the tank is sold.
- **An unread manure gauge reads as an empty pit** - prevention: "not published" when the engine has no reading, with a source link; recovery: open the Manure tab to see the last recorded haul.

## Emotional experience and pacing

- **Before:** responsibility and quiet ownership of a herd that depends on you.
- **During:** the steady rhythm of milking punctuated by a calving, a warm tank or a lame cow that demands a decision.
- **After:** pride when the milk ticket posts; gravity rather than glee when a cow is culled.
- **Peak and ending:** the first full tank sale is the peak; the season recap is the ending - show the herd's milk, calves and money. Remove helplessness: every loss names its cause and the option that remains.

## Juice and feedback moments

- **Milk collection** (level 2): litres tick into the tank and the tank card settles on the collected value; reduced motion: final values with a 150 ms highlight; sound: a soft pump rhythm, opt-in.
- **Calving success** (level 3): the calf card appears with sex, weight and colostrum timer; reduced motion: static card and final numbers; sound: one warm low note, opt-in.
- **Warm-tank warning** (level 2): a calm amber card with the current temperature and the service action; reduced motion: static card; sound: one low note, opt-in.
- **Herd retirement or cull sale** (level 3): the ticket and a short recap of that animal's production appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is the milking day a fixed ritual (twice a day) or a flexible chore the player schedules, and which teaches the lactation curve better?
- Should cows be named individuals in individual detail, or does attachment make culling too painful for a classroom?
- How much manure compliance can a student hold before it turns into paperwork, and what should be automated?
- How do we teach a 305-day lactation inside a compressed 365-day season without making the calendar feel fake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Tank temperature, SCC and cooler service are visible before milk can be dumped.
- [ ] Dry-off shows the lactation curve and the expected production change before it is confirmed.
- [ ] Calving shows colostrum timing and dystocia risk before assistance is needed.
- [ ] A treatment withdrawal blocks both milk and meat sale and states the days remaining.
- [ ] Manure shows N/P/K units, storage level, setbacks and the winter ban before application.
- [ ] Every outlet - milk, cull cow, calf, auction, carcass - shows the same sale gate and the same reason when refused.
- [ ] The recap separates settled cash from estimated herd value, and says "not available" for any margin the engine does not publish.
- [ ] No raw tool name, JSON or id appears on the herd surface; pen, cow and outlet choices are pickers labelled by stage, condition and buyer.
- [ ] Every number (kg fed, milk kg, SCC, tank C, treatment days, manure tonnes) is bounded, unit-labelled and defaulted where safe; estimates are marked and a missing reading says "not published", never 0.
- [ ] The milk or cull sale dialog shows components, SCC deduction, base quote and net - with each line's source - before confirm, and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe is clean for serious/critical violations, keyboard focus is trapped then returned, and 360 px shows no horizontal overflow.
- [ ] A test names the tank dump path and the withdrawal block: warm milk and treated cows are refused with a reason and the next action.

## Core dependencies (out of scope)

- The lactation curve, gestation, dystocia probability, milk component pricing, tank cooling and manure nutrient math are engine calibration; the UI displays their outputs and never recomputes them.
- Cattle, feed, milk and carcass prices, grades and outlet rules are catalog/engine truth.
- MMP cadence, setback and winter-ban enforcement are engine rules; the UI surfaces the status and the reason.
- If the engine cannot produce a dairy-only or beef-only margin, the season recap shows an honest unavailable state instead of a UI estimate.
