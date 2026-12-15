# Egg collector - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-07-egg-collector.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Wake up to a full egg tray: a machine that walks the nest boxes overnight so no egg is cracked or left behind, and the morning is about grading and selling, not gathering.

## Goals

- Show the collector's output as a real egg lot: roughly 0.08 dozen per hen, valued at the market egg price.
- Make the flock-size gate concrete: 200+ hens before it pays.
- Teach the daily loop: collect overnight, grade in the morning, sell when the price and withdrawal allow.
- Upkeep: 2 kW, condition wear, 200,000¢ service.
- Keep the withdrawal gate intact: eggs from a treated flock are still blocked from sale even if collected.

## Where it appears

- **Guided Farm:** a Poultry barn machine slot, an Automation card, a morning "Eggs collected" inbox card, and a sale suggestion.
- **Manual:** operations tools plus the layer egg and sale tools; the collector creates the lot, the player sells it.
- **AI cockpit:** the model's collector setup and the egg lots it generated.

## Core loop

1. **Notice** the collector card and the morning egg tally.
2. **Choose** - buy, bind the rule, service, sell eggs, or sell the asset.
3. **Confirm** the purchase with cost, power, labour saved and the flock-size check.
4. **See** the egg lot appear in inventory with grade and value.
5. **Sell** the lot when the market and withdrawal status allow.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy egg collector | Machinery > Automation | Confirm | Posts capital and cash once; needs 200+ head |
| Bind `overnight_work_continuation` | Automation card > Rule | Flock | Enables nightly collection |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell eggs | Eggs lot card | Buyer | Posts graded egg revenue |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |

- Buy, Bind and Sell eggs are picker-first: Buy confirms capital, the 2 kW draw, the 200-hen check and the labour saved; Bind flock selects the layer flock by name (never a flock id); Sell eggs selects the buyer and shows dozens, price per dozen and the withdrawal state, with Sell disabled under a withdrawal and the days remaining on the button.

## Screens and panels

- **Collector card:** condition bar with 10% marker, 2 kW chip, rule chip, bound flock, last run, dozens collected.
- **Morning egg card:** dozens, grade, market price per dozen, withdrawal chip, "Sell" action.
- **Flock link:** takes the player to the layer flock screen so collection and flock health stay connected.
- **Power card:** 2 kW draw.
- **Empty state:** "No egg collector. Hens lay every day; a collector costs X¢ and needs 200+ hens."

## Feedback and consequences

- **Before commitment:** cost, upkeep, power, labour saved, flock-size check.
- **After commitment:** nightly egg totals, lot creation, cash on sale, condition updates.
- **Warnings:** scale not met, no flock bound, no power, worn out, withdrawal active on the eggs, storage full.
- **Prices are real:** the dozen price shown is the catalog/market price, not a hardcoded guess; if the catalog price changes the UI follows it.
- **In-dialog receipt:** Buy, Service and Sell eggs end with a receipt - cash settled once, the condition restored, or for a sale dozens x price with the buyer named - and the morning egg card keeps the sale receipt until dismissed.
- **Deal visible before commitment:** the buy preview reads "capital X¢ + 2 kW of Y kW supply - about 0.08 dozen per hen", and the sale preview reads "48 dozen x 2.10¢ = 100.80¢ - no withdrawal", so the price and the gate are visible before the button.

## Progression and unlocks

- Appears when the flock passes 200 hens or the player first sells eggs.
- Tutorial beat: "automate the morning gather".
- Multiple collectors and AI cockpit comparison unlock with flock scale.

## Failure and recovery

- "You need at least 200 hens for an egg collector." -> "See flock".
- "No flock is bound; nothing was collected." -> "Bind flock".
- "No power - collection did not run." -> "Check power".
- "These eggs are under a treatment withdrawal and cannot be sold." -> "View withdrawal".
- "The collector is worn out." -> "Service".

## Workers and automation

- Crew panel shows 1.25 h/day saved and 0.5 h/day still required (grading and selling).
- Manual egg collection remains available.
- AI mode: the cockpit shows the lots created and whether the model sold or held them.

