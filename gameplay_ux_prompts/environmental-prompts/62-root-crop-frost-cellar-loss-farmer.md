# Root-crop frost cellar-loss farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`. Focus: the Guided Farm experience of sub-zero nights shrinking and regrading potato and sugar-beet lots in storage.

## Player fantasy

The harvest is in the cellar, and the first hard night of the year is coming. Potatoes and beets are alive in storage: a sub-zero night against an unprotected lot costs you tonnes and grade, quietly, while you sleep. You want to feel the cold reach the store, know which lots are exposed, spend on protection that actually works, and see the regraded lot priced honestly when you sell.

## Goals

- **Read the store:** each lot's temperature, clamp or store condition, quantity and grade, with the frost exposure threshold shown before a cold night.
- **See the exposure:** the loss percentage derived from the night's minimum and the lot's protection, as an estimate before the night and a settled value after.
- **Protect for real:** a clamp cover or heated store changes the persisted condition and measurably avoids loss.
- **Get one honest writer:** the night applies the loss once and regrades the lot - never a bare "frost exposure" notice with unchanged bushels.
- **Sell the regraded lot honestly:** every outlet prices the lower grade, and a season comparison shows the protected lot earning more.
- **Never fake the counterfactual:** if the engine cannot run the protected counterfactual, the prompt asks for an honest statement instead of a made-up comparison.

## Where it appears

- **Guided Farm:** the Storage desk root-cellar card, the frost night alert, the protection dialog, the lot detail with grade history, and the sale ticket.
- **Manual:** the root-store configuration form - brief.
- **AI cockpit:** the storage view showing the night minimum, each lot's exposure and the persisted deltas - brief.

## Core loop

1. **Notice** the cold night on the forecast band and the lots at risk.
2. **Choose** to cover, heat, or move a lot, or accept the loss.
3. **Confirm** the protection with its cost and the expected loss avoided labeled as an estimate.
4. **See** the morning lot: quantity, grade and value after the night, with the loss line.
5. **Sell** when ready and read the ticket against the season record.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the cellar | Storage desk | - | Lot temps, conditions, quantities, grades, threshold |
| Cover the clamp | Lot card > Cover | Lot, cover type | Raises protection; persisted condition changes |
| Heat the store | Lot card > Heat | Lot, setting | Raises temperature; energy cost |
| Sell a lot | Market > Sell | Lot, outlet | Ticket at the settled grade |
| Review grade history | Lot detail | - | Each regrade with its cause |

- **Control specificity:** the Cover dialog is a lot picker (crop, tonnes, current grade, temperature) plus a cover-type select and a number of covers with a stepper; the Heat dialog is a target-temperature number input bounded between the store's safe floor and ceiling, unit-chipped in °C.
- **Bounds, units, defaults:** the heat target defaults to the store's frost-safe setting, not to the last value; the cover count defaults to one; both dialogs show the energy or material cost updating as the value changes.
- **Picker over id:** lots are listed by crop, grade and tonnes - a lot id appears only in a hover title when two lots would otherwise read the same.

## Screens and panels

- **Root cellar card:** one row per lot - `Potatoes 42 t, grade B, 3 °C, clamp: open` - with a frost badge when the night forecast is below the threshold.
- **Frost night alert:** `Tonight -6 °C (-9 to -3)` with the lots exposed and the estimated loss percentage each.
- **Protection dialog:** cover or heat, the cost, the exposure before and after as an estimate, and what it does not protect against.
- **Lot detail:** the quantity, grade, value and a grade-history list - "12 Nov: regraded A to B after -6 °C night, clamp open".
- **Sale ticket:** outlet, tonnes, grade, unit price and net, with the regrade attributed.
- **Empty state:** "No root lots in storage. Harvest potatoes or beets to fill the cellar."

## Feedback and consequences

- **Before commitment:** the night band and threshold, the estimated loss with and without protection, and the cost of protection.
- **After commitment:** the settled loss line, the regraded grade, and the updated lot value.
- **Warnings:** a sub-zero night, an open clamp, a lot near the threshold, a grade already downgraded.
- **Never hide:** that the night minimum is a forecast band, that the loss is applied once, that the regraded grade prices lower at every outlet, and that a heated store costs energy.
- **In-dialog receipt:** the protection dialog closes on a receipt - lot, protection bought, cost, expected exposure after as an estimate - kept on screen with "Protect another lot" until dismissed.
- **The deal is visible before commitment:** the cover or heat preview shows tonnage and grade at risk, the estimated loss avoided and the cost side by side before Confirm, so the choice is weighed, not guessed.

## Progression and unlocks

- **New player:** one small potato lot and a mild night.
- **Early:** the protection dialog and the first regrade.
- **Mid game:** multiple lots, heater cost versus loss, outlet comparison.
- **Later:** the season record comparing protected and exposed lots.
- **Deliberately withheld:** the exposure formula until the first loss, then shown as a range-with-threshold explainer.

## Failure and recovery

- "The clamp is open and tonight is -6 °C. Cover it now or accept an estimated 8% loss." -> both verbs.
- "Heating is unavailable: no power to this store." -> the power or generator action.
- "This lot is already grade C. Further exposure may not lower the grade but still reduces tonnes." -> the honest detail.
- "Loss estimate unavailable: the lot temperature was not read." -> an honest unavailable state.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Covering and heating are work orders with crew and a window before the cold night; the plan shows the deadline.
- Automation may cover by rule, but it posts a receipt and can be disabled.
- If crew are unavailable, the alert says the lot will be exposed rather than pretending it is covered.

