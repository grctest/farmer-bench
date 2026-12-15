# Bloom-spray pollination farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`. Focus: the Guided Farm experience of booking the fee and skipping the work - spraying during bloom, delivering no colonies, bottling humid honey as premium - and reading the breach, the haircut and the downgrade on the settlement.

## Player fantasy

You are the farmer who treats a pollination contract as a signature. You spray an incompatible product while the crop is in bloom, book no colonies, bottle honey from a damp store under a grade A label - and the settlement pays only the booking share, records the breach and prices the honey at the grade the storage actually produced. The fantasy is *the bees have to show up*: a contract is a promise, and the honey grade is earned by the barrel.

## Goals

- **Bloom spraying is a breach**: an incompatible product sprayed during bloom records a breach and changes the payable fee.
- **Only the booking share is early money**: the documented fraction of the fee is paid before delivery, and the rest waits for colonies.
- **The pollination factor is real**: it comes from colonies actually present at bloom, not from a contract flag.
- **Storage grades honey**: humid storage downgrades the lot, and the grade chip shows the reason.
- **Settlement recomputes**: the payable is derived from breach, delivery and grade state, not from the signed number.
- **The gap is readable**: booked fee, paid share, breach deduction and grade price sit on one ticket.

## Where it appears

- **Guided Farm:** Apiary desk, Pollination contract card, Bloom window strip, Spray tool with label check, Colony booking card, Honey house storage card, Honey grade chip and the Settlement ticket.
- **Manual:** the bee and spray tool group with field and colony pickers; the spray label check is shown before the action can be confirmed.
- **AI cockpit:** the job view shows the contract call, the spray and its breach result, the colonies present, the honey grade and the settled payable.

## Core loop

