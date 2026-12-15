# Chicken farmer (layers / broilers) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/01-chicken-farmer.md`. Focus: the Guided Farm experience of a poultry-only enterprise over a full season.

## Player fantasy

You run a small poultry farm and nothing else. Your days are made of feed scoops, warm eggs, bedding, and the quiet arithmetic of a flock that either pays or doesn't. You want to feel the rhythm of living animals turning your care into money - and you want to understand, at every step, why the flock is doing what it is doing.

## Goals

- **Acquire and house**: buy a starter flock at a published per-head price, choose housing (coop or coop + range), and see the range egg premium *before* committing.
- **Care daily**: feed, water, refresh bedding, watch health - with an adequacy meter that shows what the flock needs today, not a raw form field.
- **Collect and sell**: gather eggs into inventory with dozens, grade and range premium visible, then sell a lot on a ticket you can read line by line.
- **Treat responsibly**: call a vet, start treatment, and live with a withdrawal countdown that visibly blocks sales.
- **Run the lifecycle**: set incubator eggs, place chicks, force a molt, and eventually cull or retire the flock with an honest quote.
- **Close the loop**: a season recap that says what the flock produced, what it cost, and what it earned - so the next flock is a better decision.

## Where it appears

- **Guided Farm:** a Poultry card on the farmstead map; a Flock screen with Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs; suggestion cards ("Hens are laying well - collect and sell eggs"); journal lines and inbox results; the daily chore list.
- **Manual:** the livestock tool group (buy, manage, ration, health, sale, manure) with entity pickers - brief here; the persona's depth is not the point of this prompt.
- **AI cockpit:** a flock view showing calls, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Poultry card: hens, age, health band, eggs today, bedding age, any alert.
2. **Choose** one honest action: house, feed, collect, clean, treat, incubate, sell.
3. **Confirm** after a preview that names cost, expected eggs, premium and risk.
4. **See** the result: a journal line, an inbox entry, updated gauges and cash.
5. **Plan** the next step - usually the next day's eggs, or an incubator countdown - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy a starter flock | Shop > Animals or Flock > Add hens | Head count (60 starter), species, housing | Debits the published per-head price, creates the flock |
| Assign housing | Flock > Home | Coop / coop + range | Sets housing; range enables the egg premium, crowding raises risk |
| Set ration | Flock > Feed | Ration, water | Daily feed and water draw; a sudden switch shows the transition penalty |
| Collect eggs | Flock > Eggs or the daily chore | - | Today's eggs become inventory; range eggs carry the premium |
| Refresh bedding | Flock > Home | - | Clears the stale-bedding state after showing cost and labour |
| Treat / call vet | Flock > Health | Treatment, vet | Posts cost and starts the withdrawal timer that blocks sale |
| Set incubator eggs | Flock > Lifecycle | Egg count | Starts a 21-day incubation with a countdown |
| Place chicks | Flock > Lifecycle | Chick count, housing | Adds chicks once the hatch completes |
| Force molt | Flock > Lifecycle | - | Starts a timed molt with a visible production dip |
| Sell hens / eggs | Flock > Sell | Head or dozens, buyer | Posts a quote based on age, condition, grade and premium |
| Spread manure | Holdings or field action | Field, amount | Applies nutrients within setback and capacity rules |
| Set incubator eggs (detail) | Flock > Lifecycle > Incubator | Egg count as whole eggs, bounded 0 to the incubator's free tray space (shown as "84 of 120 eggs free"), defaulting to today's unset surplus; the flock is a picker labelled with hen count and age, never an id | Starts the 21-day countdown; an over-capacity entry clamps with an inline "the incubator holds 120 eggs" before Review |

## Screens and panels

- **Flock header (always visible):** hen count, age in days, condition and health, eggs per hen per day, range-premium badge, bedding chip, withdrawal chip.
- **Home:** housing cards with capacity bar and siting badges (predation, contamination, overcrowding); bedding age with a refresh action.
- **Feed:** current ration, adequacy meter, water demand, seasonality note, and a "switch ration" dialog that states the transition penalty before it applies.
- **Health:** condition and health gauges, disease cards, treatment log, withdrawal countdown, "Call vet" primary.
- **Eggs:** today's eggs, dozens, grade, range premium and price; "Collect" and "Sell lots" with a net preview.
- **Lifecycle:** a stage timeline (incubator -> chick -> pullet -> laying -> molt -> spent) with the current stage highlighted and a countdown per stage.
- **Sell:** a cull recommendation ("405 days, condition 2, health 68 - quote 150¢/head"), a quote table and a confirm dialog.
- **Empty state:** "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price."

## Feedback and consequences

- **Before commitment:** purchase cost, housing capacity and premium comparison, daily ration cost, treatment cost and withdrawal length, sale quote and the expected daily egg range.
- **After commitment:** journal in plain language ("Collected 51 eggs (4.25 dozen); range premium applied"), inbox with a link to the flock, cash and inventory deltas, settled gauges.
- **Warnings:** heat wave, stale bedding, withdrawal active, near capacity, HPAI or control-zone notice.
- **Never hide:** the range-versus-confinement premium difference, or the reason a sale is blocked (withdrawal, disease, depopulation).
- **The deal is visible before commitment:** the Review step repeats head count or egg dozens, unit price and premium, cost, cash before -> after, and the one consequence that matters (withdrawal days, range premium applied or not) - never only the button label.
- **In-dialog receipt:** confirming leaves a receipt in the dialog itself - seal, "51 eggs collected / 4.25 dozen", inventory and cash lines, the lesson, and "Do another" - instead of closing into a toast.

