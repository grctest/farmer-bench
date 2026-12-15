# Body-condition and reserve farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`. Focus: the Guided Farm experience of a condition watcher who keeps a herd alive through freezes and shortages.

## Player fantasy

You are the herd's early-warning system. You read a cow's condition as a story about last month's feed and next month's survival, you watch the trend rather than the score, and you keep feed and water reserves above the line where animals start to die. The satisfaction is quiet: topping up before the freeze and walking out to a herd that came through.

## Goals

- **Read condition honestly**: body-condition score per species and detail level, bounded history, and a trend that starts from real scores and updates each Night.
- **Keep reserves ahead of need**: feed and water cover in days, reserve quality, frozen-water share, and a top-up that lands before the hunger and thirst tiers bite.
- **See a shortfall fairly**: which heads are short, which tier they are in, and what production is being lost - or an honest statement that the engine does not publish it.
- **Avert mortality**: a timely top-up must change survival and production on the next Night, and the player must see that it did.
- **Recover**: rebuild reserves, set a forage budget, read forage cover-day alerts, and watch condition rebound after intervention.
- **Judge the economics**: watched versus neglected versus frozen versus under-fed herds, compared by survival, production, cull/sale condition, inventory, cash and NAV.

## Where it appears

- **Guided Farm:** the herd card with a condition badge and reserve chips; the Condition screen (score, trend sparkline, history table); the Reserves screen (feed days, water days, quality, freeze chip, top-up); the Shortage card; the Forage desk (budget, cover days, alerts); the mortality journal; the season summary.
- **Manual:** the livestock, animal-care, foundation and forage tool groups - brief here: `track_condition mode=start|stop`, `manage_livestock action=reserves|feed`, `manage_water`, `manage_forage action=budget|status` with entity pickers.
- **AI cockpit:** a herd view listing condition-tracking calls, Night reserve deltas, alert state and rejected-call codes - brief here.

## Core loop

1. **Notice** the herd card: condition score and arrow, feed days, water days, frozen share, any shortage tier.
2. **Choose** one honest action: top up feed, top up water, set a forage budget, start or stop condition tracking.
3. **Confirm** after a preview that names kilograms, cash, cover days after the top-up, quality discount and what happens if you wait.
4. **See** the result: a journal line, an inbox entry, settled gauges and a new point on the condition trend.
5. **Plan** the next top-up or the winter reserve target, then watch the next Night pass.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Start condition tracking | Herd > Condition | Herd, start/stop | Enables score and trend history for the herd |
| Top up feed | Herd > Reserves | Feed lot, kg | Debits stored feed, raises feed cover days, posts cash or inventory |
| Top up water | Herd > Reserves | Litres or tank | Raises water cover, reduces freeze impact |
| Set forage budget | Forage desk | Budget | Winter reserve intent reaches cover-day alerts |
| Read forage status | Forage desk | - | Cover days per forage source |
| Inspect a shortfall | Shortage card | Herd | Tier, affected head and production loss, or "not published" |
| Review mortality | Journal | Date range | Head lost, cause, movement record and value removed |
| Compare herds | Season summary | Herds | Survival, production, cash and NAV side by side |
| Review a top-up | Reserves screen > Top up > Review | Feed lot or water tank, kg or litres | Reads back kilograms drawn, cash or inventory cost, cover days gained, the quality discount on the lot, frozen share, and the projected tier if nothing is done (labelled an estimate); kg is a bounded stepper with the lot's available quantity as its max, and the lot is a picker from inventory |

## Screens and panels

- **Herd card:** condition score with a direction arrow, feed and water cover rings in days, frozen-water percentage, shortage tier chip, and a top-up button.
- **Condition screen:** the current score on a species-appropriate scale, a 30-day sparkline, a history table with date, score and source, and a "tracking off" state with a start button.
- **Reserves screen:** feed and water rows with kilograms or litres, days of cover, quality grade, freeze share, and a top-up sheet that shows the reserve after the top-up.
- **Shortage card:** a tier ladder (full, reduced, critical, loss) with the affected heads and any production loss; when the engine does not expose tier detail, the card says "Tier detail unavailable" and links to reserves.
- **Forage desk:** budget input, cover days per source, and alerts when cover drops under the target.
- **Empty state:** "No herd is being tracked. Open a herd and start condition tracking - it costs nothing and gives you a daily score and trend."

