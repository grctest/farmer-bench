# Safe-integer quantities - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/04-safe-integer-quantity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine validates money and quantities as safe non-negative integers and many surfaces attach units, but no surface previews exact versus stored values, names a rounding, or offers the season audit the prompt asks for.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/04-safe-integer-quantity-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 209 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every quantity and money field shows a unit | UNEXPECTED FAIL | Error: locator.evaluate: ReferenceError: UNIT is not defined (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-04-e49ec-d-money-field-shows-a-unit-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-04-e49ec-d-money-field-shows-a-unit-/error-context.md) |
| A conversion previews both the exact and the stored value before commit | gap holds | gap: no unit-conversion surface exists - nothing shows an exact value, a conversion factor and the stored value before commit; units.ts owns the t/kg/bu factors but no UI imports them [assertion: Error: expect(locator).toBeVisible() failed] |
| A fractional or negative value is refused with a whole-unit suggestion | gap holds | gap: integer inputs are clamped and rounded by the control, and the generic refusal "Enter a whole number." never suggests a whole-unit alternative [assertion: Error: expect(locator).toBeVisible() failed] |
| The audit reads stored values, not display values | gap holds | gap: there is no whole-number audit; the desk only shows formatted display values [assertion: Error: expect(locator).toBeVisible() failed] |
| An unavailable money field says "unavailable", never zero | gap holds | gap: the unpublished money field reads "Not published" and never the word "unavailable" [assertion: Error: expect(locator).toContainText(expected) failed] |
| No bare number appears in any quantity or money field; every value carries a unit | verified | passed end to end |
| Every numeric input has a minimum, maximum, step and whole-number rule, and an invalid… | gap holds | gap: the numeric controls carry the engine bounds but a fractional entry is refused with a generic "Enter a whole number.", never a whole-unit suggestion [assertion: Error: expect(locator).toBeVisible() failed] |
| The preview shows exact and stored values before commitment, and the receipt repeats… | gap holds | gap: the review step shows changed sections and a state digest, not exact versus stored values; the receipt has no rounding line [assertion: TimeoutError: locator.click: Timeout 20000ms exceeded.] |
| The conversion and audit surfaces work at 360 px without horizontal overflow | gap holds | gap: no conversion preview or whole-number audit surface exists to render at 360 px [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the storage rule: a fractional conversion stores the rounded whole unit… | gap holds | gap: no labelled probe names the storage rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every quantity and money field shows a unit` fails before its gap marker: Error: locator.evaluate: ReferenceError: UNIT is not defined.

### Notes

- The failure comes from the probe itself: `unitsOnNumbers` (`support/probes.ts:358`) runs a browser-side `evaluate` callback that references `UNIT`, a Node-side constant at `support/probes.ts:342` that is not available in the page, so the callback throws `ReferenceError: UNIT is not defined` and the unit check produces no result.

<!-- test-run-evidence:end -->

## What the prompt asks for

- Every quantity and money field carries its unit, never a bare number.
- Conversions between tonnes, hundredweight and kilograms preview the exact result and the rounded stored value before anything is stored.
- A per-acre rate produces a whole-unit quantity with the rounding shown.
- Over-sale, over-application and fractional input are refused with a whole-unit suggestion.
- Cash and price fields stay non-negative integers after every posting.
- A seeded year records min, max and every rounding event so drift has nowhere to hide.
- A quantity chip with a whole/non-negative badge and a tooltip.
- A conversion preview, a rate card and a money row with an unavailable state.
- A season audit chart with rounding events pinned to their day, plus a labelled probe and an export.
- An in-dialog receipt that repeats the stored value, rounding line and money delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unit on every quantity and money field | partial | partial | partial | `format.ts:69-82` appends a unit only when one is passed; `integrity-desk.tsx:100-114` and `programs-desk.tsx:38-50` pass none for plain numbers |
| Whole / non-negative badge | no | no | no | validation lives in `money.ts:34-42`; no player surface shows it |
| Exact vs stored conversion preview | no | no | no | `units.ts:122-149` owns t/kg/bu factors; no UI imports them |
| Rate application preview with remainder | no | partial | no | `action-inputs.tsx:509-518` rounds integer inputs; the remainder is never named |
| Fractional input refused with suggestion | partial | partial | no | `action-inputs.tsx:558-582` clamps on blur; `schema-form.tsx:425-445` sets step 1 for integers but shows no suggestion |
| Money stays non-negative after posting | partial | partial | no | `markets.ts:1164` refuses a negative sale quantity; the UI shows the refusal, not a safe/unsafe state |
| Season audit of min, max, rounding events | no | no | no | the Integrity desk Money tab shows ledger balances only (`integrity-desk.tsx:1399-1699`) |
| Unit picker from published units | no | no | no | `InputLabel` prints the unit in parentheses (`action-inputs.tsx:23-27`) but there is no picker |
| Read-only stored-value column | partial | partial | partial | record details list raw fields (`programs-desk.tsx:706-708`); lots show `quantity unit` (`storage-desk.tsx:530`, `854`) |
| Empty state | no | no | no | no audit surface exists to be empty |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- `NumberControl` silently rounds a fractional entry when the field blurs (`action-inputs.tsx:576-581`); the player's typed value changes with no message, which is the exact misconception the prompt targets.
- Money formatting is honest about non-finite values (`format.ts:60-67`), but quantities are formatted with `undefined` units in two desks (`integrity-desk.tsx:110`, `programs-desk.tsx:46`), so the UI itself drops units.
- The engine's canonical unit table and converters (`units.ts:13-20`, `122-149`, `184-209`) are never surfaced; the storage desk does one display-only cwt/tonne conversion (`storage-desk.tsx:69-82`) without the stored value beside it.
- There is no quantity audit card in the Integrity desk, no min/max per field, no rounding events, no labelled probe and no export.
- The per-acre rate path shows rate and acres as separate inputs but never the exact product, the rounded product or the remainder in grams.
- The cents money line appears only when the key matches `/cents/i` or the unit contains "cents" (`action-inputs.tsx:537-539`, `594-596`); a price in dollars or a bare amount has no such line.

## Proposed UX

- **Quantity chip** (inventory rows, lot headers, money rows): value + unit, then an icon + word badge `whole · not negative` with a tooltip that spells out "a whole number, never below zero".
- **Conversion preview** in the unit picker: value in, factor, exact result, rounded result and the stored value in bold; when they differ, a plain line "rounded down by 12.5 kg".
- **Rate card** in the application dialog: rate with a per-acre unit, whole-number acres, exact product, rounded product and the remainder in grams.
- **Money row**: field name, amount with a sign and account label, and a `safe` / `unsafe` / `unavailable` badge; unavailable is its own row, never `$0`.
- **Refusal, field-level:** "Quantity must be a whole number. Try 1,250 kg or 1.25 t." and "You cannot sell 3 t; only 2,400 kg is stored. Use 2,400 kg."
- **Receipt:** "Stored 14,800 kg (rounded from 14,812.5 kg) · cash +$X · day 212", kept until dismissed and linked to its audit row.
- **Season audit** in Integrity > Money: a list or chart of min and max per field with rounding events pinned to their day, a `Probe a fraction` control labelled as a test, and Export.
- Primary flow: notice the chip -> choose a conversion or rate -> read exact and stored -> confirm -> read the receipt -> open the audit row.

## Data and server needs

- The engine already owns safe-integer validation (`money.ts:21-42`), half-even rounding (`money.ts:55-99`, `numerics.ts:11-28`) and unit factors (`units.ts`); the UI needs both the exact and the stored value in the same payload.
- `GameInput` already carries `min`, `max`, `step`, `integer` and `unit` (`action-inputs.tsx:32-59`); the conversion factor and the canonical unit for the chosen product are the missing pieces.
- A rounding event must reach the player as a bounded primitive in the journal witness (`language.ts:425-438`) or as a desk slice, since `details` drops arrays and objects.
- A season audit route over committed snapshots returning per-field min, max and rounding days, and a probe route that runs on a practice snapshot.
- If a conversion factor is not published, the preview says "unavailable" rather than approximating.

## Accessibility

- Units are always written and spoken; no field shows a bare number.
- Figures are tabular and right-aligned for money; the decimal separator follows the player's locale.
- Whole/unsafe state is icon + word, never colour alone.
- Reduced motion: the preview updates without a count animation; sound is opt-in.
- Plain words ("whole number", "not negative") come before the term "safe integer".
- Keyboard: steppers respond to arrows and PageUp/PageDown, the unit chip is focusable and the audit row opens with Enter.
- 360 px: exact / rounded / stored stack as labelled lines with no horizontal overflow; steppers are 44 px targets; each input's accessible name includes its unit.

## Player mental model and learnability

- **Prerequisites:** the student knows tonnes, kilograms and per-acre rates, and that a scale has a smallest unit.
- **Likely misconception:** the decimal on screen is exactly what is stored. The preview puts exact and stored side by side before commitment.
- **First success:** one conversion that lands on a whole unit and shows the same number in inventory.
- **Teaching order:** unit chip -> conversion -> rate -> money -> audit.
- **Safe practice:** the fractional probe runs on a practice snapshot; the live farm is never charged for it.

## Usability risks

- **A fraction is silently rounded** - prevention: the preview always shows both values and the rounding line; recovery: the audit row for that day.
- **Tonnes and kilograms are mixed up** - prevention: the unit is attached to every number; recovery: the conversion preview.
- **A negative pile appears after an over-sale** - prevention: the maximum is shown and the sale is refused; recovery: reduce the lot.
- **A green "whole" badge that only checks the display** - prevention: the audit reads stored values; recovery: open the audit row.
- **A missing stored value read as zero** - prevention: "unavailable" is its own row; recovery: the audit shows whether it was ever stored.
- **A disabled Sell with an invisible reason** - prevention: the control says "only 2,400 kg stored" and offers the maximum; recovery: reduce the lot.
- **An estimate dressed as settled** - prevention: exact and stored carry distinct labels; recovery: the audit reads the stored value.

## Emotional experience and pacing

- **Before:** wary - numbers that look fine can hide a fraction.
- **During:** precise, almost clerical attention to exact versus stored.
- **After:** clean satisfaction when the stored value is exactly the rounded value shown.
- **Peak and ending:** the peak is the first rounding that reconciles; the ending is an audit with no unsafe field.

## Juice and feedback moments

- **Conversion lands whole** (level 1): the stored value settles with a check; reduced motion: instant; sound: none.
- **Rounding occurred** (level 2): an amber note holds exact and stored; reduced motion: static note; sound: one low note, opt-in.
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
- [ ] Every numeric input has a minimum, maximum, step and whole-number rule.
- [ ] The preview shows exact and stored before commitment, and the receipt repeats the stored value with its rounding line.
- [ ] The conversion and audit surfaces work at 360 px without horizontal overflow.
- [ ] A test names the storage rule: a fractional conversion stores the rounded whole unit and the audit reads the stored value.

## Core dependencies (out of scope)

- Money and quantity representation, rounding and unit-conversion helpers are engine authority; the UI displays exact and stored values only when the engine publishes both.
- Inventory caps and application limits are engine-owned; the UI shows the refusal rather than inventing a maximum.
- If a conversion factor is not published, the preview shows "unavailable" instead of an approximate factor.
