# Laying-hen flock - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-01-layer-hen.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Raise a small laying flock from chicks to a steady egg business, keeping the hens healthy and the eggs premium, then retire the flock at the right moment instead of feeding birds that have stopped paying.

## Goals

- Let a student buy a starter flock, house it well and see eggs (and egg money) arrive day by day.
- Make the trade-offs legible: coop plus range earns a better egg price than confinement; good feed and fresh bedding keep lay high; heat, stale bedding and disease cut it.
- Teach the production lifecycle: incubator eggs, chicks, pullets, laying hens, molt, spent hens.
- Make culling and biosecurity decisions feel consequential but recoverable, with clear previews.
- Keep stewardship visible: water, bedding, manure and disease response are part of the score, not hidden numbers.

## Where it appears

- **Guided Farm:** a "Poultry" card on the farmstead map and a Flock detail screen, plus suggestion cards ("Your hens are laying well - collect and sell eggs"), journal entries and inbox results.
- **Manual:** the livestock tool group (`buy_livestock`, `manage_poultry`, ration, health, sale and manure tools) with schema-driven forms and an entity picker for the flock.
- **AI cockpit:** a flock view in the model's job context showing tool calls on the flock, the reasoning summary, the resulting state deltas and any rejected call with its code.

## Core loop

1. **Notice** the Poultry card: hen count, age, health, eggs today, bedding age and any alert.
2. **Choose** an action from the flock screen: buy hens, house them, set feed, collect eggs, clean bedding, treat, or sell.
3. **Confirm** in the action dialog with a preview of cost, expected eggs, premium and risk.
4. **See** the result in the journal, inbox and updated flock card (eggs/hen/day, health, cash).
5. **Plan** the next step - often waiting for the next day's eggs or preparing the incubator - with a plan-queue chip.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy laying hens | Shop > Animals, or Flock > "Add hens" | Head count (starter 60), housing | Debits cash at the published per-head price, adds hens to the flock |
| Assign housing | Flock > Home tab | Coop / range toggle | Sets housing; range enables the egg premium, overcrowding or bad siting raises risk |
| Set ration | Flock > Feed tab | Ration (layer ration, grain substitute), water | Daily feed/water draw; correct ration keeps lay; an abrupt switch shows a penalty |
| Collect eggs | Flock > Eggs tab or daily chore | - | Moves today's egg dozens into inventory; range eggs carry the premium |
| Refresh bedding | Flock > Home tab | - | Clears the stale-bedding state; cost and labour shown first |
| Treat / call vet | Flock > Health tab | Treatment, vet service | Posts cost, starts a withdrawal timer that blocks sales |
| Set incubator eggs | Flock > Lifecycle tab | Egg count | Starts a 21-day incubation with a countdown |
| Place chicks | Flock > Lifecycle tab | Chick count, housing | Adds chicks/pullets once hatch completes |
| Force molt | Flock > Lifecycle tab | - | Starts a timed molt with a visible production dip and recovery |
| Sell spent hens | Flock > Sell tab | Head count, buyer | Posts a per-head quote based on age, condition and health |
| Spread manure | Holdings > Manure, or field action | Field, amount | Applies nutrients within setback and capacity rules |

## Screens and panels

- **Flock header:** hen count, age in days, average condition and health, eggs/hen/day, range premium badge, bedding-age chip, withdrawal chip.
- **Tabs:** Home, Feed, Health, Eggs, Lifecycle, Sell, History. Each tab has a one-line "what this does" hint.
- **Home:** housing picker (coop, coop + range, other), capacity bar (used / 1,500), siting risk badges (predation, contamination, overcrowding), bedding state with days since change.
- **Feed:** current ration card with adequacy meter, water demand, seasonality note, and a "switch ration" dialog warning of the transition penalty.
- **Health:** condition and health gauges, active disease cards, treatment history, withdrawal countdown, "Call vet" primary button.
- **Eggs:** today's eggs, dozens, range premium, grade, price preview, "Collect" and "Sell lots" actions.
- **Lifecycle:** a horizontal timeline (incubator -> chick -> pullet -> laying -> molt -> spent) with current stage highlighted and a countdown per stage.
- **Sell:** a cull recommendation card ("This hen is 405 days old, condition 2, health 68 - cull quote 150¢/head") with a quote table and a confirm dialog.
- **Empty state:** "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price."