## Feedback and consequences

- **Before commitment:** kilograms drawn, cash or inventory cost, cover days gained, the quality discount applied to the lot, frozen share, and the projected tier if nothing is done - every projection labelled as an estimate.
- **After commitment:** a plain journal line ("Topped up 340 kg; feed cover 6 -> 11 days"), an inbox result linked to the herd, and settled reserve gauges.
- **Warnings:** freeze front arriving, water under two days, a tier change, condition falling two scores in a week, forage cover under budget.
- **Never hide:** the reserve quality discount, the frozen share of water, or the fact that a tier or affected-head readout is unavailable. A missing engine number is shown as unavailable with a reason, never filled in by the UI.
- **Receipt in the dialog:** after the top-up, the sheet keeps the receipt - kg or litres drawn, cash or inventory line, cover days before -> after, quality discount, and the tier at the last Night - until dismissed, with "set a forage budget" as the next step; a top-up the Night has not yet run says "takes effect tonight".
- **The deal before the commitment:** cover days after, cost, quality discount and the projected tier if nothing is done sit together above Confirm; the projection is labelled an estimate and the settled values arrive after the Night.

## Progression and unlocks

- **New player:** one herd, the feed and water chips, and condition tracking.
- **Mid game:** shortage tiers, the Forage desk and winter top-ups after the first freeze.
- **Later:** multi-herd comparison and a full-year reserve plan.

## Failure and recovery

- "That feed lot is empty." -> pick another lot; the sheet keeps the quantity you typed.
- "Water is mostly frozen. Usable litres are 120 of 400." -> heat or break ice, or move the herd.
- "Condition is falling even though the herd is eating." -> open condition history and reserves; the herd may be short on water, not feed.
- "This herd is not tracked, so there is no trend." -> start tracking; the button is on the refusal.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Daily feed and water checks appear as assignable work orders; the crew panel shows who is assigned and what is skipped when nobody is free.
- The Night pass runs reserves, condition drift and mortality without the player; the card shows the last Night's result so automation is never invisible.
- Automation never removes the manual top-up action.

## Accessibility and comfort

- Keyboard path: herd card -> tabs (arrow keys) -> top-up sheet -> confirm, with focus trapped and restored.
- No colour-only status: condition direction, freeze and shortage each carry an icon and a word.
- Units everywhere with tabular figures: "kg", "days of cover", "% frozen", condition on its scale.
- The condition sparkline has a text summary and a table toggle.
- Reduced motion removes ring and sparkline animation; the numbers are final.
- 8th-grade copy; condition score, reserve cover and AUM-style jargon explained on first use.
- At 360 px the reserves sheet stacks kg, cover days and cost as full-width rows with no horizontal scroll, and the top-up steppers meet 44 px.
- Axe serious/critical clean on the herd card and the top-up sheet; the reserve ring's accessible name reads "feed cover 6 days, 340 kg", matching the visible ring.

## Player mental model and learnability

- **Prerequisites:** animals need feed and water daily; a short animal loses condition; a score is a snapshot while a trend is a direction.
- **Likely misconception:** "The trough is full, so the herd is safe." Days of cover, quality and frozen water decide safety. The card must lead with cover days, not kilograms, and show the frozen share beside the water level.
- **First success:** topping up before a freeze and seeing the herd survive the Night with no loss.
- **Teaching order:** read the condition score, then the trend, then cover days, then top up, then read a shortage tier, then set a forage budget, then compare herds.
- **Safe practice:** practice herd; top-ups are reversible by the next day's consumption; tracking can be started and stopped freely; nothing irreversible happens without a confirmation.

