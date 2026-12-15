# Processor counterparty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-20-processor.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You send your animals and your milk to the processor, and you want to be their favourite supplier: clean welfare, consistent quality, no surprises. Your standing there is worth money, and the finished goods that come back are worth even more if you sell them before they spoil.

## Goals

- Make processor standing visible and earnable through welfare and quality.
- Make a processing shipment a clear contract: intake, pickup day, receivable and finished goods.
- Teach spoilage: finished goods have a clock, and holding them too long blocks the sale.
- Make the welfare-to-price link explicit.
- Keep the processor a counterparty with no invented person or home life.

## Where it appears

- **Guided Farm:** the Processor card in Neighbours or the Market screen, the Send to processing flow, the Finished goods shelf and spoilage alerts.
- **Manual:** processor marketing and value-added tools in the tool browser.
- **AI cockpit:** a processing job view with standing, shipment, pickup, receivable, finished goods and spoil risk.

## Core loop

1. **Notice.** An animal or milk lot says "Ready for processing", or the shelf says "Finished goods expire in 3 days".
2. **Choose.** Open Send to processing and pick the lot and the processor.
3. **Check.** The preview shows welfare/quality standing, expected payout, pickup day and finished goods.
4. **Confirm.** The shipment is booked and the receivable is dated.
5. **Sell.** When finished goods arrive, sell them before they spoil; the shelf warns as the clock runs down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Send to processing | Lot or animal card → Process | lot, processor | Shipment booked with a dated receivable |
| Check standing | Processor card | none | Welfare/quality standing band and history |
| View finished goods | Finished goods shelf | none | Items with quantity, value and expiry |
| Sell finished goods | Shelf → Sell | item, buyer | Settlement posted |
| Dispose of spoiled goods | Shelf → Dispose | item | Write-off and disposal charge |
| Negotiate | Processor card → Negotiate | counter | Rounds consumed and terms respond |
| Pick a processor | Send to processing → Processor | processor from the named list with standing and intake window | Payout estimate and pickup date update |

## Screens and panels

- **Processor card:** name, kind badge, standing band, welfare grade, next intake window.
- **Send to processing dialog:** lot details, standing effect, expected payout, pickup date and the finished goods you will receive.
- **Finished goods shelf:** cards with product, quantity, value, expiry countdown and a status (good, expiring, blocked).
- **Receivable tracker:** dated payments with collected and pending states.
- **Standing history:** a timeline with welfare events, deliveries and clawbacks.
- **Empty state:** "Nothing ready for processing."

## Feedback and consequences

- **Before commitment:** the payout, the pickup date, the finished goods and their expected shelf life.
- **Warnings:** "Welfare standing is strained; this payout will be lower." "Finished goods expire in 3 days; sale will be blocked after that."
- **After commitment:** a journal line, a receivable dated on pickup day, and shelf items when they arrive.
- A blocked sale names the spoilage state and offers dispose.
- **The deal, visible before commitment:** the send preview restates lot, processor, welfare standing, expected payout, pickup date and finished goods with their shelf life.
- **In-dialog receipt:** the booked shipment ends in the dialog with the dated receivable and "Send another", and the finished-goods arrival gets its own shelf notice.

## Progression and unlocks

- **First animal product:** basic processing.
- **After the first finished good:** the shelf and spoilage clock.
- **After the first welfare event:** the standing panel.
- **Later:** negotiation, higher-value products and multiple processors.

## Failure and recovery

- **Spoiled goods:** "These finished goods expired and can't be sold. Dispose of them to clear the shelf." Button: Dispose.
- **Low standing:** "The processor is offering a lower price at this standing." Button: Improve welfare.
- **Missed pickup:** the receivable date moves and the reason is shown.
- **Clawback:** a line appears with the cause and the amount.
- **Rejected lot:** the reason is specific and the lot stays in inventory.

## Workers and automation

- Processing shipments can use logistics capacity, but the processor relationship is separate from the driver.
- No automation sends animals or milk without confirmation.
- AI mode shows the shipment decision, standing effect and finished-goods outcome.

## Accessibility and comfort

