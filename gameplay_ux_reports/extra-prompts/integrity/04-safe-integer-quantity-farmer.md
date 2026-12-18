# Safe-integer quantity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/04-safe-integer-quantity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard already has the *vocabulary* the prompt needs: `formatQuantity` attaches a unit and returns "Not published" for non-finite input (`src/_astro/src/game/format.ts:57-58,74-86`), money is formatted from integer cents with an explicit basis (`format.ts:66-71`), schema-driven numeric inputs set `step=1` for integers plus `min`/`max` from the tool schema (`src/_astro/src/components/forms/schema-form.tsx:435-455`), and advisory figures are labelled `(est.)` by key (`src/_astro/src/components/game/integrity-desk.tsx:96-107`). What is missing is the audit loop: no exact-vs-stored conversion preview, no rounding remainder or "rounded down by X" line, no whole-number audit with min/max and rounding events, no per-field safe/unsafe badge, and no fractional probe. The current base is honest units and bounds, not proof that every stored value is a non-negative whole number.

## What the prompt asks for

- Every quantity and money field carries a unit, never a bare number.
- Conversion preview shows exact result, rounded value and stored value before commit.
- A per-acre rate produces a whole-unit quantity with the rounding shown.
- Over-sale, over-application and fractional input are refused with a whole-unit suggestion.
- Cash and price fields stay non-negative integers after every posting.
- A seeded year records min, max and every rounding event for audit.
- Quantity chips with a whole/non-negative badge and a tooltip.
- Money row with safe/unsafe badge; "unavailable" is its own state.
- Receipt repeating stored value, unit, rounding line, money delta and day.
- Bounded inputs with minimum, maximum, step and whole-number rule; steppers with 44 px targets and arrow/PageUp support.
- Tabular right-aligned figures, locale decimal separator, icon + word states, and 360 px stacked previews.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`/schema forms; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Units on every quantity | partial | partial | partial | `src/_astro/src/game/format.ts:74-86`; used in `src/_astro/src/components/game/integrity-desk.tsx:96-107` |
| Money from integer cents with a basis | yes | yes | yes | `src/_astro/src/game/format.ts:65-71`; `src/_astro/src/components/game/office-dialog.tsx:317-321` |
| Missing quantity is "Not published", not zero | yes | yes | partial | `src/_astro/src/game/format.ts:57-58,74-86` |
| Numeric inputs with step/min/max | partial | yes | no | `src/_astro/src/components/forms/schema-form.tsx:435-455` |
| Whole-number rule stated to the player | no | no | no | No "whole number" copy; `schema-form.tsx:444` sets `step=1` silently |
| Exact vs stored conversion preview | no | no | no | Generic preview `src/_astro/src/components/game/action-dialog.tsx:484-555`; no stored-value column |
| Rounding remainder named ("rounded down by 12.5 kg") | no | no | no | No rounding line anywhere in `src/_astro/src/game` |
| Rate × acres with rounded whole-unit result | no | no | no | `src/_astro/src/components/game/irrigation-pass-wizard.tsx:207-235` computes an estimate without a stored-value preview |
| Whole/non-negative badge on quantity chips | no | no | no | No badge component; `format.ts` has only a basis tag (`:51-53`) |
| Safe/unsafe badge per money row | no | no | no | `src/_astro/src/components/game/integrity-desk.tsx:502-535` has no safety badge |
| Unavailable money row (not zero) | partial | partial | no | Whole-slice "Not published" (`integrity-desk.tsx:473-476`); no per-row state |
| Receipt with stored value, unit and rounding line | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:596-615` repeats raw detail rows |
| Estimate vs settled labelled | yes | yes | yes | `src/_astro/src/game/format.ts:30-53`; `integrity-desk.tsx:99-107` |
| Whole-number audit with min/max/rounding events | no | no | no | No audit surface; `PROBE_FAMILIES` has no integer member (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Fractional/oversale probe | no | no | no | No labelled safe-integer probe in the "Try it" drawer (`integrity-desk.tsx:1926-1950`) |

## Gaps

- **Bare numbers still reach player surfaces.** `OutcomeBanner` renders raw detail keys and values as tabular rows (`src/_astro/src/components/game/outcome-banner.tsx:596-609`) with `detailLabel` derived from the key (`:229-235`); there is no unit check. `formatBytes` is the only detail formatter that reliably adds a unit (`:210-215`).
- **No exact-vs-stored preview.** The action dialog's preview stage shows changed sections, state digests and cash before/after only when those exact keys are published (`src/_astro/src/components/game/action-dialog.tsx:484-555,1011-1022`). No "exact / rounded / stored" triple exists, and `src/_astro/src/game/settlement-preview.ts` projects net/cents rather than a conversion.
- **No rounding narration.** A grep across `src/_astro/src/game` finds no "round" or remainder copy; the prompt's "rounded down by 12.5 kg" line has no owner. This is the core learning device for the misconception that the displayed decimal is what is stored.
- **The whole-number rule is invisible.** `schema-form.tsx:444` sets `step={type === 'integer' ? 1 : 'any'}` and reads `minimum`/`maximum` (`:445-453`), but no visible "whole units only" text, suggestion or min/max readout accompanies the field.
- **No audit.** The Integrity desk "Try it" drawer has probe families dry-run/replay/alias/phase-lock/batch/gate (`src/_astro/src/game/integrity-plan.ts:347-378`) and cards for NAV/cash/duplicate findings (`integrity-plan.ts:640-684`); none audits stored quantities, so a season cannot show min/max and rounding events.
- **Unavailable is whole-slice, not per-row.** The ledger card says "Not published — this observation carries no ledger slice" (`src/_astro/src/components/game/integrity-desk.tsx:473-476`); there is no money-row state that distinguishes one unpublished field from zero.
- **No safety badges.** `basisTag` (`src/_astro/src/game/format.ts:51-53`) tags settled/measured/estimated/unavailable but not whole/unsafe/non-negative, so the "green badge checks only the display" risk is unmitigated.

## Proposed UX

- **Quantity chips (reuse Inventory / Selected entity):** render value + unit + a whole/non-negative badge with a tooltip ("whole units only, never negative"). Reuse `formatQuantity` so a missing value reads "Not published", never 0.
- **Conversion preview (reuse the action dialog's preview stage):** a "value in / factor / exact / rounded / stored" block with the stored value in bold, a "rounded down by X <unit>" line when not exact, and the money delta. The deal is visible before Review.
- **Rate card (reuse Field / irrigation pass wizard):** rate with per-acre unit, whole-number acres, exact product, rounded product and the remainder in grams; the machine/crew card shows what the machine actually applied.
- **Audit (reuse Integrity desk):** a "Whole numbers" tab with min and max per money/quantity field over the season and rounding events pinned to their day; a labelled "fractional input" probe on a practice snapshot returns a whole-unit suggestion with nothing stored.
- **Money rows:** each row shows field name, amount, unit and a safe/unsafe badge; "unavailable" is its own state with a reason, never `$0`.
- **Receipt:** after commit, keep stored value + unit, the rounding line, money delta and day, and link to the audit row.
- **AI cockpit:** job rows show tool arguments and results with the stored value and unit; no celebration for a routine whole number.

## Data and server needs

- Publish exact and stored values plus the conversion factor and remainder for each convertible quantity; the UI must not recompute rounding.
- Publish a whole-number audit row per field with `min`, `max`, `roundingEvents[]` (day, exact, stored, remainder) and an `unavailable` reason where no value was ever stored.
- Expose each tool schema's `minimum`, `maximum` and `multipleOf`/integer flag so the form can show "whole units only" and safe bounds (`src/_astro/src/components/forms/schema-form.tsx:435-455` already reads min/max).
- Publish a per-money-row availability state, not just a whole-slice "Not published".
- Add a practice-snapshot probe route that submits a fractional value without changing live state.
- Privacy: none; units and ids are non-personal.

## Accessibility

- Units are always spoken and written; no field shows a bare number. Use `formatQuantity` (`src/_astro/src/game/format.ts:74-86`) and `formatMoney` (`:66-71`) consistently, including in receipt detail rows.
- Figures are tabular and right-aligned for money; the decimal separator follows the player's locale. Whole/unsafe state is icon + word, never colour alone.
- Plain words — "whole number", "not negative" — before the term "safe integer"; a tooltip explains the badge once.
- Keyboard path: quantity steppers respond to arrows and PageUp/PageDown for larger steps, the unit chip is focusable, and the audit row opens with Enter.
- Reduced motion: the preview updates without a count-up; sound is opt-in.
- At 360 px the "exact / rounded / stored" preview stacks as labelled lines with no horizontal overflow; steppers are 44 px targets; axe reports no serious/critical violations, and each input's accessible name includes its unit.

## Player mental model and learnability

- **Prerequisites:** the student knows tonnes, kilograms and per-acre rates, and that a scale has a smallest unit.
- **Likely misconception:** the decimal shown on screen is exactly what is stored. The exact-vs-stored preview corrects it; today no such side-by-side exists.
- **First success:** one conversion that lands on a whole unit and shows the same number in inventory.
- **Teaching order:** unit chip → conversion → rate → money → audit.
- **Safe practice:** the fractional probe runs on a practice snapshot; the live farm is never charged for it.

## Usability risks

- **A fraction is silently rounded** — prevention: always show exact and stored; recovery: the audit row for that day.
- **Tonnes and kilograms are mixed up** — prevention: attach a unit to every number; recovery: the conversion preview.
- **A negative pile appears after an over-sale** — prevention: show the published maximum and refuse the sale; recovery: reduce the lot.
- **Trust risk: a green "whole" badge that checks only the display** — prevention: the audit reads stored values; recovery: open the audit row.
- **A missing stored value read as zero** — prevention: "unavailable" is its own row (`src/_astro/src/game/format.ts:57-58`); recovery: the audit shows whether it was ever stored.
- **A disabled Sell with an invisible reason** — prevention: when stock is below the lot, say "only 2,400 kg stored" and offer the maximum; recovery: reduce the lot.
- **An estimate dressed as settled** — prevention: distinct exact and stored labels plus the existing basis tags (`format.ts:30-53`); recovery: the audit reads the stored value.
- **Mobile overflow in the audit chart** — prevention: the chart becomes a labelled list at 360 px.

## Emotional experience and pacing

- **Before:** wary — numbers that look fine can hide a fraction.
- **During:** precise, almost clerical attention to exact and stored values.
- **After:** clean satisfaction when the stored value is exactly the rounded value shown.
- **Peak and ending:** the peak is the first rounding that reconciles; the ending is an audit with no unsafe field. Keep the conversion form at level 1; celebrate neither routine integers nor audits.

## Juice and feedback moments

- **Conversion lands whole** (level 1): the stored value settles with a check; reduced motion: instant; sound: none.
- **Rounding occurred** (level 2): an amber note holds exact and stored values; reduced motion: static note; sound: one low note, opt-in.
- **Season audit clean** (level 3 — rare, earned, end-of-season): the audit stamps a whole-number line for every field; reduced motion: static stamp; sound: quiet completion, opt-in.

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

- Money and quantity representation, rounding and unit-conversion helpers are engine authority (`src/farmbench`); the UI displays exact and stored values only when the engine publishes both.
- Inventory caps and application limits are engine-owned; the UI shows the refusal rather than inventing a maximum.
- The audit, per-row availability state and probe route need server publication; until then the UI keeps honest not-published labels (`src/_astro/src/game/format.ts:57-58`).
- If a conversion factor is not published, the preview shows "unavailable" instead of an approximate factor.
