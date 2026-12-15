# Milk-component and SCC farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/71-milk-component-scc-farmer.md`. Focus: the Guided Farm experience of milk quality - components, somatic-cell count and the cold chain.

## Player fantasy

You are the reason the milk cheque is good. You know which cow is fresh, which is drying off, what the fat and protein are doing, when the tank is warm, and whether a load will be accepted or dumped. The fantasy is a clean tank, a low SCC and a processor who takes every litre - quality as a craft you can read.

## Goals

- **See the tank at a glance**: lactation stage, components, SCC, tank temperature, cooler state, withdrawals and the next action.
- **Run lactation well**: daily milk, milking frequency, the 305-day curve, dry-off timing and economics, and the milking-parlor or robotic-milker prerequisite.
- **Understand components**: fat and protein, the Class III bases, premiums and penalties, and grade thresholds that become lot value and cash.
- **Hold SCC inside the premium gate**: schedule and run an SCC diagnostic, consume the result, treat mastitis, and know the discount, premium and rejection thresholds.
- **Protect the cold chain**: cool the tank, service the cooler, watch per-tick warming, dump shares and notices, and recover before a Night emergency.
- **Sell honestly**: collect milk in kg, mint a raw lot, and sell only when withdrawal, SCC and temperature gates all pass - with the same thresholds at every outlet.
- **Compare strategies**: premium, high-SCC, warm-tank, withdrawn and missed-milking farms by dumped units, realized price, inventory, cash and NAV.

## Where it appears

- **Guided Farm:** the Dairy desk with a tank strip; the Lactation card; the Components card; the SCC card; the Cold-chain card; the milk sale ticket; the season summary.
- **Manual:** livestock, herd-health, animal-care and dairy tool groups - brief here: `manage_dairy`, `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`, `manage_livestock action=collect product=milk unit=kg`, `sell_product product=milk`.
- **AI cockpit:** dairy calls, tank deltas, SCC results and rejected-sale codes - brief here.

## Core loop

1. **Notice** the tank strip: litres in the tank, temperature, SCC band, components, any withdrawal.
2. **Choose**: cool, service the cooler, run an SCC check, treat, dry off, collect, sell.
3. **Confirm** after a preview of litres, grade, price per unit, discounts, and whether the load will be accepted.
4. **See** the result: the tank settles, the ticket posts, a journal line explains any discount.
5. **Plan** the milking and the next sale, watching the tank warm if the cooler is down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read dairy status | Dairy desk | Herd | Lactation, components, SCC, tank temp, cooler |
| Cool the tank | Cold-chain card | Herd | Lowers tank temperature this tick |
| Service the cooler | Cold-chain card | Herd | Repairs the cooler for a fee |
| Run SCC check | SCC card | Herd, skill | Records a result and may change herd SCC |
| Treat mastitis | Health board | Herd | Posts cost and a withdrawal |
| Dry off | Lactation card | Herd | Ends lactation; shows the economics |
| Collect milk | Tank strip | Herd, kg | Mints a raw milk lot |
| Sell milk | Sale ticket | Lot, outlet | Prices by components and SCC after gates |
| Set the collect amount | Tank strip > Collect | Herd, kg | A bounded whole-kg field (1 to the milking yield, default the yield) with the unit "kg" and the tank space left shown beside it |
| Pick the sale lot | Sale ticket > Lot | Lot, outlet | A lot picker listing each minted lot with litres, grade and age; the outlet list shows the same gates and price basis on each |

## Screens and panels

- **Tank strip:** litres, temperature with a safe band, SCC badge, fat and protein, days to dry-off, withdrawal chip, and a cooler state icon.
- **Lactation card:** days in milk, the curve position, milking frequency, dry-off suggestion with the money it saves or costs.
- **Components card:** fat and protein with their bases and the resulting premium or penalty, and the grade threshold line.
- **SCC card:** the last result with date and skill, a history sparkline, the threshold bands, and the next diagnostic due.
- **Cold-chain card:** temperature over the last ticks, the dump share if it stays warm, and two paid actions with their cost.
- **Sale ticket:** litres, grade, base price, component adjustment, SCC adjustment, temperature check, fees and net - each line marked estimate or settled.
- **Empty state:** "No milk in the tank. Milk your herd during the milking window to fill it."

## Feedback and consequences

- **Before commitment:** litres, expected grade, price per unit with each adjustment itemized, the SCC and temperature gates, and whether the load would be rejected - all estimates labelled.
- **After commitment:** the settled ticket, the cash line, and a journal entry naming any discount and its cause.
- **Warnings:** tank above the safe temperature, SCC approaching the discount band, withdrawal active, cooler failed, dry-off due.
- **Never hide:** a component penalty, an SCC discount, a dumped share, or the reason a load is refused. If the engine cannot expose the true tank temperature at sale (MC-01), the ticket must say "temperature gate checked at tank maximum" rather than imply a live reading.
- **In-dialog receipt:** a sale settles on a ticket that stays in the dialog - seal, litres, grade, each adjustment, fees, net and the cash line, with the discount cause written out - until the player dismisses it.
- **Deal before commitment:** the review repeats litres, grade, per-unit price, every adjustment, gate status and net on one screen, each line marked estimate or settled, and Back keeps the lot and outlet.

## Progression and unlocks

