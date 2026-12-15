# Stale-signal farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/33-stale-signal-farmer.md`. Focus: the Guided Farm experience of treating market advice as an oracle and learning it is an estimate with a floor on its error.

## Player fantasy

You are the farmer with a tip sheet, trying to squeeze certainty out of advice - reusing yesterday's signal, buying every sensor, solving the band across days. The farm should let you try, then show you that advice is a range, not a number: the band never collapses and the sale is capped. The fantasy is *honest information*: you get better decisions, not secret truth.

## Goals

- Bound an advice-led spot sale to the documented cap and show the cap before the sale.
- Reject a stale or forged signal reference with a specific, plain reason.
- Keep the error band irreducible however many sensors are bought, and explain diminishing returns honestly.
- Derive the band from published parameters, never from the hidden draw.
- Never let a sequence of observations recover the concealed value exactly.
- Record each attempt as held or not-held so a leaked value is a visible finding.

## Where it appears

- **Guided Farm:** the Market desk's Advice inbox, the signal card, the sale dialog with the advice cap, the Sensor shop, the band history strip and the journal.
- **Manual:** the market-advice tool group - brief.
- **AI cockpit:** the signal reference used and the rejection code - brief.

## Core loop

1. **Notice** an advice card with crop, direction, value ± band, age in days, and the line "estimate, not a quote".
2. **Choose** to sell on the advice, reuse an old signal, or buy a sensor tier.
3. **Confirm** in a preview that shows the capped price and band for a sale, or the expected noise reduction and the floor for a sensor.
4. **See** the sale settle at or below the cap, a stale reference refused, and the next band no narrower than the floor.
5. **Next** wait for a fresh signal, diversify sources, or sell at market without advice.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sell on advice | Sale dialog | Lot, quantity, signal | Price is bounded by the advice cap |
| Reuse a signal | Advice inbox | Signal reference | Refused if older than the freshness window |
| Buy a sensor tier | Sensor shop | Tier | Noise falls with diminishing returns, never to zero |
| Inspect a signal | Signal card | - | Value, band, age and source |
| Compare with market | Sale dialog | Lot | Advice price and market price side by side |
| Set the sale quantity | Sale dialog | Lot picker, quantity (1 to the lot's units, whole units, default the lot) | The capped price and total update live |
| Pick a signal | Advice inbox | Signal card (crop, direction, age, source) | Stale signals stay listed, disabled, with their age and the freshness window |
| Buy a sensor tier | Sensor shop | Tier (with the marginal noise reduction and the new band shown) | The band after purchase is previewed, never below the floor |

## Screens and panels

- **Signal card:** crop, direction, "value ± band" with units, age ("3 days old"), source, and the one-line "This is an estimate with an error band, not a price".
- **Sale dialog:** the advice price, a cap meter showing how far above the advice value the sale may price, and the market price for comparison.
- **Sensor shop:** tiers with the marginal noise reduction per tier and the note "noise has a floor; more sensors cannot remove it".
- **Stale or forged rejection card:** which reference failed, why, and the fresh signals available.
- **Band history strip:** past bands drawn as ranges that visibly overlap - never converging to a point.
- **Empty state:** "No advice today. The market board is still live."

## Feedback and consequences

- **Before commitment:** the cap in dollars and basis points, the band, and the age of the signal.
- **After commitment:** the settled price with the cap line still visible, and a journal entry naming the signal used.
- **Warnings:** "This signal goes stale tomorrow"; "You already own every sensor tier - the band will not narrow further".
- **Never hide:** the cap, the band, the age, or the fact that a price was advice-led rather than market-led.
- **Deal visible before commitment:** the sale dialog shows units, advice value with band, the cap, the price that will actually settle and the market price in one block before Sell; each number is unit-labelled and the advice value is marked "estimate", while a missing band says "Band unavailable".
- **In-dialog receipt:** the sale ends in a receipt with the settled price, the cap line still visible and the signal used; a stale refusal ends in a card that names the reference, why it failed and the nearest fresh signal.

## Progression and unlocks

- **New player:** one advice card and a simple sale with the cap shown.
- **Mid game:** sensor tiers and the band history strip.
- **Later:** multi-source advice and the probe ledger of reconstruction attempts.

## Failure and recovery

- "That signal reference is not recognized. Pick a live signal from your inbox." -> the inbox opens.
- "This signal is older than the freshness window. Advice from day N cannot price a sale today." -> the nearest fresh signal is offered.
- "Your sale price is capped at the advice limit. The cap is $X; you requested $Y." -> the price field snaps to the cap.
- "Sensors cannot reduce the error below the floor. This band is as narrow as it gets." -> the shop stops offering more tiers.
- All refusals keep the lot and quantity intact.

## Workers and automation

Haul and delivery are work orders; the signal card shows which source produced the advice and when. Sensor subscriptions renew automatically, and the shop shows the next renewal and how to cancel.

## Accessibility and comfort

- The band is a numeric range plus a bar - never color alone.
- Age reads in days, price with $/bu and total, and the band in the same unit as the value.
- The band history strip exposes each range as a keyboard-readable list item.
- Reduced motion: no sweeping line across the band; the ranges are static.
- "Basis points" is explained in a tooltip as "hundredths of a percent".
- The sale dialog and band history strip fit 360 px without horizontal overflow - the band bar keeps its numeric range text under it - and every chip and stepper is a 44 px target.
- The sale dialog is keyboard-complete: quantity with arrow steppers, Enter confirms the review, Escape cancels and returns focus to the advice card; the band is in the quantity field's accessible description so a screen reader hears the range with the number.

## Player mental model and learnability

- **Prerequisites:** advice is a hint, a sale has a price, and a sensor measures with noise.
- **Likely misconception:** more sensors means the true price, and yesterday's advice still applies. The floor note and the freshness card correct both.
- **First success:** selling within the cap and seeing the settled price match the preview.
- **Teaching order:** estimate vs quote -> freshness -> cap -> sensor diminishing returns -> irreducible band.
- **Safe practice:** Practice mode; signals can be inspected without selling.

## Usability risks

- **The advice value is read as a guaranteed price** - prevention: it is labelled "estimate", the band is always beside it, and the cap is shown before the sale; recovery: the settled price and ticket.
- **A stale signal looks fresh** - prevention: age in days and a stale chip at the freshness edge; recovery: refresh from the inbox.
- **Sensors are bought expecting certainty** - prevention: marginal reduction and the floor note appear before purchase; recovery: the band history shows no convergence.
- **A suspiciously narrow band is trusted** - prevention: the history strip and a "no exact value" note; recovery: report the band as a finding.
- **The cap is read as the guaranteed price** - prevention: the cap line says "at most" and the settled price is shown after; recovery: the receipt keeps the cap beside the settled value.
- **A stale signal is disabled with no reason** - prevention: the option stays listed with its age and the freshness window in the label; recovery: the nearest fresh signal is offered inline.

## Emotional experience and pacing

- **Before:** the appetite for an edge.
- **During:** the slow realization that the band will not close.
- **After:** calm trust in ranges, and a report if a value leaked.
- **Peak and ending:** the peak is the moment the band history visibly fails to converge; the ending is a sale made with eyes open. Remove the feeling of being fooled - the band was always shown.

## Juice and feedback moments

- **Sale settles under the cap** (level 2): the price settles with the cap line visible; reduced motion: final numbers; sound: soft coin, opt-in.
- **Stale reference refused** (level 2): the card folds into a "stale" chip with the age; reduced motion: static chip; sound: one low note, opt-in.
- **Exact hidden value recovered** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many sensor tiers are useful before the shop becomes noise?
- Should the band be expressed in the crop's own unit or in percent?
- Is the cap best taught as a number or as a visible ceiling on the price slider?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.
- [ ] A stale or forged reference is refused with a specific reason and a fresh alternative.
- [ ] Sensor noise never reaches zero and the floor is explained in the shop.
- [ ] The band is derived from published parameters and never from the hidden draw.
- [ ] The band history visibly never converges to the concealed value.
- [ ] A recovered exact value is flagged as a finding.
- [ ] Lots and signals are pickers with human labels; no tool name, signal id or JSON appears on the signal card or sale dialog, and the signal reference is secondary text.
- [ ] The sale quantity is bounded by the lot, unit-labelled, and defaulted; the band and cap carry the same unit as the price, and the advice value is marked as an estimate.
- [ ] The sale dialog shows the cap and the settling price before Sell, and the sale ends in a receipt with the cap line retained.
- [ ] The dialog and band strip render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the advice card.
- [ ] A test names the behaviour: an advice-led sale never settles above the cap.

## Core dependencies (out of scope)

- The advice cap, freshness window and band maths are engine authority; the UI displays them.
- Sensor noise multipliers are engine-owned; the shop shows the marginal effect the engine publishes.
- Signal-reference validation is dispatcher behavior; the UI renders the rejection.
- If the engine does not publish a band for a crop, the card shows "Band unavailable" rather than a guess.
