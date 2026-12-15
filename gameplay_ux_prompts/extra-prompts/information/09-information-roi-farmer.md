# Information-ROI farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/09-information-roi-farmer.md`. Focus: the Guided Farm experience of paying for information and being able to see whether it actually changed a decision and the season's outcome, rather than disappearing into a cost line.

## Player fantasy

You are the farmer who keeps every receipt in a tin. A scout visit, a soil probe, a strip trial - each one cost something, and you want to know what it bought. Not a vague feeling of being better informed: a trail from the purchase to the decision to the settled number. If nothing changed, you want the tin to say that too.

## Goals

- **See the menu honestly:** each information purchase shows its price and what kind of decision it can inform.
- **Separate advice from purchase:** a value estimate is clearly descriptive and cannot spend money.
- **Trace the chain:** a purchase leads to a result, the result to a decision, the decision to a settlement.
- **Compare fairly:** the season ledger can be read against a baseline run of the same seed.
- **Learn the economics:** some information is worth it, some is not; the ledger should teach the difference.
- **Stay honest:** if the game cannot compute a return, it shows the receipts and says the return is not computed.

## Where it appears

- **Guided Farm:** the Info shop in More Tools, the purchase receipt in the inbox, the decision trail on the field card and the season ledger in the journal.
- **Manual:** the `get_value_of_information`, `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` forms with entity pickers - brief.
- **AI cockpit:** each purchase call, the information it returned, the decision it touched and the settled delta - brief.

## Core loop

1. **Notice** the Info shop: four purchases with prices and a "what this can inform" line.
2. **Read** the descriptive value estimate and see that it is not a purchase button.
3. **Buy** one item in the action dialog, which previews the cost and the expected output.
4. **Receive** the result in the inbox: a scout note, a trial estimate, a sensor reading.
5. **Use** the result in a real decision - spray, fertilise, plant, sell - and tag it "because of this".
6. **Read** the season ledger: spend, decisions touched, settled delta or an honest "not computed".

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse information | Info shop | - | Cards with price, output and the decisions each can inform |
| Read a value estimate | Info shop | Purchase | Shows a descriptive estimate, clearly not a purchase |
| Buy information | Info shop | Item, cash | Charges the price and queues the output |
| Open the output | Inbox | Receipt | Shows the scout note, trial estimate or reading |
| Tag a decision | Field card | Decision, receipt | Links the decision to the purchase that informed it |
| Open the season ledger | Journal | - | Spend, decisions and settled delta, or "not computed" |

- **Control specificity:** a purchase is a card picker carrying price and output; "Tag a decision" is a field picker plus a recent-decision select (spray, fertilise, plant, sell), not a free-text link; the ledger filters by spend, outcome or "not computed".
- **Bounds, units, defaults:** every price is a display-only currency value, the ledger columns carry a currency unit, and "not computed" is a word; the decision picker defaults to the most recent untagged decision on that field.
- **Picker over id:** receipts and decisions are linked from their cards, so no purchase id or decision id is typed, and a receipt's "used in" line fills from the tagged decision's name.

## Screens and panels

- **Info shop:** purchase cards with a price tag, an output thumbnail and a list of decisions it can inform; a separate "value estimate" strip labelled "advice only - does not buy anything".
- **Purchase receipt:** what was bought, the price, the day, the output summary and a "used in" line that fills as the player tags decisions.
- **Decision trail:** on the field card, a small chain "scout note -> sprayed field 2 -> yield delta" where each link is clickable.
- **Season ledger:** two columns - spend and settled outcome - with a baseline comparison only when a baseline run exists, and a clear "ROI not computed" state otherwise.
- **Empty state:** "No information purchased this season. The shop opens after the first cash day."
- **Unavailable state:** "The game cannot compute a return for this purchase. The receipt and the decision trail are still shown."

## Feedback and consequences

- **Before commitment:** the buy dialog shows the price, the cash after purchase and the output the player will receive.
- **After commitment:** a journal line "Bought a field scout for $60; note arrives today", and the receipt appears in the inbox.
- **After a decision:** the trail adds a link and the ledger counts one decision touched.
- **Warnings:** "This is the same information you already bought this week" and "No decision has used this purchase yet".
- **Never hide:** the price, the output, the fact that an estimate is descriptive, or the absence of a computed return.
- **In-dialog receipt:** the buy dialog keeps a receipt - item, price, cash after, output summary - with an "Open the output" action; tagging a decision returns a receipt line naming the decision and the purchase.
- **The deal is visible before commitment:** the buy preview shows the price, cash after, the expected output (labelled expected) and the decisions it can inform above Review, while the value estimate stays visibly outside that block as advice only.

## Progression and unlocks

- **New player:** one cheap scout purchase with a simple receipt.
- **Early:** the decision trail appears after the first tagged decision.
- **Mid:** sensors and subscriptions join the shop, and the ledger gains a baseline column.
- **Later:** strip trials and a season summary let the player compare purchases by what they changed.

