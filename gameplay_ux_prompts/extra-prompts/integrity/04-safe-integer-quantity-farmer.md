# Safe-integer quantity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/04-safe-integer-quantity-farmer.md`. Focus: the Guided Farm / evidence-view experience of every quantity and money field staying a non-negative whole number.

## Player fantasy

You are the operator who trusts the scale. Grain comes in by the tonne and leaves by the kilogram; the books must never carry half a kilogram or a negative pile. You want to see every conversion land on a whole unit before it is stored, and every money field stay a clean, non-negative integer.

## Goals

- **Show units always:** every quantity and money field carries its unit, never a bare number.
- **Preview conversions:** tonnes, hundredweight and kilograms show the exact result and the rounded value before anything is stored.
- **Round rates visibly:** a per-acre application produces a whole-unit quantity, with the rounding shown.
- **Refuse impossible values:** over-sale, over-application and fractional input are stopped with a whole-unit suggestion.
- **Keep money safe:** cash and price fields stay non-negative integers after every posting.
- **Accumulate honestly:** a seeded year records the min, max and every rounding event, so drift has nowhere to hide.

## Where it appears

- **Guided Farm / evidence view:** the Inventory card's quantity chips, the application dialog, the market ticket, money fields, and the Integrity desk's whole-number audit.
- **Manual:** quantity inputs with unit pickers and a read-only stored-value column - brief.
- **AI cockpit:** the job view's tool arguments and results with the stored value and unit - brief.

## Core loop

1. **Notice** the quantity chip: "12,400 kg wheat - whole - non-negative".
2. **Choose** a conversion or a rate - sell 2 tonnes, or apply 0.4 t per acre.
3. **Confirm** after the preview: "2 t = 2,000 kg" or "0.4 t/acre x 37 acres = 14.8 t, stored as 14,800 kg".
4. **See** the stored result and the money delta as whole numbers, with any rounding named.
5. **Plan** next: open the audit to see the season's extremes and every rounding event.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open whole-number audit | Integrity desk > Whole numbers | Season | Min, max and rounding events per field |
| Convert a unit | Inventory > Quantity chip | Value, unit | Exact and stored values shown before commit |
| Apply a rate | Field > Apply | Rate, acres | Rounded whole-unit quantity with the remainder named |
| Sell a lot | Market > Sell | Lot, price | Whole-unit quantity and integer money |
| Post money | Finance > Posting | Amount | Non-negative integer money or a refusal |
| Probe a fractional input | Audit > Probe (labelled test) | Fraction | Refused with a whole-unit suggestion |
| Export quantity evidence | Audit > Export | Season | Field-by-field table of stored values |
| Choose a unit | Quantity chip | Unit | Picker of published units with the canonical one marked; conversion factors come from the engine, never the UI |
| Set a rate | Apply dialog | Rate, acres | Bounded decimal rate with a per-acre unit, whole-number acres, and the rounded stored value previewed live |

## Screens and panels

- **Quantity chip:** value, unit, and a whole/non-negative badge with a tooltip explaining it.
- **Conversion preview:** value in, factor, exact result, rounded result, and the stored value in bold.
- **Rate card:** rate, acres, exact product, rounded product, and the remainder in grams.
- **Money row:** field name, amount, and a safe/unsafe badge; unavailable is its own state.
- **Audit chart:** min and max per field over the season, with rounding events pinned to their day.
- **Empty state:** "No quantities yet. Your first purchase or harvest will start the audit."

## Feedback and consequences

- **Before commitment:** the preview shows exact versus stored, and says "rounded down by 12.5 kg" when it is not exact.
- **After commitment:** the journal reads "Stored 14,800 kg (rounded from 14,812.5 kg)" and the money line shows its integer amount.
- **Warnings:** "This would store 0.4 kg. Choose a whole-unit amount." is a field-level message, not a toast.
- **Never hide:** a rounding, a clamp, or a value the engine could not compute.
- **Deal visible before commitment:** the preview shows exact, rounded and stored values plus the money delta before commit, and names any remainder ("rounded down by 12.5 kg").
- **In-dialog receipt:** after commit, the dialog keeps a receipt with the stored value and unit, the rounding line, the money delta and the day; it stays until dismissed and links the audit row.

## Progression and unlocks

- **New player:** unit chips on inventory and money fields.
- **Mid game:** the conversion preview and the rate card after the first sale and first application.
- **Later:** the season audit and the labelled probe, after one full harvest.

## Failure and recovery