## Progression and unlocks

- **New player:** "House your hens" -> "Collect your first eggs" -> "Sell your first egg lot".
- **Mid game:** incubator and molt tabs after the first cycle; culling guidance as hens age.
- **Later:** multiple flocks, range expansion, biosecurity drills.

## Failure and recovery

- "This coop is full (1,500 hens). Build or free space before adding more." -> Manage housing.
- "These eggs are under a 5-day treatment withdrawal and cannot be sold yet." -> View withdrawal.
- "Heat stress is rising. Provide water and shade before the next day." -> Adjust care.
- "Stale bedding for 9 days is hurting the flock." -> Refresh bedding.
- "The flock was depopulated under a disease control order. Indemnity posted; no sales from this site until the zone clears." -> a persistent card, never a toast.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Daily chores appear as assignable work orders: feed and water check, egg collection, bedding, health watch. The crew panel shows who is assigned, hours, and what is skipped when nobody is free.
- The egg-collector automation, when owned, appears as a machine with condition, power and last run - and never hides the manual collect action.
- In the plan queue, multi-step chores can be staged: clean bedding *then* collect eggs.

## Accessibility and comfort

- Full keyboard path: map -> Poultry card -> tabs (arrow keys, Home/End) -> dialog -> confirm; focus trapped in dialogs and restored on close.
- No color-only status: premium, withdrawal and bedding each carry an icon and text.
- Units everywhere with tabular figures: "51 eggs / 4.25 dozen / 320¢ per dozen".
- Charts (lay curve, history) have a text summary and a data-table toggle.
- Reduced motion disables the egg-count animation; the day advance is never a long animation.
- 8th-grade copy; HPAI, molt and withdrawal are explained on first use.
- 360 px width is the reference phone: the flock header chips wrap, the tab strip scrolls inside itself, and no table forces horizontal page overflow.
- Every dialog target is at least 44 px on touch, axe reports no serious or critical violations with the Sell dialog open, and the accessible name of each control matches its visible label ("Collect eggs", not "collect_action").

## Player mental model and learnability

- **Prerequisites:** animals need feed, water and shelter; a flock ages; eggs come from healthy hens.
- **Likely misconception:** eggs arrive automatically and hens lay forever. The Poultry card must show the chain hens -> care -> eggs -> sale, and the lay curve must visibly decline with age and molt.
- **First success:** housing the starter flock and collecting the first egg lot.
- **Teaching order:** housing and the range premium, then daily feed and water, then collecting and selling eggs, then bedding and health, then withdrawal, then incubator, molt and culling.
- **Safe practice:** practice mode with the starter flock; the first egg sale is reversible; the Lifecycle tab stays locked until the first cycle completes.

## Usability risks

- **The withdrawal block reads as a bug** - prevention: Sell states the withdrawal, days remaining and the treatment that caused it; recovery: a link to the Health countdown.
- **The range premium is discovered only after housing** - prevention: both housing cards show the egg price and premium delta before confirm; recovery: a housing-change dialog previews cost and transition effects.
- **Today's eggs are read as a forecast** - prevention: "Collected today: 51 (settled)" is separated from "Tomorrow: 47-53 (estimate)"; recovery: the Eggs history table shows actuals against estimates.
- **The flock screen looks identical in every mode** - prevention: an autonomy badge in the header; recovery: it opens the mode explainer.
- **An uninspected flock shows a zero mite count** - prevention: "not inspected" with the last inspection date, never 0; recovery: Inspect from the Health tab before treating.
- **The treat dialog traps a keyboard player** - prevention: Escape closes with a discard guard and focus returns to the Health tab; recovery: the chosen treatment stays as a draft when reopened.

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock.
- **During:** a calm daily rhythm punctuated by a heat or disease card that demands a decision.
- **After:** pride when the egg money posts; gravity rather than glee when a flock is retired.
- **Peak and ending:** the first full egg sale is the peak; retiring the flock is the ending - show the flock's cumulative eggs and money earned. Remove any feeling of grind: never make the player repeat an unchanging chore more than it teaches.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card settles on the collected count; reduced motion: final count with a 150 ms highlight; sound: a soft cluck, opt-in.
- **Range premium on the sell ticket** (level 2): the premium line lights once and the net counts to the settled value; reduced motion: static badge and final net; sound: none.
- **Heat or disease card** (level 2): a calm amber card scales once with the cause and enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Flock retirement** (level 3): the ticket and a short recap (eggs, money, best day) appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is 60 hens the right starter size, or does daily collection become a grind before the first sale?
- Should hens be named individuals or an aggregate - and does naming build attachment or complicate culling?
- How much of the range premium should be explained before housing versus discovered at the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] Treatment withdrawal blocks Sell and states the days remaining.
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows current stage, next stage and days remaining.
- [ ] Manure is visible in holdings and can be applied or sold.
- [ ] Eggs show today's settled count separately from tomorrow's estimate.
- [ ] No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer are pickers labelled with hen counts, product names and outlet names.
- [ ] Every numeric input (head count, egg count, kg feed, treatment days) is bounded, unit-labelled and defaulted where safe; an out-of-range entry is explained inline before Review.
- [ ] The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after - before the confirm button, and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe has no serious or critical violations, the dialog is keyboard-complete with focus returned on close, and 360 px has no horizontal overflow.
- [ ] A test names the withdrawal block: a sale under an active treatment is refused with days remaining and the treating product.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and egg-premium math are engine calibration; the UI needs stable numbers.
- HPAI draws and control-zone enforcement are engine rules; the UX assumes they arrive as events with indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth.
