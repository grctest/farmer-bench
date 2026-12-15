# Dairy cow - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-07-dairy-cow.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Be the milker: a herd in the parlor every day, a bulk tank you keep cold, and a milk check that rises when you get components, SCC and cow comfort right. It is the most rhythmic livestock loop in the game.

## Goals

- Make the daily milking rhythm the core: milk, cool, ship, watch SCC.
- Teach the tank as a real object: near 3°C is good, 4°C is the safe maximum, 9°C is a full dump, and it warms each tick.
- Make the TMR a complete recipe: hay, silage, grain and mineral; missing any one cuts yield and health.
- Connect mastitis and milking frequency: 3x milking is more labour and more mastitis hazard, 2x is gentler.
- Teach the lactation calendar: 305-day lactation, 60-day dry period, dry-off at day 245, then rebreed.
- Show the milk check honestly: grade, components, SCC band and every dock.

## Where it appears

- **Guided Farm:** a Dairy barn card on the map; a Herd detail screen; a bulk-tank widget in the HUD; daily milking suggestion; a milk-check inbox card.
- **Manual:** livestock tools (`buy_livestock`, milking, ration, breeding, health, sale, manure) plus facility and tank tools.
- **AI cockpit:** the model's milking, dry-off, breeding and treatment calls and the milk-check outcome.

## Core loop

1. **Notice** the dairy strip: cows in milk, tank temperature, SCC band, days in milk, dry-off countdown, health.
2. **Choose** - milk, cool the tank, feed the TMR, treat mastitis, dry off, breed, ship milk, sell a cull cow.
3. **Confirm** - shipping milk previews grade, components, SCC dock and the net check.
4. **See** the milk check land in the inbox and the ledger, and the tank reset.
5. **Repeat** tomorrow - the rhythm is the game.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy dairy cows | Shop > Animals | Head (6-40), facility | Debits cash at the published per-head price |
| Assign parlor / freestall | Herd > Home tab | Facility | Sets milking and housing capacity |
| Milk | Herd > Milking tab or daily chore | 2x / 3x schedule | Produces milk into the tank; changes labour and mastitis hazard |
| Cool the tank | Tank widget | Cooling on/off | Holds near 3°C; without cooling it warms each tick |
| Set TMR | Herd > Feed tab | Hay, silage, grain, mineral | Daily intake and water; missing components cut yield and health |
| Treat mastitis | Herd > Health tab | Cow, treatment | Cost, withdrawal (injectable or feed) and milk discard |
| Dry off | Herd > Breeding tab | Cow | Ends lactation at the right day; prepares the 60-day dry period |
| Breed | Herd > Breeding tab | Cow, sire | 283-day gestation starts |
| Ship milk | Tank widget / Sell tab | Buyer | Graded settlement with components and SCC dock |
| Sell cull cow / calf | Herd > Sell tab | Animal, buyer | Separate beef-calf and cull-cow prices |

- **Control notes:** the TMR is four required pickers with stock on hand per component; milking frequency is a two-option control that states labour hours and mastitis hazard beside each option; ship litres are bounded by the tank's contents with a live net-check readout.

## Screens and panels

- **Herd header:** cows in milk, average days in milk, tank °C, SCC, milk today, health.
- **Tank widget (HUD):** a thermometer-style gauge with 3° / 4° / 9° marks, a "dump risk" state, litres, and a one-click "Cool" or "Ship" action.
- **Tabs:** Home, Feed, Milking, Breeding, Health, Calf, Sell, History.
- **Milking:** schedule choice, labour estimate, mastitis risk band, today's litres, tank link.
- **Feed:** four-slot TMR recipe with stock and missing states, intake and water demand, and a heat-intake note.
- **Breeding:** days in milk, dry-off due chip, gestation countdown, calving history, Wood-curve lactation chart with the current point and peak band.
- **Health:** mastitis cards, SCC trend, antibiotic screen status, withdrawal list with each clock (injectable, feed, milk discard), HPAI hold banner.
- **Sell:** milk check preview (grade, fat %, protein %, SCC band, base price, docks, net), calf card and cull-cow quote.
- **Empty state:** "No dairy herd yet. Cows need a freestall, a parlor and a working bulk tank."

## Feedback and consequences

- **Before commitment:** milk check preview by band, treatment cost and all three withdrawal clocks, dry-off consequence, breeding eligibility.
- **After commitment:** the milk check inbox card ("Grade A, 3.8% fat, 3.1% protein, SCC 180k, net X"), tank reset, cash line, and SCC trend update.
- **Warnings:** tank warming, tank at dump threshold, SCC rising, mastitis detected, HPAI hold, dry-off overdue, TMR component missing, heat stress.
- **A blocked shipment says why:** OK / WITHDRAWAL / TEMPERATURE / SCC, each with a plain sentence and the enabling action.
- **The deal before the button:** the ship dialog shows litres, grade band, component estimates, the SCC dock and the net check before -> after as an estimate, with the temperature and withdrawal state in the same block.
- **Receipt in the dialog:** the milk check stays on screen as a receipt (grade, fat/protein, SCC, base price, each dock, net) with the tank reset line, not only in the inbox.

## Progression and unlocks

- **New player:** "Buy cows and start milking" -> "Ship your first milk check" -> "Keep the tank cold".
- **Mid game:** SCC bands, components and the dry-off calendar unlock after the first lactation peak; 3x milking becomes a choice.
- **Later:** calf raising, cull-cow marketing, second barns and the AI cockpit milk-check history unlock with scale.

## Failure and recovery

