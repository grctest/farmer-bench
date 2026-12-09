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

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI displays the signal.