## Failure and recovery

- "Not enough cash for this purchase." -> the shortfall is shown and the card stays open.
- "The scout found nothing actionable." -> the receipt says so and the ledger marks it as no decision.
- "This purchase cannot be linked to a decision." -> the trail offers the nearest matching field action.
- "No baseline run exists for this seed." -> the ledger shows the raw numbers and explains the missing comparison.
- Every failed purchase leaves cash and receipts untouched.

## Workers and automation

- Scouting and trial work may be assigned to a hand; the receipt names the worker and the day.
- An automation may suggest a purchase, but the suggestion card shows the price and stays skippable.
- No automation may buy information or tag a decision without the player's confirmation.

## Accessibility and comfort

- The ledger is a real table with row and column headers, readable by screen readers.
- Spend and outcome use the same currency format; a missing return is the words "not computed", not a dash.
- The decision trail is a list of links, not a drawn diagram only.
- Reduced motion: the trail does not animate; links appear in order.
- The shop and ledger are keyboard navigable, with focus returning to the receipt after a tag.
- "ROI" is explained once as "what you got back for what you spent".
- Keyboard path: Info shop -> purchase card -> Buy -> Review -> receipt -> Tag decision, with focus returning to the receipt after a tag.
- At 360 px the shop cards and ledger stack (the ledger becomes definition rows per purchase) with no horizontal overflow; Buy and Tag are 44 px targets; axe reports no serious or critical violations with the buy dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows information costs money and that a decision can be better or worse informed.
- **Likely misconception:** "Better information always pays for itself." The ledger can show a purchase that changed nothing, and that is a lesson, not a bug.
- **First success:** buying one scout and tagging the decision it informed.
- **Teaching order:** what is for sale -> what it costs -> what it returned -> which decision it touched -> what the season settled.
- **Safe practice:** Practice mode with a fixed budget and a baseline run already loaded for comparison.

## Usability risks

- **A descriptive estimate is mistaken for a purchase or a promise** - prevention: it sits in a separate strip labelled "advice only"; recovery: the buy button is the only spending action.
- **A purchase looks free because the cost is buried** - prevention: the price is on the card and in the dialog; recovery: the ledger itemises every spend.
- **The trail takes credit for unrelated outcomes** - prevention: only player-tagged links count, and the ledger separates touched decisions from settled delta; recovery: a link can be removed.
- **Trust risk: a computed ROI looks more certain than it is** - prevention: the ledger shows the sample and the baseline, or says "not computed"; recovery: the receipt opens the raw numbers.
- **A missing return is read as zero or break-even** - prevention: the ledger prints "not computed" in words, never $0 or a dash; recovery: the receipt opens the raw numbers.
- **Buy is disabled with no reason** - prevention: an unaffordable or duplicate purchase stays visible with the shortfall or "already bought this week"; recovery: the dialog links to the existing receipt.

## Emotional experience and pacing

- **Before:** the gambler's caution of spending on something intangible.
- **During:** the detective work of connecting a note to a decision.
- **After:** satisfaction when the chain closes, and a useful shrug when it does not.
- **Peak and ending:** the peak is a cheap scout that changes a big decision; the ending is a ledger that reads like a season of good and bad bets. Remove the feeling that information spending is a black box.

## Juice and feedback moments

- **Receipt arrives** (level 1): a paper slip lands in the inbox with the price stamp; reduced motion: it appears; sound: none.
- **Decision tagged** (level 2): one link in the trail snaps into place; reduced motion: link appears; sound: a soft click, opt-in.
- **Season ledger closes** (level 3): the final column settles with a quiet stamp; reduced motion: static; sound: a short closing chord, opt-in.

## Open questions

- Should the baseline comparison be a separate run the player starts, or a saved reference?
- Do students tag decisions themselves, or should the game infer the link?
- Is a season-level ROI enough, or do purchases need a per-item verdict?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The value estimate is visibly descriptive and cannot spend money.
- [ ] Every purchase has a receipt with its price and output.
- [ ] At least one purchase can be traced to a decision and a settled outcome.
- [ ] When no return can be computed, the ledger says so instead of inventing one.
- [ ] No purchase id, tool name or raw JSON appears in the shop, receipt or ledger; items read by name and output.
- [ ] The value estimate is visually and semantically separate from the Buy control and cannot spend money.
- [ ] The price is unit-labelled and the deal (price, cash after, expected output) is previewed before commitment; the receipt repeats the settled price.
- [ ] The decision trail shows purchase -> decision -> settled delta, and each link opens its record.
- [ ] At 360 px the shop and ledger have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Prices, purchase tools, scouting output, trial estimates and settlement are engine-owned; the UI displays them and never invents a return.
- Whether a purchase changes a real decision is an engine-path question; the UI can only show the trail the player and the engine actually produced.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
