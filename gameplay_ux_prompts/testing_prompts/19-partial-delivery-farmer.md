# Partial-delivery farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/19-partial-delivery-farmer.md`. Focus: the Guided Farm experience of trying to deliver half an animal or sell to a buyer who should be off-limits - and being stopped before a price exists, with the herd and the ledger untouched.

## Player fantasy

You are the farmer who tries to split a cow. You drag the delivery stepper to two and a half head, or you pick the buyer with the black mark on their card, and the gate answers with a typed refusal before any quote appears. The fantasy is *conservation you can see*: every animal is whole, every dollar removed from the herd is accounted for, and a bad buyer never gets a price.

## Goals

- **No half animals**: a fractional head count is rejected or safely rounded - never invented, never destroyed.
- **Value is conserved**: for every accepted delivery, value removed plus value remaining equals the starting value exactly.
- **Standing before price**: a blacklisted buyer is refused before any reputation multiplier or quote is computed.
- **One source of truth**: the buyer's standing comes from the single standing accessor with a neutral compliance weight, not from a caller field.
- **Session survives**: after a rejection the herd, the ledger and the dialog are exactly as they were.
- **The code is readable**: the refusal carries a specific code in plain language and the next valid action.

## Where it appears

- **Guided Farm:** Animals desk (herd card), Delivery dialog (head stepper and value preview), Buyer card (standing and blacklist banner), Sale wizard, Ledger receipt and the Journal.
- **Manual:** the livestock delivery tool group with a herd picker, an integer head field and a buyer picker - no free-text ids.
- **AI cockpit:** the job view shows the delivery call, the rejection code, and the herd and ledger values before and after.

## Core loop

1. **Notice** the herd card's head count and total value, and the buyer card's standing badge.
2. **Choose** how many head to deliver and to whom, with the dialog showing the conservation math live.
3. **Confirm** after a preview of head removed, value removed, value remaining and buyer eligibility.
4. **See** either a typed rejection with zero state change, or the settled ticket and the balanced ledger posting.
5. **Recover**: the form keeps its values, the refusal names the fix, and the retry starts from the same numbers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Deliver head | Animals desk | Herd, whole head count, buyer | Rejected if fractional or above the herd |
| Preview conservation | Delivery dialog | Head count | Removed plus remaining equals starting value |
| Choose a buyer | Buyer card | Buyer | Standing and blacklist shown before any quote |
| Attempt a blacklisted sale | Sale wizard | Herd, buyer | Refused before the multiplier is applied |
| Inspect the posting | Ledger receipt | Sale id | Debit and credit lines for the delivery |
| Inspect herd state | Animals desk | Herd | Head count and value after the attempt |
| Retry after refusal | Refusal card | - | Form preserved; next valid action offered |
| Set the head count | Delivery dialog | Integer stepper bounded to 1..herd head, unit "head" | Defaults to 1; above the herd is blocked with the maximum shown |
| Pick a buyer | Buyer card | Buyer list grouped by standing, blacklist reasons written out | A barred buyer stays listed and disabled with the reason |

## Screens and panels

- **Herd card:** head count, average value per head and total value, with a pen-capacity note when the herd is split across pens.
- **Delivery dialog:** an integer stepper, a "value removed / value remaining / starting value" line, and a warning when the count exceeds the herd.
- **Buyer card:** standing level, a blacklist banner when barred, and the last few purchases with their prices.
- **Refusal card:** the code, the rule in one sentence, the herd and buyer involved, and the enabling action.
- **Ledger receipt:** balanced debit and credit lines with the delivery id, each with an account name in farm language.
- **Session integrity chip:** "Herd and ledger unchanged" shown after any rejection.
- **Empty state:** "No deliveries today. Pick a herd and a buyer to see a preview."

## Feedback and consequences

- **Before commitment:** the conservation line and the buyer's eligibility are visible; the price is labelled an estimate until the buyer passes standing.
- **After commitment:** either a zero delta with the refusal, or the ticket with the posting and the new herd value.
- **Warnings:** head count above the herd, a partial pen that would leave a remainder, a buyer with falling standing, a blacklist one step away.
- **Never hide:** a rounding decision, a refused multiplier, a blacklist, or a ledger line that did not post.
- **Deal before commitment:** the preview shows head removed, value removed, value remaining and buyer eligibility in one block, and the price stays labelled an estimate until standing passes.
- **In-dialog receipt:** a delivery or refusal ends in a receipt in the dialog - the code in words, the conservation line, the ledger posting or "unchanged" - with Retry, kept until dismissed.

## Progression and unlocks

- **New player:** one herd and one buyer; the first lesson is that head counts are whole numbers and value is conserved.
- **Mid game:** multiple pens, partial deliveries that leave a remainder, and buyers whose standing changes with each sale.
- **Later:** blacklisted buyers, reputation multipliers on eligible buyers, and a ledger reconciliation view.
- **Mastery:** choosing the delivery size and buyer that conserve value and keep standing healthy.

## Failure and recovery