## Accessibility and comfort

- Keyboard path: Storage desk -> lot row -> protection dialog -> confirm -> morning lot.
- Temperatures in °C with a band; tonnes, grades and money with tabular figures.
- Frost badges and grades use icon + text, never color alone.
- Reduced motion: the loss line appears settled; no shivering animation.
- Plain copy for "clamp", "regrade" and "exposure", each explained on first use.
- Keyboard: from the cellar card, Tab walks lot rows, the lot's Protect button, the dialog fields and Confirm; Escape closes the protection dialog and focus returns to the same lot row.
- 360 px: each lot row wraps to two lines (crop and tonnes; temperature, clamp word, grade) with no horizontal overflow, and the Protect button stays a 44 px target.
- The frost badge and grade chips pair icon with text, and their accessible names match the visible words; axe is clean with the protection dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows harvested crops can still spoil and that cold can damage them.
- **Likely misconception:** that once harvested, the crop is safe. The cellar card and the frost alert show that storage is a living risk, and protection is a real choice.
- **First success:** covering a clamp before a cold night and seeing the lot keep its grade.
- **Teaching order:** cellar readout -> threshold -> exposure -> protection -> regrade -> sale ticket.
- **Safe practice:** practice mode with a guaranteed cold night and a free cover.

## Usability risks

- **The store is assumed safe because it is indoor** - prevention: lot temperature and exposure shown every cold night; recovery: the alert.
- **A protection is assumed to be complete** - prevention: "reduces exposure", with a residual estimate; recovery: the morning lot.
- **The regrade is blamed on the market** - prevention: the grade history names the frost night; recovery: the sale ticket attribution.
- **The loss is read as double-counted** - prevention: one settled loss line per night with the applied-once note; recovery: the lot history.
- **Heating is disabled with no visible reason** - prevention: when the store has no power the Heat option stays listed as disabled with "no power to this store" written under it and a link to the generator action; recovery: the journal keeps the refusal with its enabling action.
- **The cold-night loss is read as a settled number during the day** - prevention: the alert labels its percentage an estimate from the forecast band and shows the band, not a single low; recovery: the morning lot replaces it with the settled tonnes and grade.
- **A lot with no temperature read is treated as warm and safe** - prevention: an unread lot shows "temperature not read" and its exposure as unavailable, never 0%; recovery: the protection dialog refuses to price a loss-avoided it cannot estimate.

## Emotional experience and pacing

- **Before:** watchful - the cellar is a second harvest to protect.
- **During:** a cold-night scramble to cover or heat, with a clear deadline.
- **After:** relief when the lots hold, and a fair, quiet loss when they do not.
- **Peak and ending:** the peak is the morning lot readout; the ending is the sale ticket. Remove panic: no alarm, just a deadline and two verbs.

## Juice and feedback moments

- **Frost alert for the cellar** (level 1): the badge appears on the lot rows with the band; reduced motion: static; sound: none.
- **Morning lot settles** (level 2): quantity and grade settle in row order with the loss line; reduced motion: all at once; sound: none.
- **Protection holds** (level 3): the lot keeps its grade and the badge clears with a single soft fade; reduced motion: final state; sound: one quiet cellar-door thud, opt-in.
- **Sale ticket** (level 2): the net counts to its value, skippable, ending on the settled number.

## Open questions

- Is the loss best felt as tonnes, as grade, or as money on the lot card?
- Should the player see the threshold as a temperature or as a "risk tonight" word?
- How much does a heated store need to cost before the choice is interesting?
- Is the season comparison meaningful if the engine cannot run a protected counterfactual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cellar card shows each lot's temperature, protection condition, quantity and grade before a cold night.
- [ ] The frost night is shown with a forecast band and an estimated loss per lot.
- [ ] Protection changes the persisted condition and measurably reduces the settled loss.
- [ ] The night applies the loss once and regrades the lot, with the cause in the lot history - never a notice alone.
- [ ] The regraded lot prices at the lower grade on the sale ticket, and any protected-versus-exposed comparison is honest about whether the engine ran it.
- [ ] The protection dialog uses a lot picker and a cover-type select; the heat target is bounded in °C, unit-labelled and defaulted to the frost-safe setting.
- [ ] The night's loss estimate is visibly distinct from the morning's settled tonnes and grade, and a missing temperature read shows as unavailable, not zero.
- [ ] The protection receipt stays in the dialog after confirm, and the deal - loss avoided versus cost - is visible before Confirm.
- [ ] The lot rows at 360 px do not overflow horizontally, the Protect button is 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: covering a clamp before a cold night changes the persisted condition and the settled loss is lower than the unprotected estimate.

## Core dependencies (out of scope)

- Frost exposure loss, the cellar condition multiplier and regrading are engine computation; the UI displays them and never recomputes them.
- Whether the Night tick applies the loss and regrades the lot is engine behavior; the UI reports the settled lot.
- Market pricing by grade is a market system; the UI shows the ticket it settles.
- Night minimum temperatures come from the weather engine; the UI always shows the band, never a false precise low.
