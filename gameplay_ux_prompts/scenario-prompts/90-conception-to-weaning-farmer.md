# Conception-to-weaning farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/90-conception-to-weaning-farmer.md`. Focus: the Guided Farm experience of the whole reproductive chain - conception, gestation, calving, neonatal care and weaned, saleable head.

## Player fantasy

You are raising the next generation. You get the dam in condition, you time the service, you are there at the birth, you put colostrum in the calf in its first hours, and months later you sell a healthy weaned animal. The fantasy is a calf crop that is visibly yours: every live, weaned head has a chain of decisions behind it, and you can follow it.

## Goals

- **See the herd's reproductive state**: species, age, condition, health, feed and water cover, breeding status, gestation day, calving risk and neonatal state.
- **Conceive well**: natural or AI breeding with sire and heat inputs, or a sync protocol that resolves timed AI on its published 7-14 day date at Night rather than the next Night.
- **Carry the pregnancy**: gestation through the Night tick, loss risk, due-date observations and rebreeding state, with one authority deciding the birth day.
- **Calve safely**: dystocia risk for sire and dam, the assist window in the final week, `jack`, `vet` or `section` methods, fees, calf loss, dam health and recovery.
- **Care for the newborn**: colostrum inside two days, minerals, shelter, and the withdrawal that follows a copper mistake, with missed calves accounted for.
- **Wean and sell legally**: growth to a saleable state, then sale and processing outlets that all enforce identical standstill, quarantine, withdrawal, certificate, deadstock, head-count and price gates.
- **Compare honestly**: managed versus neglected reproduction under the same seed, by costs, surviving head, growth, receipts, herd NAV and forced-liquidation value.

## Where it appears

- **Guided Farm:** the Animals desk with a Breeding calendar; the pregnancy timeline; the calving pen; the newborn tray; the weaning and sale ticket; the season summary.
- **Manual:** livestock, husbandry, foundation and advanced-reproduction tool groups - brief here: `manage_livestock action=breed|assist_birth|colostrum|inspect`, `schedule_sync_protocol`, `give_colostrum`, `growth_curve`, `get_herd_status`, `get_observation`.
- **AI cockpit:** breeding, calving and neonatal calls, Night deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the breeding calendar: a dam in condition, a service window, a calf due, a newborn.
2. **Choose**: breed, book a protocol, assist a birth, feed colostrum, wean and sell.
3. **Confirm** after a preview of fee, conception band, assist risk, litres and sale gates.
4. **See** the result: conceived or open, a live calf or loss, a fed or missed calf, a sale ticket.
5. **Plan** the next service or the weaning date.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the herd | Herd card | Herd | Condition, gestation, calving risk, newborn state |
| Breed | Breeding calendar | Herd, method, sire | Posts a fee and a seeded conception |
| Book a protocol | Breeding calendar | Herd, protocol | Timed AI on the published date |
| Assist a birth | Calving pen | Herd, method | Resolves dam and calf outcomes |
| Feed colostrum | Newborn tray | Herd, litres, calves | Marks calves fed and consumes reserve |
| Check growth | Weaning card | Herd | Weight and saleable state |
| Sell or process | Sale ticket | Herd or lot, outlet | Gates, price and cash |

- **Breeding and calving controls:** herd/dam is a picker with condition and days since service; method is a select (natural, AI, sync protocol); sire is a picker where available; protocol is a picker showing its published AI date before booking; litres for colostrum are bounded by the reserve with a default, and calves are a multi-select of the tray with each calf's hours left.
- **Sale controls:** outlet is a picker where every gate (standstill, quarantine, withdrawal, certificate, head count) is listed with pass or fail and the release day for a fail; price is read-only; head and weight are read-only from the lot.

## Screens and panels