## Accessibility and comfort

- Keyboard path to card and dialogs.
- Condition, withdrawal and power use text + icon.
- Dozens, prices and dates use tabular figures with units.
- Reduced motion disables the conveyor animation.
- Escape closes the buy, service and sell dialogs with a discard guard, and focus returns to the collector or morning egg card.
- At 360 px the collector card's condition bar, power chip and flock link stack with no horizontal overflow; the Sell button and buyer picker keep 44 px targets, and axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows hens lay eggs daily, eggs are gathered and graded and eggs can be sold.
- **Likely misconception:** collected eggs are automatically sellable. A treatment withdrawal still blocks the sale, so the morning egg card must carry the withdrawal chip next to the Sell action.
- **First success:** collect overnight, find the morning egg lot with grade and price, and sell it.
- **Teaching order:** the morning gather, grading and the market price, the withdrawal gate, then scale (200+ hens), power and service.
- **Safe practice:** it appears when the flock passes 200 hens or the player first sells eggs, and manual collection remains.

## Usability risks

- **Selling eggs under withdrawal** - prevention: the withdrawal chip disables Sell with days remaining; recovery: "View withdrawal" links to the flock health card.
- **Assuming a fixed egg price** - prevention: the price shown is the catalog/market value and updates with it; recovery: the lot card states the source of the price.
- **Missing a stalled collector** - prevention: condition, power and rule state on the collector card; recovery: each failure names the next action.
- **Unbound flock** - prevention: the card shows the bound flock or "none"; recovery: "Bind flock" from the error.
- **A disabled Sell with no visible reason** - prevention: under withdrawal the button reads "Sell blocked - withdrawal, 6 days left" and the chip sits beside it; recovery: "View withdrawal" opens the flock card.
- **A missing egg price read as zero** - prevention: if the market price is unavailable the card says "price not available" and Sell waits; recovery: the lot card names the source of the price once it returns.
- **A collector that looks idle but is worn** - prevention: condition is a percentage with a text state and the 10% marker; recovery: Service is one click from the card.

## Emotional experience and pacing

- **Before:** hopeful - mornings could be easier.
- **During:** a pleasant routine as the tray fills and the price is read.
- **After:** a small daily win when the lot sells.
- **Peak and ending:** the first full morning egg card is the peak; the weekly egg revenue line is the ending. Remove grind - gathering should stop being a chore.

## Juice and feedback moments

- **Morning collection** (level 2): the egg tray fills and the dozen count posts on the inbox card; reduced motion: count update; sound: soft cluck, opt-in.
- **Egg sale** (level 1): the lot card posts dozens times price with the withdrawal chip cleared; reduced motion: final numbers; sound: none.
- **Collector stalled** (level 1): the card shows the reason with a fix button; reduced motion: same; sound: none.

## Open questions

- Is 0.08 dozen per hen intuitive, or should the UI show eggs per hen?
- Do students connect flock health to egg output before the first bad week?
- Should grading be automatic, or is it the interesting morning decision?

## Acceptance criteria

- [ ] A student can buy, bind and sell collected eggs without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Collected lots and sales appear in the journal/inbox and are inspectable.
- [ ] The egg price shown matches the catalog/market value.
- [ ] Withdrawal blocks egg sale with the days remaining.
- [ ] Power loss or a worn collector stops collection with a next action.
- [ ] The 200-head minimum and cap are enforced clearly.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The collector card shows the bound flock by name, the 2 kW load, the rule state and the condition with a text state.
- [ ] The sale dialog shows dozens, the market price per dozen, the buyer and the withdrawal state, and blocks with the days remaining.
- [ ] The egg price on the card always matches the catalog/market value, and an unavailable price says so instead of showing 0.
- [ ] Buy and Service preview the cash line and the effect before confirmation, and the receipt settles each once.
- [ ] At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the sale dialog open.

## Core dependencies (out of scope)

- The 0.08 dozen/head yield, condition decay and power gating are engine rules.
- Egg grading and prices are catalog/engine truth.
- Flock production, health and withdrawal come from the livestock system.
- Power comes from the power system.