- Expiry is shown as a date, a countdown and a status word.
- Standing is number plus band.
- Shelf cards reflow to a list on narrow screens.
- Money and quantity formatting is consistent.
- Reduced motion removes shelf animation.
- Confirmation dialogs separate sell from dispose.
- The send dialog and shelf are keyboard-complete, the shelf cards and receivable tracker stack at 360 px with no horizontal overflow, and Send, Sell and Dispose keep 44 px targets.
- Axe reports no serious or critical violations on the shelf with the send dialog open, and each shelf item's accessible name includes its status word ("expiring", "blocked"), not only its amber colour.

## Player mental model and learnability

- **Prerequisites:** the student has an animal or milk lot ready and knows a sale can settle after delivery, not at pickup.
- **Likely misconception:** the shipment pays when it leaves the farm. The preview must show the pickup day and the dated receivable, and the shelf must show the finished-goods expiry.
- **First success:** send one lot to processing, read the payout and pickup date, then sell the finished goods before the expiry countdown blocks them.
- **Teaching order:** send a lot, read the receivable, sell finished goods in time, read standing, then negotiate terms.
- **Safe practice:** the send dialog previews welfare standing, payout and shelf life before commitment, and a blocked shelf item can still be disposed of cleanly.

## Usability risks

- **Ignoring the finished-goods expiry** - prevention: the shelf card shows a date, a countdown and a status word; recovery: sell at the buyer or dispose, with the write-off named.
- **Expecting cash on the shipment day** - prevention: the receivable tracker marks pending versus collected with dates; recovery: the journal explains a pickup delay and the moved date.
- **Reading a low welfare payout as a bug** - prevention: the standing band and welfare grade sit beside the payout on the preview; recovery: Improve welfare lists the levers and the expected standing effect.
- **A pending receivable read as paid** - prevention: the tracker uses the words "pending" and "collected" with dates, never a colour alone; recovery: the journal explains a pickup delay and the moved date.
- **Dispose mistaken for Sell on the shelf** - prevention: the two actions are separated with distinct labels and the write-off cost shown on Dispose; recovery: a disposed item cannot be sold afterwards and says so.

## Emotional experience and pacing

- **Before:** pride - the animals are ready and the processor knows this farm.
- **During:** planning the shipment and watching the shelf clock.
- **After:** satisfaction when finished goods sell in time; a clean, non-punitive loss when they spoil.
- **Peak and ending:** finished goods arriving on the shelf is the peak; the receivable clearing is the ending. Remove dread from the spoilage clock - it should be a deadline, not a threat.

## Juice and feedback moments

- **Shipment booked** (level 2): the truck leaves with the pickup date stamped on the receivable; reduced motion: date appears instantly; sound: none.
- **Finished goods arrive** (level 2): shelf cards fill with product, quantity and expiry; reduced motion: final cards; sound: soft clink, opt-in.
- **Spoilage warning** (level 1): the expiry chip turns amber with "expiring" and the days left; reduced motion: same; sound: none.

## Open questions

- Is the shelf's expiry clock fair for a student who has never handled perishable finished goods, or should the first shipment be non-perishable?
- Does welfare standing change behaviour, or is it only noticed when the payout is lower?
- Should a spoiled item be disposed automatically at a cost, or always wait for the player?

## Acceptance criteria

- [ ] A student can send a lot to processing and understand the payout and pickup date without reading JSON.
- [ ] Finished goods show an expiry countdown and are blocked from sale when spoiled.
- [ ] Processor standing changes with welfare and quality events and affects terms.
- [ ] A receivable is dated and collected once.
- [ ] A spoiled or rejected lot never becomes cash.
- [ ] The processor is shown as a counterparty, not a persona.
- [ ] No raw tool name, JSON or lot id appears on the send dialog or shelf; each shelf item names its product and status in words.
- [ ] Expiry is a date, a countdown and a status word, and the payout is labelled an estimate until the receivable posts.
- [ ] The send preview restates standing, payout, pickup date and shelf life, and the booked shipment ends in an in-dialog receipt with "Send another".
- [ ] A pending receivable is never shown as collected, and a disposed item can no longer be sold.
- [ ] At 360 px the shelf and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the spoilage block.

## Core dependencies (out of scope)

- Payout pricing, welfare standing effects, spoilage timers, pickup scheduling and clawbacks are engine rules. The UX presents them.
- The processor is a reputation key; a named staff identity would require catalog work.
- No home life is simulated for the processor.