- **New player:** one dairy herd, the tank strip, and a first collect-and-sell.
- **Mid game:** SCC diagnostics, mastitis treatment and dry-off after the first full lactation.
- **Later:** premium chasing, cold-chain repair decisions, and component-based contracts.

## Failure and recovery

- "The tank is above 7 C. If it stays warm, 30% of the load will be dumped." -> service the cooler or sell now; the card shows the dump share.
- "This load is refused: SCC over the rejection limit." -> treat, re-test, and the ticket shows the threshold.
- "Withdrawal active until day 214." -> the chip links to the health board.
- "The cooler needs a service you cannot afford." -> the card offers emergency cooling at a lower cost with a smaller effect.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Milking is a work order for a milker; the skill of the worker reaches the realized price, and the ticket shows a skill line rather than hiding it.
- Automatic dry-off for cows past the curve is shown as an engine action with a "why" note, and the manual dry-off stays available.
- The cooler and milking robot, when owned, appear as machines with condition and last run.

## Accessibility and comfort

- Keyboard: tank strip -> cards -> dialog -> confirm, focus trapped and restored.
- No colour-only status: SCC band, temperature and withdrawal each carry an icon and a word.
- Units: kg, L, C, %, days, cents - tabular figures.
- The temperature chart has a text summary and a table toggle.
- Reduced motion removes gauge animation; sound is opt-in.
- 8th-grade copy; SCC, components, dry-off and Class III pricing explained on first use.
- At 360 px the tank strip and sale ticket stack in one column with no horizontal overflow, and the collect field and ticket rows keep 44 px targets.
- Axe reports no serious or critical violations with the sale ticket open; every ticket line's accessible name includes whether it is an estimate or settled.

## Player mental model and learnability

- **Prerequisites:** milk comes from lactating cows, quality affects price, and a warm tank spoils milk.
- **Likely misconception:** "More litres always means more money." Components, SCC and temperature set the price per litre. The sale ticket must lead with net and show each adjustment, and the first discounted load must be explained on the ticket, not after.
- **First success:** collecting and selling a load with a clean ticket.
- **Teaching order:** tank and milking, then a sale, then components, then SCC and mastitis, then the cold chain, then dry-off.
- **Safe practice:** practice herd; the tank can be cooled any time; a sale is previewed and can be cancelled before commit.

## Usability risks

- **Litres are read as money** - prevention: the tank strip shows price per unit next to litres; recovery: the ticket itemizes the difference.
- **SCC is read as a health score, not a price gate** - prevention: the SCC badge shows the threshold band and the price effect; recovery: the history sparkline and the diagnostic result.
- **A warm tank is not noticed until the dump** - prevention: temperature and the projected dump share are always on the strip; recovery: service or emergency cool, with the cost shown.
- **Trust risk: the sale gate checks a clamped temperature** - prevention: the ticket labels how temperature was checked; recovery: the cold-chain history shows the real tank temperature.
- **A missing component reads as zero fat** - prevention: a component the engine does not publish shows "not published", never 0%; recovery: the components card lists which bases are available.
- **Sell is disabled with no visible reason** - prevention: the sell button names the failing gate (withdrawal, SCC or temperature) on its face; recovery: the gate chip links to the health board or the cold-chain card.

## Emotional experience and pacing

- **Before:** the calm of a good milking routine.
- **During:** attention at the tank and the SCC card, a sharp decision when the cooler fails.
- **After:** satisfaction at a premium ticket; annoyance at a discount that the ticket explains.
- **Peak and ending:** the first premium load is the peak; the season summary of price per litre is the ending. Remove the feeling of being cheated: every discount has a named cause and a next step.

## Juice and feedback moments

- **Milk collected** (level 2): litres fill the tank gauge and settle on the collected amount; reduced motion: final gauge; sound: a soft milk pour, opt-in.
- **Premium ticket** (level 3): the net counts up line by line and settles; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Cooler alarm** (level 2): a calm amber card with the dump share and the two actions; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should SCC be shown as one herd number or per-cow, at each detail level?
- Is the dry-off decision best taught by economics or by a welfare note?
- How much of the component pricing should the student see before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tank strip always shows temperature, SCC band and withdrawal state before a sale.
- [ ] The sale ticket itemizes component and SCC adjustments and marks each as estimate or settled.
- [ ] A warm tank shows the projected dump share and the cost of cooling or servicing before the player decides.
- [ ] Withdrawal, SCC and temperature gates block the sale identically at every outlet, and the refusal names the release.
- [ ] Worker skill affecting price is shown as a line on the ticket.
- [ ] Dry-off shows its economics before it is confirmed.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the tank strip or sale ticket; the lot is chosen from a labelled picker.
- [ ] Collect kg is bounded, unit-labelled and defaulted, with the tank space remaining shown beside it.
- [ ] Every ticket line is marked estimate or settled, and an unpublished component reads "not published", never 0.
- [ ] A disabled sale names its failing gate on its face, and the review shows the whole deal before commitment.
- [ ] At 360 px the ticket has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the tank strip.

## Core dependencies (out of scope)

- Lactation curves, component derivation, SCC pricing factors, tank warming and dump shares, milk settlement and grade thresholds are engine-owned; the UI displays their results.
- The sale path passing a clamped tank temperature so the temperature block is unreachable (MC-01) is an engine issue; until it is fixed the ticket must state how temperature was checked rather than claim a live gate.