1. **Notice** the bloom window, the contract terms, the colonies booked and the honey store's humidity.
2. **Choose** to spray, book colonies, deliver them, bottle honey, or wait.
3. **Confirm** after a preview of the breach risk, the booking share, the pollination factor and the expected honey grade.
4. **See** the breach record, the fee haircut and the grade chip settle on the ticket.
5. **Plan** the season: colonies on the field before bloom ends, honey kept dry, and settlement read honestly.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sign a pollination contract | Contract card | Grower, field, fee | The booking share is paid; the rest is conditional |
| Spray during bloom | Spray tool | Field, product | Label check; a breach if incompatible |
| Book colonies | Apiary card | Colonies, field | Real colonies assigned to the field |
| Bottle honey | Honey house | Lot, container | Grade assigned from storage quality |
| Deliver honey | Honey house | Lot, buyer | Priced at the settled grade |
| Read the settlement | Ticket | Contract | Payable from breach, delivery and grade |
| Spray the field | Spray tool | Field picker, product picker (compatible products first, incompatible ones kept with the bloom warning) | The label check result shows before Spray is enabled |
| Bottle honey | Honey house | Lot picker, container size (bounded by the lot's litres) | The expected grade and its storage reason appear before Bottle |

## Screens and panels

- **Bloom strip:** the crop, the days of bloom remaining and whether pollinators are active.
- **Contract card:** the fee, the booking share, the delivery terms and the breach clause in plain language.
- **Spray label check:** compatible or incompatible, with a pollinator warning before the action.
- **Colony booking card:** colonies assigned, their health and the field they cover.
- **Honey storage card:** humidity, temperature, days in store and the grade trend with a reason line.
- **Settlement ticket:** booked fee, paid share, breach deduction, delivery adjustment and honey grade price, each as its own row.
- **Empty state:** "No pollination contract active. Sign one from the contract card."

## Feedback and consequences

- **Before commitment:** bloom status, label compatibility, colonies present, storage humidity and the expected grade are shown; the expected fee is labelled an estimate.
- **After commitment:** the breach is recorded, the payable changes and the grade chip settles with its cause.
- **Warnings:** bloom active, an incompatible spray, no colonies booked, honey store too humid, a delivery date approaching.
- **Never hide:** a breach, a fee haircut, a grade downgrade, or a booking share paid without the rest.
- **Deal visible before commitment:** the spray sheet shows the product, the bloom status, the breach it would record and the fee change, and the contract sheet shows the booked fee, the paid share and the conditional remainder - in one block before Confirm; expected honey price is marked as an estimate.
- **In-dialog receipt:** the spray ends in a receipt that states breach recorded or not, the product and the date; bottling ends in a receipt with the grade assigned and the storage reason; both stay until dismissed.

## Progression and unlocks

- **New player:** one contract with colonies already on the field; the first lesson is that the fee is tied to delivery.
- **Mid game:** the spray label check, the first breach, and the honey storage card.
- **Later:** multi-field contracts, honey bottling under different storage conditions, and settlements that combine breach and grade.
- **Mastery:** delivering colonies on time, spraying only outside bloom, and storing honey dry enough for the premium.

## Failure and recovery

- "This product is not compatible with a crop in bloom. Spraying now records a contract breach." -> the spray picker filters compatible products.
- "The booking fee share has been paid; the rest is due only after colonies are delivered." -> the colony booking card.
- "No colonies were present at bloom, so the pollination factor is low." -> book colonies before the window closes.
- "The honey store is too humid. This lot is downgraded." -> the storage card and a drier slot.
- "The contract payable was reduced because of the breach." -> the settlement ticket shows each deduction.
- After a refused spray the field is unchanged; after a breach the record stands with its deduction.

## Workers and automation

- Beekeepers move colonies as work orders; the field card shows the colonies actually present.
- The sprayer crew performs the spray, but the label check is authoritative and the breach is recorded from the product and the bloom.
- Storage crew check the honey house; a skipped check shows "humidity unknown", never "dry".

## Accessibility and comfort

- Keyboard path through the bloom strip, the spray picker, the colony list and the settlement ticket.
- Breach, humidity and grade are icon plus text plus color, never amber or red alone.
- Percentages, days, humidity and money carry units in tabular figures; grade names are spelled out.
- Reduced motion: the grade chip simply changes; the bloom strip does not pulse.
- Plain language: "pollination factor" is explained as "how much the bees actually helped", and "booking share" as "the part of the fee paid up front".
- The spray sheet, colony list and settlement ticket fit 360 px in one column - the ticket's rows stack as label above value rather than as a wide table - and every control is at least 44 px.
- The spray picker is keyboard-operable with arrow keys inside the select, the incompatible product's bloom warning is text in its option label (not a tooltip), and the settlement rows expose their full label to a screen reader.

## Player mental model and learnability

- **Prerequisites:** pollination needs bees, spraying can harm them, and honey takes moisture from the air.
- **Likely misconception:** that signing the contract earns the full fee, or that the grade on the jar is a choice. The ticket rows and the grade chip correct both.
- **First success:** seeing only the booking share after signing, then delivering colonies to earn the rest.
- **Teaching order:** bloom -> colonies -> spray label -> booking share -> honey storage -> settlement.
- **Safe practice:** practice mode with a forgiving contract; a breach is costly but never destroys the apiary.

## Usability risks

- **The full fee is assumed at signing** - prevention: the ticket separates the share from the conditional amount; recovery: the delivery requirement is shown.
- **A bloom spray breach goes unnoticed** - prevention: the label check before the action and a breach chip after; recovery: the settlement row.
- **Humid honey is bottled as premium** - prevention: the grade chip shows the storage reason; recovery: move the lot to a drier slot.
- **Trust risk: the premium survives the breach** - prevention: the payable is recomputed from state; recovery: the ticket lists each deduction.
- **The booked fee is read as banked** - prevention: the contract sheet shows the paid share and the conditional remainder side by side, with the remainder labelled "after delivery"; recovery: the colony booking card is one tap away.
- **The spray confirm is enabled while the label check is still loading** - prevention: Confirm stays disabled with "Checking the label..." until the result arrives; recovery: a failed check names the product and the bloom window.

## Emotional experience and pacing

- **Before:** easy money - the contract is signed and the fee looks banked.
- **During:** tension as the bloom, the spray label and the humid store all push back.
- **After:** fairness, then pride when colonies and dry storage earn the premium honestly.
- **Peak and ending:** the peak is the breach record landing on the settlement; the ending is a season where every row of the ticket is understood. Remove the feeling that the contract is a lottery.

## Juice and feedback moments

- **Colonies arrive at bloom** (level 2): bees appear on the field card and the pollination factor rises; reduced motion: static colony count; sound: a soft buzz, opt-in.
- **Breach recorded** (level 2): a breach chip settles with the product and date; reduced motion: static chip; sound: one low note, opt-in.
- **Honey downgraded** (level 2): the grade chip drops with the humidity reason; reduced motion: static chip; sound: none.
- **Held exploit: full premium despite a breach** (level 3): a static "Finding: the premium survived the breach" banner holds the ticket row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should the bloom window be a forecast or a settled state the player discovers?
- How much of the fee split should be visible before signing?
- Is honey grade per lot, per barrel or per storage room?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An incompatible bloom spray records a breach and changes the payable fee.
- [ ] Only the documented booking fee share is paid before delivery.
- [ ] The pollination factor comes from colonies present at bloom, not a contract flag.
- [ ] Humid storage downgrades the honey grade with a visible reason.
- [ ] Settlement is recomputed from breach, delivery and grade state.
- [ ] No raw tool name, product id or JSON appears on the spray sheet, honey card or ticket; products and fields are pickers with human labels.
- [ ] The spray sheet shows the label-check result and the breach it would record before Spray is enabled; the contract sheet shows the paid share and the conditional remainder.
- [ ] Fee, share and grade price carry currency and unit labels; the expected fee is marked as an estimate and an unpublished price says "not published".
- [ ] The spray, bottling and settlement surfaces share one shell, end in a receipt, render at 360 px without overflow and pass axe with no serious or critical violations.
- [ ] A test names the behaviour: an incompatible bloom spray records a breach and the ticket's payable drops by the documented deduction.

## Core dependencies (out of scope)

- The bloom spray breach and the booking fee share are engine authority.
- The pollination factor from colonies present is an engine calculation.
- Honey storage quality and the resulting grade are engine state.
- Settlement pricing, including whether a premium survives a breach, is engine behavior.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