- "Quantity must be a whole number. Try 1,250 kg or 1.25 t." -> the input is corrected; nothing was stored.
- "Application exceeds the bin by 300 kg. Reduce the rate or the acres." -> adjust and retry.
- "You cannot sell 3 t; only 2,400 kg is stored." -> the maximum is offered.
- "This money field is unavailable for this account." -> the row stays "unavailable", never $0.

## Workers and automation

Machines apply per-acre rates. The crew card shows the rate, the acres and the rounded result, so the player can see what a machine actually applied.

## Accessibility and comfort

- Units are always spoken and written; no field ever shows a bare number.
- Figures are tabular and right-aligned for money; the decimal separator follows the player's locale.
- Whole/unsafe state is icon + word, never colour alone.
- Reduced motion: the preview updates without counting animation; sound is opt-in.
- Plain words - "whole number", "not negative" - before the term "safe integer".
- Keyboard path: quantity steppers respond to arrows and PageUp/PageDown for larger steps, the unit chip is focusable, and the audit row opens with Enter.
- 360 px: the conversion preview stacks "exact / rounded / stored" as labelled lines with no horizontal overflow, steppers are 44 px targets, axe reports no serious/critical violations, and each input's accessible name includes its unit, matching the visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows tonnes, kilograms and per-acre rates, and that a scale has a smallest unit.
- **Likely misconception:** the decimal shown on screen is exactly what is stored. The preview puts exact and stored side by side.
- **First success:** one conversion that lands on a whole unit and shows the same number in inventory.
- **Teaching order:** unit chip -> conversion -> rate -> money -> audit.
- **Safe practice:** the fractional probe runs on a practice snapshot; the live farm is never charged for it.

## Usability risks

- **A fraction is silently rounded** - prevention: the preview always shows both values; recovery: the audit row for that day.
- **Tonnes and kilograms are mixed up** - prevention: the unit is attached to every number; recovery: the conversion preview.
- **A negative pile appears after an over-sale** - prevention: the maximum is shown and the sale is refused; recovery: reduce the lot.
- **Trust risk:** a green "whole" badge that only checks the display - prevention: the audit reads stored values; recovery: open the audit row.
- **A missing stored value read as zero** - prevention: "unavailable" is its own row; recovery: the audit shows whether it was ever stored.
- **A disabled Sell with an invisible reason** - prevention: when stock is below the lot, the control says "only 2,400 kg stored" and offers the maximum; recovery: reduce the lot.
- **An estimate dressed as settled** - prevention: exact and stored values carry distinct labels; recovery: the audit reads the stored value.
- **Mobile overflow in the audit chart** - prevention: the chart becomes a labelled list at 360 px.

## Emotional experience and pacing

- **Before:** wary - numbers that look fine can hide a fraction.
- **During:** precise, almost clerical attention to exact and stored values.
- **After:** clean satisfaction when the stored value is exactly the rounded value shown.
- **Peak and ending:** the peak is the first rounding that reconciles; the ending is an audit with no unsafe field.

## Juice and feedback moments

- **Conversion lands whole** (level 1): the stored value settles with a check; reduced motion: instant; sound: none.
- **Rounding occurred** (level 2): an amber note holds exact and stored values; reduced motion: static note; sound: one low note, opt-in.
- **Season audit clean** (level 3): the audit stamps a whole-number line for every field; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- How much rounding detail is useful before the preview becomes noise?
- Should the player choose the rounding rule, or does the engine own it?
- Which unit is canonical for each commodity, and when is the other unit shown first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every quantity and money field shows a unit.
- [ ] A conversion previews both the exact and the stored value before commit.
- [ ] A fractional or negative value is refused with a whole-unit suggestion.
- [ ] The audit reads stored values, not display values.
- [ ] An unavailable money field says "unavailable", never zero.
- [ ] No bare number appears in any quantity or money field; every value carries a unit.
- [ ] Every numeric input has a minimum, maximum, step and whole-number rule, and an invalid entry is refused with a whole-unit suggestion.
- [ ] The preview shows exact and stored values before commitment, and the receipt repeats the stored value with its rounding line.
- [ ] The conversion and audit surfaces work at 360 px without horizontal overflow.
- [ ] A test names the storage rule: a fractional conversion stores the rounded whole unit and the audit reads the stored value.

## Core dependencies (out of scope)

- Money and quantity representation, rounding and unit-conversion helpers are engine authority; the UI displays exact and stored values only when the engine publishes both.
- Inventory caps and application limits are engine-owned; the UI shows the refusal rather than inventing a maximum.
- If a conversion factor is not published, the preview shows "unavailable" instead of an approximate factor.