- "The bulk tank reached 9°C and the milk was dumped." -> "Turn on cooling".
- "Milk is under withdrawal (milk discard 72 h remaining) and cannot be shipped." -> "View withdrawal".
- "SCC is over the rejection limit; the load will be refused." -> "Treat and review milking routine".
- "Antibiotic screen positive - the milk cannot ship." -> "View test".
- "HPAI isolation: milk and cow sales are blocked for 14 days." -> "View hold".
- Every blocked state is a persistent banner with a countdown.

## Workers and automation

- Milking, feeding, tank checks and health observation are work orders; the crew panel shows coverage and the labour difference between 2x and 3x.
- The robotic milker appears as a machine card with condition, power and last run; it never hides the manual milking action.
- AI mode: the cockpit shows milking schedule, dry-off and breeding decisions and their effect on the milk check.

## Accessibility and comfort

- Keyboard path map -> barn -> tabs; the ship-milk dialog traps focus and returns it.
- Tank temperature is text ("3.2°C - good") plus the gauge, never color alone.
- Components, prices and SCC use tabular figures with units.
- The lactation chart has a text summary and a data table.
- Reduced motion disables the milk-flow animation.
- At 360 px the tank widget and milk-check lines wrap without horizontal overflow; Cool and Ship are 44 px targets and never hover-only.
- Axe is clean for serious/critical issues on the dairy screen and ship dialog; the tank gauge's accessible name states "3.2°C - good" rather than a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows milk is produced daily, must be kept cold and is sold on quality.
- **Likely misconception:** the tank stays cold on its own. It warms each tick without cooling, so the tank widget must show the 3°/4°/9° marks and the dump risk as a live state.
- **First success:** milk the herd, ship one milk check and see the tank reset with grade, components and net pay.
- **Teaching order:** milking rhythm, tank temperature, TMR components, SCC and mastitis, dry-off and the lactation calendar.
- **Safe practice:** the "Buy cows -> Ship first milk check -> Keep the tank cold" guided chain before 3x milking and dry-off decisions unlock.

## Usability risks

- **Letting the tank reach 9°C** - prevention: the gauge turns to a dump-risk state with the consequence stated; recovery: "Turn on cooling" plus the dumped-milk line in the journal.
- **Shipping under withdrawal** - prevention: the ship dialog names WITHDRAWAL with the milk-discard hours left; recovery: the withdrawal card shows all three clocks.
- **Mixing up withdrawal clocks** - prevention: injectable, feed and milk-discard clocks are separate rows; recovery: each row states its own remaining time.
- **Trusting SCC as a vague number** - prevention: the SCC band with a plain label sits beside the price effect; recovery: the milk check shows the dock as a line item.
- **Three withdrawal clocks collapsed into one number** - prevention: injectable, feed and milk discard are separate rows with their own end times, and the ship dialog names which one blocks; recovery: each row expands to the treatment that started it.
- **A tank temperature that rounds to "4°C" while past the safe maximum** - prevention: the gauge shows one decimal and a band label ("good" / "at limit" / "dump risk"), never only a rounded integer; recovery: the dump event names the temperature reached.

## Emotional experience and pacing

- **Before:** rhythm and responsibility - animals that need you twice a day.
- **During:** steady focus with a recurring twinge at the tank temperature and SCC trend.
- **After:** a clean milk check is quietly satisfying; a refused load is a fair, explained setback.
- **Peak and ending:** the milk check landing in the inbox is the daily peak and ending; the rhythm itself is the long arc. Remove panic - the tank gauge should warn before it reaches dump temperature.

## Juice and feedback moments

- **Milking** (level 2): litres flow into the tank gauge; reduced motion: numeric litres update; sound: soft churn, opt-in.
- **Milk check** (level 2): the inbox card stamps the grade and the net check rolls; reduced motion: final figures; sound: none.
- **Tank cooling** (level 1): the thermometer settles toward 3°C with a "good" label; reduced motion: instant value; sound: none.
- **Mastitis detected** (level 1): a health card appears with the cow and the discard clock; reduced motion: same; sound: none.

## Open questions

- Is twice-daily milking too repetitive over a long run, and should the rhythm compress?
- Do students understand SCC as a herd-level penalty or as a cow-level disease before the first refused load?
- Should the dump consequence be reversible once, as a lesson, before it becomes permanent?

## Acceptance criteria

- [ ] A student can milk, cool, feed, treat and ship milk without reading JSON or a tool name.
- [ ] Milking, treatment and shipping show a preview and confirmation.
- [ ] The milk check and its docks appear in the journal/inbox and are inspectable.
- [ ] The tank temperature gauge shows the 3/4/9°C thresholds and the dump consequence.
- [ ] The TMR shows all four components as required.
- [ ] Mastitis and SCC are visible and drive the price before the player ships.
- [ ] All three withdrawal clocks (injectable, feed, milk discard) are shown separately.
- [ ] A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language.
- [ ] Dry-off at the right day is prompted and its consequence is explained.
- [ ] Milk, calf and cull-cow sales are distinct.
- [ ] Manure is visible and usable.
- [ ] Every number (litres, °C, SCC, ¢) is bounded, unit-labelled and formatted; the milk-check net is an estimate until the settlement posts.
- [ ] The ship dialog shows current tank state, withdrawal and SCC beside the choice, plus cash before -> after, before commitment.
- [ ] The milk check ends on an in-dialog receipt listing every dock, and also lands in the inbox.
- [ ] A blocked shipment names WITHDRAWAL, TEMPERATURE or SCC in plain words with the enabling action.
- [ ] A test would fail if the tank stopped warning before 9°C or if a withdrawal clock stopped blocking the ship action.

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI displays the signal.