- **Breeding calendar:** dams with condition, days since last service, open or bred, and a primary action; a due-date column with a forecast label where the date is a forecast.
- **Pregnancy timeline:** served day, expected calving, the current gestation day, loss-risk band, and a single marker for "birth day source" so the player can see which clock decides.
- **Calving pen:** the dam, dystocia risk with its inputs, the assist window, three methods with fees and outcome bands, and a post-birth card.
- **Newborn tray:** each calf with hours left, colostrum fed, withdrawal chip, and a feed button.
- **Weaning card:** age, weight curve, saleable or not, and the reason if not.
- **Sale ticket:** head, weight, base price, gates, fees, net - each line marked estimate or settled.
- **Empty state:** "No dam is due. Breeding appears here when you own breeding-age livestock."

## Feedback and consequences

- **Before commitment:** service fee, conception band, protocol AI date, assist fee and risk, litres and calves covered, sale net and gates - estimates labelled.
- **After commitment:** conceived or open with the reason, a live calf count or loss, fed and missed counts, a ticket and cash.
- **Warnings:** calving due in the final week, dystocia risk high, newborn window closing, copper withdrawal, sale gate blocked.
- **Never hide:** a loss and its cause, a missed calf, a gate, or a caller input the engine ignored (such as a caller-supplied gestation length that the species authority overrides).

- **In-dialog receipt:** a breeding, assist, colostrum feed or sale ends with a receipt: conceived or open with reason, live calf count or loss, calves fed and missed, or the sale net with each gate; `Do another` stays for the tray and the calendar.
- **Deal before commitment:** the breeding preview holds the condition gate and conception band next to the fee; the calving preview holds dystocia risk, the assist window, each method's fee and outcome band; the sale ticket lists every gate before the net - the receipt repeats those lines with settled values.

## Progression and unlocks

- **New player:** one dam, a natural service, and a due date.
- **Mid game:** AI and protocols, then calving assist, then neonatal care.
- **Later:** weaning economics and a multi-dam calf-crop comparison.

## Failure and recovery

- "This dam is not in condition to breed. She is at score 2." -> feed and wait; the card shows the condition gate.
- "The calf was born but no colostrum was fed in two days." -> the tray records the miss and the survival effect.
- "The AI date was day 128; it is now day 129 with no result." -> the alert explains a delayed Night resolution.
- "The calf is not heavy enough to sell." -> the weaning card shows growth and the target.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Breeding technicians, vets and calving hands are roles; the card shows availability and fees.
- Night handles gestation, births and neonatal mortality; the timeline shows the last Night's change.
- Automation never hides a newborn: the tray lists every calf, including those lost.

## Accessibility and comfort

- Keyboard: calendar -> dam -> action -> confirm; the calving pen traps focus.
- No colour-only status: pregnant, open, due, at-risk and withdrawal each carry an icon and a word.
- Units: days, litres, calves, kg, cents - tabular figures.
- The pregnancy timeline has a text summary.
- Reduced motion removes calf-count animation; sound is opt-in.
- 8th-grade copy; conception, gestation, dystocia, colostrum and weaning explained on first use.
- 360 px: the breeding calendar, calving pen and newborn tray stack to one column with no horizontal overflow; 44 px targets on the assist methods and the feed button; axe has no serious/critical violations on the Animals desk and with the calving pen open; each status chip's accessible name includes its word ("bred", "due in 6 days", "window closing") and not only its icon.

## Player mental model and learnability

- **Prerequisites:** animals mate, carry young, give birth, and nurse; calves grow and can be sold.
- **Likely misconception:** "A bred dam is a weaned calf." Conception, gestation loss, difficult births, colostrum and growth can each break the chain. The timeline must show each link with its risk band, and the first loss must be explained at the link where it happened.
- **First success:** a healthy calf born and fed colostrum in time.
- **Teaching order:** breeding, conception, gestation, calving assist, colostrum, weaning and sale.
- **Safe practice:** practice herd; services are previewed; an assist is confirmed with fees; a sale is previewed.

## Usability risks

