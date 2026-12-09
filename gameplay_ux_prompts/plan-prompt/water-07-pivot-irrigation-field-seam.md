# Pivot, water right and field seam - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The satisfying moment of irrigation is when everything lines up: the pivot is healthy and even, the permit has litres left, and the soil is ready to drink. This screen is that moment - three lights turning green together before a pass, and a clear story when one of them is red.

## Goals

- Show a single irrigation pass as the meeting of three things: the machine, the water right and the field.
- Prevent silent waste: a broken pivot, an expired right or a saturated field must block the pass with a reason.
- Make the field's water budget a read-only truth: limit, used and last event, never editable here.
- Apply zone factors once and show the per-zone result in the receipt.
- Recover from a failed pass: the failure stays visible and the next valid action is offered.

## Where it appears

- **Guided Farm:** the `Irrigate` action on a field opens the pass dialog; a `Pivot` chip on the field card; a failed-pass card in the inbox.
- **Manual:** `More Tools` -> `Water` -> `irrigate_field`, `schedule_irrigation`, `inspect_pivot`, `set_variable_irrigation`; field detail with the budget strip.
- **AI cockpit:** an `Irrigation pass` view with the three check cards, the settlement and any refusal.

## Core loop

1. **Open** the pass dialog from a field that shows its pivot, right and soil water.
2. **Read** the three check cards: Machine, Water right, Field - each green with a value or red with a reason.
3. **Adjust** amount, source or zones while the preview updates live.
4. **Confirm** and watch the receipt: litres, kWh, cents, per-zone applied, and the field water after.
5. **Recover** if it failed: the card explains the blocker and offers the enabling action (service pivot, renew right, wait, repair burst).

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Start an irrigation pass | Field card `Irrigate` | Field, mm, source | Opens the pass dialog |
| Service pivot | Machine check card | Pivot, crew | Restores pivot condition |
| Inspect pivot | Machine check card | Pivot | Shows uniformity and clog risk |
| Renew right | Water right check card | Right, years | Extends the right |
| Set zone factors | Zone panel | Zones, factors | Saves per-zone application |
| Confirm pass | Dialog | - | Applies water, consumes right, posts energy |
| Replant field | Failed-pass card | Field, seed | Replaces a failed stand |

## Screens and panels

- **Pass dialog:** header with field and crop stage; three check cards stacked:
  - `Machine`: pivot id, condition, uniformity grade, `Service` and `Inspect`.
  - `Water right`: id, source, remaining ML, expiry, `Renew`.
  - `Field`: soil water band, saturated/wilting note, drainage state.
- **Amount and zones:** a slider and a zone table (`Zone`, `acres`, `factor`, `mm`, `litres`) with the capped total shown.
- **Preview block:** mm, litres, kWh, cents, field water after, and the binding limit.
- **Budget strip:** `Limit 25 ML | Used 12.4 ML | Last pass day 148` in read-only text with a lock icon.
- **Receipt:** the settled numbers, per-zone applied, and the journal link.
- **Failed-pass card:** the exact blocker, the state left behind, and buttons `Service pivot`, `Renew right`, `Wait`, `Repair burst`, `Replant field`.
- **Empty state:** "This field has no pivot yet. Build one in the Shop to irrigate by machine."

## Feedback and consequences

- **Before commitment:** all three check cards must be readable, plus mm, litres, kWh, cents and the per-zone table.
- **After commitment:** receipt with the same numbers, the field water bar changed, the right's remaining ML reduced, and the power cost posted once.
- **On failure:** no water, no energy, no right consumed; a persistent card with the reason and next step.
- **Warnings:** uniformity below 85%, right expiring, annual limit nearly used, saturated, below wilting, burst active, zone factors capped.
- **Never hide:** which of the three checks is blocking, or that the budget strip cannot be edited here.

## Progression and unlocks

- **New player:** the first pass is guided with a healthy pivot, a fresh right and a moist field.
- **Mid game:** pivot service, zone factors, and the first failed pass with recovery.
- **Later:** variable rate across zones, multiple pivots, and mastery badges ("Every pass settled once", "No pass wasted on a broken pivot").

## Failure and recovery

- `The pivot is broken - a broken machine cannot apply water.` -> `Service pivot`.
- `No water right for this field.` -> `Buy a right`.
- `The annual limit is used up.` -> `Switch source` or `Wait`.
- `The field is saturated - the pass would run off.` -> `Wait` or `Check drainage`.
- `The soil is below wilting point - split the pass.` -> `Apply a smaller pass`.
- `A burst pipe is active.` -> `Repair burst pipe`.
- `The pass failed after dispatch - the stand is lost.` -> `Replant field`.
- Every failure is non-destructive except the documented lost stand, which is stated plainly and offered a replant.

## Workers and automation

- The pass is a work order: the crew panel shows the pivot operator, hours and any certification.
- The irrigation controller can run passes; its decisions are logged and every pass still shows a receipt.
- AI mode: the cockpit highlights the check the model missed when a pass is refused.

## Accessibility and comfort

- Keyboard path through the three check cards, the slider and the confirm button; the check cards announce `pass` or `blocked` as text.
- Traffic-light states always include a word and an icon.
- Zone tables are real tables with headers; numbers use units and tabular figures.
- Reduced motion: no sprinkler animation; the receipt appears at once.
- Plain language for "uniformity", "wilting point" and "zone factor".

## Acceptance criteria

- [ ] A student can complete a pass from the field card without reading JSON or a tool name.
- [ ] The three checks (machine, right, field) are visible in one dialog.
- [ ] A broken pivot cannot apply water, and the block names the pivot.
- [ ] A saturated or below-wilting field is refused with a next action.
- [ ] The budget strip is clearly read-only.
- [ ] Per-zone factors are shown in the preview and the receipt and applied once.
- [ ] A failed pass leaves a persistent card with the recovery action.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] A refused pass changes nothing.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules.
- Pivot uniformity, zone factor caps and settlement math are engine calibration.
- Soil-water response and crop yield effects are engine models.
- The budget view's data is engine state; the UI only presents it read-only.