## Usability risks

- **A full trough is read as a safe reserve** - prevention: cover days sit next to kilograms and the shortage card names the day the reserve runs out; recovery: the top-up sheet shows days gained.
- **The condition score is read as today's feed** - prevention: trend arrow plus a "last changed" date; recovery: the history table with dates and sources.
- **Frozen water looks like an empty tank** - prevention: a freeze chip with usable litres; recovery: heat or break ice, or move the herd.
- **Trust risk: a tier readout is silently missing** - prevention: when the engine does not publish worst tier or affected heads, say "Tier detail unavailable" with the reason and link to reserves; never infer a tier from colour or condition.
- **Cull value implies a condition adjustment it does not have** - prevention: label the cull quote as not condition-adjusted; recovery: link to the quote's line items.
- **A disabled Top up with no visible reason** - prevention: when the lot is empty, cash is short or water is frozen, the reason is written on the button with the usable litres or the shortfall; recovery: the sheet offers another lot, heat water, or a smaller kg.
- **A missing water value read as an empty tank** - prevention: when the engine has not published usable litres, the chip says "usable litres not published" and keeps the last reading with its date; recovery: the next Night's settled gauge.

## Emotional experience and pacing

- **Before:** vigilance - a dry forecast and a herd to keep safe.
- **During:** steady attention, with a real pulse of urgency when the freeze front or a tier change lands.
- **After:** relief when no head is lost; honest gravity, not gamified cheer, when one is.
- **Peak and ending:** surviving the first freeze is the peak; the year-end herd summary is the ending. Remove helplessness: every loss names a cause and what still can be done, and remove grind: never make the player repeat an unchanged chore more than it teaches.

## Juice and feedback moments

- **Reserve ring crosses a tier** (level 2): the ring turns amber and a short label changes once; reduced motion: static ring and label; sound: one low tone, opt-in.
- **Condition trend tick** (level 1): a single dot lands on the sparkline after the Night; reduced motion: the dot appears; sound: none.
- **Freeze front arrives** (level 2): a calm frost vignette on the water chip; reduced motion: static chip with icon and text; sound: soft wind, opt-in.
- **Freeze survived recap** (level 3): a short "no losses" card beside the reserve graph; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Should condition be one 1-5 score, or a species-specific scale with weight shown separately?
- How many days of cover is the right default warning threshold before a student learns to set their own?
- Is a mortality loss better taught by a single named animal or by an aggregate head count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Condition score, trend and bounded history are visible for every tracked herd, with an explicit "not tracked" state.
- [ ] Feed and water cover days are shown with quality and frozen share before a top-up is confirmed.
- [ ] A shortage-tier change names affected heads and production loss, or states that the engine does not publish them.
- [ ] A top-up before a freeze changes the next Night's survival and the journal records it.
- [ ] A forage budget set from the desk reaches the cover-day alert.
- [ ] Condition rebound after intervention is visible in history.
- [ ] Cull value never implies a condition adjustment the engine does not apply.
- [ ] The season summary separates technical support from economic viability.
- [ ] The top-up form uses a feed-lot picker and a kg stepper bounded by the lot's available quantity, with cover days shown beside it.
- [ ] The top-up receipt - kg, cost, cover before -> after - stays in the sheet until dismissed, and the Night's settled result follows it.
- [ ] A missing tier or usable-litres value shows "unavailable", never "full" or zero.
- [ ] At 360 px the reserves sheet has no horizontal overflow, and axe reports no serious or critical violation on the herd card or sheet.

## Core dependencies (out of scope)

- Body-condition derivation per species and detail level, trend history bounds, reserve coverage math, quality discounts, freeze fraction, sequential allocation, hunger and thirst tiers, and mortality tiers are engine-owned; the UI displays their results.
- Whether standard detail publishes worst tier and affected heads (BC-02), and whether body condition reaches cull value (BC-03), are engine gaps. The UI shows an honest unavailable state until they are closed.