- **The player expects AI to resolve the next Night** - prevention: the published AI date is on the calendar; recovery: an alert explains a delayed resolution.
- **A loss is attributed to the wrong stage** - prevention: the timeline marks the stage where a loss occurred with its cause; recovery: the history shows each stage's outcome.
- **Caller inputs are assumed to control gestation** - prevention: the timeline labels the authority that sets the birth day; recovery: the card explains why a caller value was ignored.
- **Trust risk: a sale gate is missed** - prevention: the ticket shows every gate before cash; recovery: the refusal names the release.
- **Trust risk: a mortality stub is mistaken for the real engine** - prevention: the summary cites the live path the game uses; recovery: no UI death is shown without a journal cause.
- **A due window with no date is read as never due** - prevention: the timeline shows the window and the authority that decides the day, and says "date not yet set" rather than blank; recovery: the calving pen opens when the window starts.
- **A newborn with no colostrum reading shows as fed** - prevention: the tray has three states - fed, not fed, not yet measured - with hours left; recovery: the feed action records litres and calves.
- **The assist button is disabled with no visible reason** - prevention: the reason (not in the final week, no vet, no cash for the fee) is written beside the methods; recovery: the line links to the fix.

## Emotional experience and pacing

- **Before:** hopeful planning, a herd to bring around.
- **During:** a long attentive middle, sharp at the birth, tender at the calf.
- **After:** pride at weaning; honest grief at a loss.
- **Peak and ending:** the first weaned saleable calf is the peak; the calf-crop tally is the ending. Remove the feeling of randomness: every outcome shows its cause and the next lever.

## Juice and feedback moments

- **Conception confirmed** (level 2): the dam row flips to bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **Calf born** (level 3): the newborn row appears in the tray and the pen settles; reduced motion: static row; sound: a soft calf call, opt-in.
- **Colostrum fed** (level 2): the calf row turns fed with a short glow; reduced motion: static; sound: none.
- **Weaned sale ticket** (level 3): the net counts to its final value; reduced motion: final ticket; sound: a coin settle, opt-in.

## Open questions

- Should the gestation timeline show the exact birth day or a due window?
- Should a lost calf appear as an individual or as a count at standard detail?
- How much of the breeding method choice (natural, AI, protocol) belongs before the first calving?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Breeding shows the condition gate, fee and conception band before commit.
- [ ] A protocol's AI date is shown exactly and not implied to resolve the next Night.
- [ ] The pregnancy timeline names the single authority that sets the birth day.
- [ ] Dystocia risk is visible with the assist window, method fees and outcome bands before an assist is confirmed.
- [ ] A newborn shows hours left in the colostrum window, and a missed calf is accounted for with its effect.
- [ ] Copper or treatment withdrawal blocks the correct sale outlets with the release day.
- [ ] Every sale outlet enforces the same gates, rejects caller prices, and posts cash once.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON, herd id or lot id appears on the Animals desk; dams read by name and tag, and an id is secondary text only.
- [ ] Method, sire, protocol, outlet and calves are pickers or selects; litres are bounded by reserve and defaulted; head, weight and price are read-only engine values.
- [ ] Each preview shows the current state (condition, gestation day, hours left, cash) beside the choice, and the deal - fee, conception band, assist risk, sale net - before commitment.
- [ ] Every action ends in an in-dialog receipt with `Do another`; a sale refusal names the failing gate and its release day.
- [ ] A calf with no colostrum reading is worded "not yet measured", never shown as fed or as zero hours.
- [ ] The desk and calving pen render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a protocol booking shows its published AI date and does not resolve the next Night, and a sale with an active withdrawal is refused with the release day.

## Core dependencies (out of scope)

- Conception probability, dystocia risk, gestation and birth processing, colostrum window and mortality inputs, growth curves, sale gates and NAV are engine-owned; the UI displays their results.
- The `mortalityCheck` compatibility stub with no live caller (C-01) is an engine issue; the UI relies on the live `dailyMortality`/colostrum path and never presents the stub as the mortality engine.
