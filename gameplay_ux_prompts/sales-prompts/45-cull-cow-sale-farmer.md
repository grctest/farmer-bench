# Cull cow sale - gameplay UX prompt

> Adapted from `prompts/sales-prompts/45-cull-cow-sale-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Walk the herd, spot the cow that is no longer paying her way, check that she is fit to move, and send her down the road for a fair price - or keep feeding her and watch the feed bill win.

## Goals

- Make culling a positive management skill, not a punishment: every cow has a reason to stay or go.
- Show the engine price curve - age, weight, condition, grade - as a readable quote with factors.
- Make movement gates real: withdrawal periods, standstills and disease controls block a sale with a reason and a date.
- Let transport welfare affect the outcome: a long haul in heat costs money or is refused.
- Keep the no-counterparty path simple: a direct processor sale that settles cash, with no buyer negotiation.

## Where it appears

- **Guided Farm:** a "Cull candidates" card in the Herd screen; a cull recommendation on an animal; a sale dialog; inbox settlement.
- **Manual:** Livestock > Herd > Cull, and Market > Direct livestock sale.
- **AI cockpit:** a herd view highlighting the model's cull decisions, the quote factors and the settled cash.

## Core loop

1. **Notice** a cull candidate: low production, age, injury, poor condition, or a herd-size target.
2. **Open** the animal and read the cull card: reason, quote, price factors.
3. **Check** gates: standstill, withdrawal, herd restrictions, transport welfare.
4. **Preview** the sale: gross quote, transport cost, net.
5. **Confirm** and see the animal leave the herd.
6. **Receive** cash and read the ticket.
7. **Reflect** - was culling now better than one more lactation?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View cull candidates | Herd screen | Filter (age, production, condition) | Ranked list with a reason and a quote |
| Open cull card | Animal detail | - | Quote breakdown and gate status |
| Check gates | Cull card | - | Standstill / withdrawal / restriction status with dates |
| Plan transport | Cull card | Destination, day, truck | Welfare check and transport cost |
| Sell animal | Cull card or Market | Animal, destination | Posts cash, removes the animal |
| Keep animal | Cull card | - | Dismisses the recommendation for N days with a reason |

- The sale is per animal (or a whole head count bounded by the selected animals, whole-number, default 1) with the unit chip; the animal picker shows tag, age, weight, condition and gate status with a reason under each blocked animal, and the destination is a picker of processors/auction showing grade accepted and distance - never an animal id.
- Transport day is picked from days the destination accepts, and the truck is picked by capacity and condition; the quote factors (base curve, weight, condition, grade) are read-only rows, so the player never types a price.

## Screens and panels

- **Herd list:** animal rows with age, lactation/production, condition score, health and a cull badge when recommended.
- **Cull card:** animal header, the reason ("8 years old, 3 low-production lactations"), quote with factor rows (base curve, weight, condition, grade), gate chips and a net preview.
- **Gate row:** "Movement standstill until day 214 (herd TB test)" or "Milk withdrawal until day 210" - each with a link to the cause.
- **Transport panel:** distance, weather, truck capacity and a welfare badge (good / marginal / poor) with the net effect on the quote or a refusal.
- **Sale confirmation:** animal, quote, transport, net, and "Keep instead" secondary.
- **Settlement ticket:** head count, weight, grade, price, transport, net.
- **Empty state:** "No cull candidates. Your herd is young and productive."

## Feedback and consequences

- **Before commitment:** the full quote breakdown, gate status, transport cost and net; a comparison of "keep" cost per day versus the quote.
- **After commitment:** journal line ("Sold cull cow #412: 1,180 lb, 78¢/lb, transport $85, net $835") and herd updates.
- **Warnings:** "This animal cannot move during the standstill", "Heat advisory: transport will reduce welfare and the quote", "She is still in milk withdrawal".
- **Never hide:** the reason for the recommendation, the transport deduction, or the gate that blocks the sale.
- **In-dialog receipt:** the sale ends on a ticket stage inside the dialog - head count, weight, grade, price per cwt, transport and net - with "Sell another" and "Done"; the ticket reconciles to the quote preview and does not close into a toast.
- **Deal visible before commitment:** the confirmation shows the quote with its factor rows, the gate status, the transport cost, the net, and the keep-cost-per-day beside the quote in one block before Confirm; the quote is labelled with what it scales on, and any estimate is tagged.

## Progression and unlocks

- **New player:** culling is introduced after a cow drops in production, with a guided card and a simple quote.
- **Mid game:** condition, transport welfare and standstill gates; the player can compare culling now versus later.
- **Later:** herd targets, disease-control zones, premium cull buyers and beef-on-dairy calf strategy.
- **AI cockpit:** the herd cull view unlocks after the player uses AI mode.

## Failure and recovery

- "This cow cannot be sold until day 214: movement standstill. Test results arrive day 213." -> "Schedule after standstill".
- "Heat advisory: the processor will not take this load today." -> "Book a cooler day" with the welfare reason.
- "No processor accepts this grade today." -> "Try the auction" or "Keep and recheck".
- "The quote is below daily feed cost; cull anyway?" -> shows both numbers and defaults to neither.
- A blocked sale keeps the animal on the farm and the card explains what changes on what day.

## Workers and automation

- Trucking is a hauling work order; the crew panel shows the driver and hours.
- AI mode: the cockpit shows which animals the model culled, the gate checks it ran and the net it got.

## Accessibility and comfort

- Keyboard path from herd list to cull card to sale dialog.
- Gate states use icon + text and always include the date.
- Weights in lb and kg; prices per cwt and total.
- The welfare badge has a written reason, not just a color.
- Reduced motion removes the truck departure animation.
- Keyboard path: the herd list rows, cull card, gate rows, transport panel and the sale dialog's Confirm and Keep instead are reachable by Tab in order; Escape closes the sale dialog with a discard guard and returns focus to the cull card.
- At 360 px the cull card stacks its quote factor rows above the gate chips and the net preview, the factor table scrolls in its own region, and the sale dialog has no horizontal overflow with a sticky footer.
- Axe reports no serious or critical violations with the sale dialog open; the welfare badge's accessible name carries its written reason and money effect, and gate chips announce the blocking cause and the date it clears.

## Player mental model and learnability

- **Prerequisites:** the student owns a herd, can read an animal card and understands a withdrawal period from treatments.
- **Likely misconception:** culling is a failure. It is a management decision, and keeping a low-producing cow costs feed every day.
- **First success:** open a cull candidate, read the quote factors, check gates, and sell one cow with the settlement ticket matching the quote.
- **Teaching order:** cull candidate and reason, quote factors, gate checks, transport welfare, sale and ticket, keep-versus-sell comparison.
- **Safe practice:** a guided card after a cow drops in production; a blocked sale keeps the animal and explains the next valid day.

## Usability risks

- **Selling during a standstill or withdrawal** - prevention: gate chips show the block with the date it clears; recovery: "Schedule after standstill".
- **Ignoring transport welfare in heat** - prevention: the welfare badge has a written reason before confirming; recovery: "Book a cooler day" or accept the reduced quote knowingly.
- **Choosing cull now without the keep comparison** - prevention: the preview shows keep cost per day beside the quote; recovery: "Keep instead" dismisses the recommendation for N days with a reason.
- **Trusting the quote as a rough guess** - prevention: the quote is shown with its factor rows; recovery: the ticket reconciles to the preview.
- **A blocked animal still looking sellable** - prevention: the gate chip disables the sale and states the cause and clear date on the card; recovery: "Schedule after standstill" re-books the same animal.
- **The transport welfare badge read as decoration** - prevention: it states the money effect or the refusal in words before Confirm; recovery: a cooler day or a knowingly accepted lower quote.
- **Keep cost hidden when the quote is below feed** - prevention: keep cost per day sits beside the quote; recovery: "Keep instead" records the reason and re-raises the recommendation later.
- **An animal removed from the herd before cash posts** - prevention: the removal happens only on settlement; recovery: a failed settlement leaves the animal and says why.

## Emotional experience and pacing

- **Before:** a farmer's matter-of-fact scan of the herd.
- **During:** thoughtful weighing - the reason, the gates, the cost of keeping.
- **After:** a clean sale with no guilt; a blocked sale that is informative, not punitive.
- **Peak and ending:** the sale confirmation is the peak; the settlement ticket is the ending. Remove callousness: every recommendation has a reason.

## Juice and feedback moments

- **Cull recommendation** (level 1): the badge appears on the animal row with the reason; reduced motion: same; sound: none.
- **Gate chip** (level 1): the blocked gate shows icon, text and date; reduced motion: same; sound: none.
- **Sale settlement** (level 3): the quote factors resolve into the net on the ticket; reduced motion: final table; sound: a truck engine fading, opt-in.
- **Transport welfare badge** (level 1): the badge shows good, marginal or poor with its effect on the quote; reduced motion: text only; sound: none.

## Open questions

- Do students check gates before selling, or only after a refusal?
- Does showing the keep-cost comparison change cull timing?
- Is the welfare badge legible as a money effect, or only as a warning?

## Acceptance criteria

- [ ] A student can find a cull candidate, understand why, check gates and sell without JSON.
- [ ] The quote shows its factors and is the price that settles.
- [ ] A standstill or withdrawal blocks the sale with the reason and the date it clears.
- [ ] Transport welfare either changes the quote or refuses the sale, with an explanation.
- [ ] The animal leaves the herd only when cash is posted.
- [ ] A "keep instead" comparison shows the daily cost of keeping the animal.
- [ ] A blocked sale leaves the farm unchanged and offers the next valid action.
- [ ] The settlement ticket reconciles to the quote preview.
- [ ] No raw tool name, JSON or animal id appears on the cull card, gate row or ticket; the animal is named by tag and the destination by name.
- [ ] The head count is whole-numbered and bounded by the selected animals, unit-labelled and defaulted.
- [ ] The quote is shown as read-only factor rows and the player never types a price.
- [ ] The confirmation shows the quote, gates, transport, net and keep cost per day before Confirm.
- [ ] The sale ends on an in-dialog ticket that reconciles to the quote preview.
- [ ] A test names the movement gate: a cull during a standstill or withdrawal is refused and the animal stays in the herd.

## Core dependencies (out of scope)

- The cull price curve, base price and grade factors are engine values; the UI displays them.
- Standstill and withdrawal rules come from the herd-health and compliance systems.
- Transport welfare coefficients and weather effects come from the livestock and weather engines.
- Processor demand by grade depends on the market engine.