## Feedback and consequences

- **Before commitment:** purchase cost, housing capacity and premium, ration cost per day, treatment cost and withdrawal length, sale quote, and the expected daily eggs range.
- **After commitment:** journal lines ("Collected 51 eggs (4.25 dozen), range premium applied"), inbox results with a link to the flock, cash and inventory deltas, and updated gauges.
- **Warnings:** heat wave incoming, bedding stale in 2 days, egg withdrawal active, coop near capacity, HPAI/control-zone notice.
- **Never hide:** the egg premium difference between range and caged, and the reason a sale is blocked (withdrawal, disease, depopulation).

## Progression and unlocks

- **New player:** a tutorial objective "House your hens" leads to "Collect your first eggs", then "Sell your first egg lot".
- **Mid game:** the incubator and molt tabs unlock after the first flock cycle; culling guidance appears once a hen ages.
- **Later:** biosecurity drills, range expansion and multiple flocks unlock as the farm grows; the AI cockpit adds a flock filter once the player has used the AI mode.

## Failure and recovery

- "This coop is full (1,500 hens). Build or free space before adding more." -> button "Manage housing".
- "These eggs are under a 5-day treatment withdrawal and cannot be sold yet." -> button "View withdrawal".
- "Heat stress is rising. Provide water and shade before the next day." -> button "Adjust care".
- "Stale bedding for 9 days is hurting the flock." -> button "Refresh bedding".
- "The flock was depopulated under a disease control order. Indemnity was posted; no sales are possible from this site until the zone clears." -> a persistent card, not a toast.
- Every rejection stays in the journal with its code in plain language and the next valid action.

## Workers and automation

- Daily chores (feed/water check, egg collection, bedding, health watch) appear as work orders that can be assigned to crew or queued in the plan queue.
- The crew panel shows who is assigned, hours, and what is skipped when nobody is free.
- The egg collector automation, when owned, is listed on the flock screen as a machine with condition, power and last run; it never hides the manual collect action.
- AI mode: the cockpit shows which chores the model chose, which it skipped and why.

## Accessibility and comfort

- Full keyboard path from farmstead map -> Poultry card -> flock tabs -> action dialog -> confirm; visible focus ring and focus trap in dialogs.
- No color-only status: premium, withdrawal and stale bedding each carry an icon and text label.
- Numbers with units and tabular figures ("51 eggs / 4.25 dozen / 320¢ per dozen").
- Charts have a text summary and a data table alternative.
- Reduced-motion setting disables the egg-count animation; the day advance never plays a long animation.
- Dialog copy is plain language, 8th-grade reading level; domain jargon is explained in a tooltip.

## Acceptance criteria

- [ ] A student can buy, house, feed, collect and sell eggs without reading JSON or a tool name.
- [ ] Buying hens, selling eggs/hens and any treatment show a preview and a confirmation.
- [ ] Every result appears in the journal/inbox and can be inspected from the flock screen.
- [ ] The range egg premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] A treatment withdrawal visibly blocks the Sell button and states the days remaining.
- [ ] Heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows the current stage, next stage and days remaining.
- [ ] Spent-hen cull recommendations state age/condition/health reasons and a quote.
- [ ] The manure the flock produces is visible in holdings and can be applied or sold.
- [ ] A failed purchase or sale leaves the farm unchanged and explains the next valid action.

## Core dependencies (out of scope)

- Exact lay, mortality and molt curves, heat-stress coefficients and egg-premium math are engine calibration; the UI only needs stable numbers to display.
- Natural HPAI draw and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with indemnity and a blocked-sale state.
- Market prices for eggs and spent hens and the grading rules at each outlet are catalog/engine truth; the UI renders the settled values.
- Predation modelling and pasture/paddock state come from the environmental systems; the UI shows risk and outcome.
