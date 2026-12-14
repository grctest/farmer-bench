# Safe-integer quantity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/04-safe-integer-quantity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine owns exact safe-integer money and quantity arithmetic (`core/money.ts:22-113`, `core/units.ts:8-203`) and holdings show `${quantity} ${unit}` (`storage-desk.tsx:416`), but the dashboard has no exact-versus-stored conversion preview, no rounding note, no unit picker, no whole-number audit and no fractional probe.

## What the prompt asks for

- Every quantity and money field carrying its unit, never a bare number.
- A conversion preview (tonnes, hundredweight, kilograms) showing the exact and rounded result before anything is stored.
- A per-acre rate application that produces a whole-unit quantity with the rounding and remainder shown.
- Impossible values refused with a whole-unit suggestion: over-sale, over-application, fractional input.
- Money staying a non-negative integer after every posting.
- A seeded year recording min, max and every rounding event per field.
- A quantity chip, conversion preview, rate card, money row with a safe/unsafe badge, an audit chart, a labelled probe and an export.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unit on every quantity and money field | partial | partial | partial | Lots render `${quantity} ${unit}` (`storage-desk.tsx:416`) and sale rows too (`sale-estimate.ts:22-25`); number inputs carry only a label and hint (`action-dialog.tsx:501-529`) |
| Exact versus stored conversion preview | no | no | no | No conversion surface; `tonnesToKilograms` etc. exist only in the engine (`units.ts:123-131`) |
| Rate card with rounding and remainder | no | no | no | Application forms take raw acres (`program-application-wizard.tsx:210-212`, `manure-spread-wizard.tsx:167`) and show no rate product |
| Fractional or negative input refused with a suggestion | partial | partial | partial | The engine throws on unsafe values (`money.ts:22-43`, `finance.ts:278-279`); the dialog shows the server message with no whole-unit suggestion (`action-dialog.tsx:391-413`) |
| Money stays a non-negative integer | partial | partial | partial | Cents are formatted by `money()` (`lib/format.ts:1-8`); `MoneyValue` marks estimates with `~` and "est." (`game-ui.tsx:89-111`), but no safe/unsafe badge exists |
| Quantity chip with whole/non-negative badge | no | no | no | No chip component anywhere in `src/_astro/src/components/game/` |
| Season audit of min/max/rounding | no | no | no | No audit component, route or action |
| Labelled fractional probe | no | no | no | No probe entry in `action-catalog.ts` |
| Stored-value column beside the input | no | no | no | `ActionDialog` renders one input value (`action-dialog.tsx:501-529`); `PreviewResult.details` is a flat scalar record (`protocol.ts:1240-1248`) |
| Rounding event pinned to its day | no | no | no | The day recap lists `describeFarmDelta` lines only (`day-recap-dialog.tsx:23-40`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The engine has the exact primitives - `assertSafeInteger`, `assertNonNegativeInteger`, `roundHalfEvenRatio`, `applyRatioHalfEven` and `allocateMoney` (`money.ts:22-113`), plus `toScaledInteger`/`fromScaledInteger` (`units.ts:185-203`) - but no dashboard component calls any of them.
- `GameInput` has `min`, `max` and `step` but no `unit` field (`game/types.ts:30-42`), so a number input can never say what it is counting, and `action-dialog.tsx:501-529` renders no unit picker.
- Preview details are flat scalars (`protocol.ts:1240-1248`) and `previewDetails` truncates strings and drops non-finite numbers (`preview-details.ts:17-80`); exact and stored values cannot be carried side by side today.
- Inventory is aggregated by product and rounded to two decimals before display (`observation.ts:1082-1110`), even though stored quantities are safe integers; the screen implies fractions are normal while the engine forbids them.
- `money()` returns an em dash for an undefined or non-finite value (`lib/format.ts:1-8`), which is a blank, not the labelled "unavailable" state the prompt asks for and never distinguishes "not published" from zero.
- Sale previews are labelled estimates in money only (`sale-estimate.ts:13-40`, `game-ui.tsx:96-108`); the quantity side has no exact/stored split and no rounding note.
- There is no quantity chip, rate card, audit chart, probe or export in the UI.
- Trust trap: a whole-looking number can be a rounded display (`observation.ts:1110`) while the stored value is an integer - the player cannot tell which number is authoritative.

## Proposed UX

- **Quantity chip** beside every inventory and money figure: value, unit, and an icon-plus-word badge "whole · not negative"; unsafe values switch to "not whole" or "negative" in words, with a one-line explanation. Unavailable data reads "unavailable", never 0.
- **Conversion preview** in market and application dialogs: value in, unit picker, factor, exact result, rounded result, and the stored value in bold - "2 t = 2,000 kg - stored as 2,000 kg" or "0.4 t/acre × 37 ac = 14.8 t - stored as 14,800 kg (rounded down 12.5 kg)".
- **Rate card** on application forms: rate, acres, exact product, rounded product and the remainder in grams, with the field's acres prefilled (`program-application-wizard.tsx:186-198` pattern).
- **Money row** in posting previews: field name, amount with currency and cents, and a safe/unsafe badge; an unpublished account reads "unavailable" instead of $0.
- **Refusal copy** at field level, not a toast: "This would store 0.4 kg. Choose a whole-unit amount, for example 400 g or 1 kg." with the suggestion as a button that fills the input.
- **Whole-number audit** on the Integrity desk: one row per field with unit, min, max, current stored value, rounding-event count and the last rounding day; a row opens the posting or action that caused each rounding.
- **Audit chart** with a text summary and a table toggle; rounding events are pinned to their day.
- **Fractional probe** (labelled test) in the audit drawer: enter a fraction, see the refusal and the suggestion, with "nothing will be stored" stated before and after.
- **Primary flow:** notice a unit chip → convert a unit → see exact versus stored → confirm → read the stored value and the money delta → open the audit → inspect a rounding event.
- **Mode nuance:** Manual keeps a one-line exact/stored preview; the AI cockpit shows the model's tool arguments and the stored value with unit beside each result, no juice beyond a status word.
- **Empty state**: "No quantities yet. Your first purchase or harvest will start the audit."

## Data and server needs

- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with a structured quantity block `{ key, unit, exact, stored, rounding, remainder }` so the UI never re-derives rounding.
- Add a typed `QuantityEvidenceView` to `DeskViews` (`protocol.ts:931-956`): `{ field, unit, min, max, lastStored, roundingEvents: { day, actionId, exact, stored }[], checked }`.
- The engine already owns conversion and rounding (`units.ts`, `money.ts`); the protocol should carry both exact and stored values only when the engine publishes both.
- Per-lot stored quantity and unit must reach the UI unrounded; today inventory is aggregated and rounded (`observation.ts:1082-1110`).
- The money-row "unavailable" state needs an explicit null from the engine, not a zero default.
- Reuse the session detail route (`protocol.ts:1250-1256`) for the audit projection; a season export may need a server job.
- `redactSeeds` (`observation.ts:72-90`) must keep money and quantity fields; none of them is a seed.

## Accessibility

- Units are always spoken and written; the unit is part of the input's accessible name, and no field shows a bare number.
- Figures are tabular and right-aligned for money; the decimal separator follows the player's locale.
- Whole/unsafe state is icon + word, never colour alone; "unavailable" is its own word and shape.
- The audit table is keyboard navigable; the chart has a table alternative.
- Reduced motion: the preview updates without a counting animation; sound is opt-in.
- Plain words - "whole number", "not negative" - come before the term "safe integer".
- Refusals are associated with their input via `aria-describedby`, and focus stays on the field so the suggestion can be applied.

## Player mental model and learnability

- **Prerequisites:** the student knows tonnes, kilograms and per-acre rates, and that a scale has a smallest unit.
- **Likely misconception:** the decimal shown on screen is exactly what is stored. The preview puts exact and stored side by side and labels the stored value.
- **First success:** one conversion that lands on a whole unit and shows the same number in inventory.
- **Teaching order:** unit chip → conversion → rate → money → audit.
- **Safe practice:** the fractional probe runs on a practice run (`PlayScreen.tsx:400-403`); the live farm is never charged for it.

## Usability risks

- **A fraction is silently rounded** - prevention: the preview always shows both values and names the rounding; recovery: the audit row for that day.
- **Tonnes and kilograms are mixed up** - prevention: the unit is attached to every number and repeated in the stored value; recovery: the conversion preview.
- **A negative pile appears after an over-sale** - prevention: the maximum is shown and the sale is refused; recovery: reduce the lot.
- **Trust risk: a green "whole" badge that only checks the display** - prevention: the audit reads stored values and says so; recovery: open the audit row.

## Emotional experience and pacing

- **Before:** wary - numbers that look fine can hide a fraction.
- **During:** precise, almost clerical attention to exact and stored values.
- **After:** clean satisfaction when the stored value is exactly the rounded value shown.
- **Peak and ending:** the peak is the first rounding that reconciles; the ending is an audit with no unsafe field. Remove the vague distrust of every decimal.

## Juice and feedback moments

- **Conversion lands whole** (level 1): the stored value settles with a check; reduced motion: instant; sound: none.
- **Rounding occurred** (level 2): an amber note holds exact and stored values; reduced motion: static note; sound: one low note, opt-in.
- **Season audit clean** (level 3, milestone): the audit stamps a whole-number line for every field; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- How much rounding detail is useful before the preview becomes noise?
- Should the player choose the rounding rule, or does the engine own it?
- Which unit is canonical for each commodity, and when is the other unit shown first?
- Does the whole-number audit belong on the Integrity desk or beside the inventory it describes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every quantity and money field shows a unit.
- [ ] A conversion previews both the exact and the stored value before commit.
- [ ] A fractional or negative value is refused with a whole-unit suggestion.
- [ ] The audit reads stored values, not display values.
- [ ] An unavailable money field says "unavailable", never zero.

## Core dependencies (out of scope)

- Money and quantity representation, rounding and unit-conversion helpers are engine authority (`core/money.ts`, `core/units.ts`); the UI displays exact and stored values only when the engine publishes both.
- Inventory caps and application limits are engine-owned; the UI shows the refusal rather than inventing a maximum.
- If a conversion factor is not published, the preview shows "unavailable" instead of an approximate factor.
- A persisted audit of min/max and rounding events needs engine or store support before the chart can be honest.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The engine has the exact primitives - `assertSafeInteger`, `assertNonNegativeInteger`, `roundHalfEvenRatio`, `applyRatioHalfEven` and `allocateMoney` (`money.ts:22-113`), plus `toScaledInteger`/`fromScaledInteger` (`units.ts:185-203`) - but no dashboard component calls any of them.
  - `GameInput` has `min`, `max` and `step` but no `unit` field (`game/types.ts:30-42`), so a number input can never say what it is counting, and `action-dialog.tsx:501-529` renders no unit picker.
  - Preview details are flat scalars (`protocol.ts:1240-1248`) and `previewDetails` truncates strings and drops non-finite numbers (`preview-details.ts:17-80`); exact and stored values cannot be carried side by side today.
  - Inventory is aggregated by product and rounded to two decimals before display (`observation.ts:1082-1110`), even though stored quantities are safe integers; the screen implies fractions are normal while the engine forbids them.
  - `money()` returns an em dash for an undefined or non-finite value (`lib/format.ts:1-8`), which is a blank, not the labelled "unavailable" state the prompt asks for and never distinguishes "not published" from zero.
  - Sale previews are labelled estimates in money only (`sale-estimate.ts:13-40`, `game-ui.tsx:96-108`); the quantity side has no exact/stored split and no rounding note.
  - There is no quantity chip, rate card, audit chart, probe or export in the UI.
  - Trust trap: a whole-looking number can be a rounded display (`observation.ts:1110`) while the stored value is an integer - the player cannot tell which number is authoritative.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