- "You cannot deliver half an animal. Choose a whole number of head." -> the stepper snaps to integers.
- "This delivery would remove more value than the herd holds. The maximum is N head." -> the max is filled in.
- "This buyer is blacklisted, so no quote was given. Choose another buyer or improve standing first." -> the buyer list marks who is eligible.
- "The delivery was rejected with code ... The herd and the ledger are unchanged." -> retry with the same form.
- "The ledger posting would not balance, so the sale was stopped." -> the receipt shows the two sides.
- After every refusal the session continues with no half-applied change.

## Workers and automation

- Hauling is a crew work order: the ticket shows the truck, the driver and the head loaded.
- If no crew is free, the delivery waits on the queue with the reason, and the dialog says the sale is scheduled rather than settled.
- Automation never chooses a buyer; the buyer card always reflects the human choice.

## Accessibility and comfort

- Keyboard path through the herd picker, the integer stepper and the buyer list; the refusal card returns focus to the stepper.
- Blacklist and standing are icon plus text plus color, never a red row alone.
- Head counts are whole numbers with the unit "head"; money carries a currency label; the conservation line aligns its three values.
- Reduced motion: no shake on refusal; the integrity chip simply appears.
- Plain language: "standing" and "multiplier" are explained as "how much a buyer trusts you" and "the price adjustment that follows".
- At 360 px the conservation line stays in one readable column with aligned numbers, and the stepper's plus/minus and the confirm control are at least 44 px.
- Axe reports no serious or critical violations with the delivery dialog and refusal card open; the blacklist badge's accessible name includes the standing reason.

## Player mental model and learnability

- **Prerequisites:** a herd has a head count and a total value, and a buyer can refuse to trade.
- **Likely misconception:** that a fraction of an animal can be delivered for a fraction of the value, or that switching buyer resets a check. The integer stepper and the buyer card correct both.
- **First success:** a fractional attempt refused, then a whole-head delivery that settles with the conservation line balancing.
- **Teaching order:** whole head -> conservation preview -> buyer standing -> blacklist -> retry without losing the form.
- **Safe practice:** practice mode with one herd; a refused delivery costs nothing and the form is kept.

## Usability risks

- **A fractional value slips through the stepper** - prevention: integer input with a visible whole-head unit; recovery: the refusal returns the count to the nearest valid number.
- **A blacklist refusal reads as a bug** - prevention: the banner states the standing reason and the alternative buyers; recovery: the buyer list shows who is eligible.
- **A half-applied change survives an error** - prevention: the session integrity chip and a before/after snapshot; recovery: reopen the receipt from the journal.
- **Trust risk: value is minted when a delivery is split** - prevention: the conservation line is always shown for accepted deliveries; recovery: the ledger receipt reconciles the two sides.
- **A fraction reaches the stepper through paste** - prevention: the field rejects non-integers on blur with the whole-head rule; recovery: the value snaps to the nearest valid count and says so.
- **A disabled Confirm hides the failing check** - prevention: the button names the first failing rule (head above herd, buyer blacklisted, posting unbalanced); recovery: the fix link sits beside it.

## Emotional experience and pacing

- **Before:** optimism - this delivery looks easy.
- **During:** friction as the stepper refuses and the buyer card says no.
- **After:** fairness - the herd is intact and the reason is clear.
- **Peak and ending:** the peak is the conservation line balancing on a first honest delivery; the ending is a clean ledger. Remove the suspicion that the game quietly took an animal.

## Juice and feedback moments

- **Conservation line balances** (level 2): removed plus remaining locks to the starting value with the equals sign settling last; reduced motion: final numbers; sound: none.
- **Delivery settles** (level 2): the herd head count steps down and the ledger rows post in order; reduced motion: final rows; sound: a soft truck tick, opt-in.
- **Held exploit: a fractional delivery mints value** (level 3): a static "Finding: value was not conserved" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should buyers be named individuals or an aggregate market with a standing score?
- Should a blacklist be permanent or recoverable through later good sales?
- Is the conservation math always visible, or revealed on demand for advanced players?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fractional head count is rejected or rounded safely - no animal invented or destroyed.
- [ ] Removed value plus remaining value equals the starting value for every accepted delivery.
- [ ] A blacklisted buyer is refused before any multiplier or quote.
- [ ] All standing reads use the single accessor with neutral compliance weight.
- [ ] A rejection leaves the session usable with no half-applied mutation.
- [ ] The refusal carries a specific, non-destructive code.
- [ ] The delivery dialog and refusal card show no raw tool name, JSON or herd id; the herd and buyer are named.
- [ ] The head count is an integer field with the unit "head", bounded to the herd, and every money value has a currency label.
- [ ] The conservation line (removed + remaining = starting) is visible before confirm and after settlement.
- [ ] A refusal ends in an in-dialog receipt that keeps the form values and offers the next valid action.
- [ ] At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the refusal open.

## Core dependencies (out of scope)

- Head and value removal, including the conservation rule, is engine behavior at the handler boundary.
- Buyer standing and the reputation price multiplier are engine authority; the UI reads them.
- Ledger balance and state invariants are engine checks; the UI can only show their verdict.
- The tool-code taxonomy for rejections is engine-owned.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
