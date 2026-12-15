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

- **Control specificity:** the amount is a slider bounded by the pass's deliverable millimetres with the unit beside it and the binding limit named under the track; zone factors are bounded number inputs per zone (min/max from the cap, unitless factor shown with the resulting mm), and the total is shown capped rather than silently truncated.
- **Picker over id:** the right being renewed and the pivot being serviced are chosen from the farm's own rights and machines by their labels, not typed in.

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
- **In-dialog receipt:** the pass ends on a receipt stage - mm, litres, kWh, cents, per-zone applied and field water after - with `Irrigate again` or `Done`; the receipt repeats the preview's numbers with a settled label.
- **Deal visible before commitment:** the confirm button states the deal (`14 mm - 52,400 L - 88 kWh - 1,102¢ - right 11.2 ML left after`) so the machine, right and field costs are read as one line.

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
- Full keyboard path: Tab walks the three check cards in order, then the slider (arrows adjust), the zone table, and Confirm; each check card's `Service` / `Renew` is a reachable button; Escape closes back to the field card with focus restored.
- At 360 px the three check cards and the zone table stack into one column with no horizontal overflow; the slider thumb and Confirm keep 44 px targets; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be watered by machine and that water is limited by a right.
- **Likely misconception:** a green field check means the pass will succeed. All three checks - machine, right and field - must pass, and the dialog shows which one is red.
- **First success:** complete a guided pass with a healthy pivot, a fresh right and a moist field, then read the receipt with litres, kWh and cents.
- **Teaching order:** the three check cards, the amount slider, zone factors, the read-only budget strip, then a failed pass and its recovery.
- **Safe practice:** the first pass is small and the field is moist, so the student cannot overdraw the right or waste energy.

## Usability risks

- **Trying to edit the budget strip** - prevention: it is read-only text with a lock icon and no input affordance; recovery: the tooltip explains where the right is renewed.
- **Confirming with a zone total capped silently** - prevention: the preview shows the capped total and which zones were reduced; recovery: adjust the factors before confirming.
- **Retrying a failed pass without fixing the blocker** - prevention: the failed-pass card names the exact blocker and confirm stays disabled; recovery: one button per blocker (`Service pivot`, `Renew right`, `Wait`, `Repair burst`).
- **Reading the receipt as an estimate** - prevention: the receipt repeats the preview numbers with a settled label; recovery: the journal link holds the same values.
- **A red check card with an invisible reason** - prevention: each blocked card says why in a sentence and keeps its action button (`Service pivot`, `Renew right`, `Wait`) enabled only when that action can help; recovery: the failed-pass card repeats the blocker and one button per fix.
- **A missing soil or right reading read as fine** - prevention: an unavailable value shows "not measured" on its card and turns it amber rather than green; recovery: `Inspect pivot` or renewing the right refreshes it.

## Emotional experience and pacing

- **Before:** quiet competence when the three checks are green.
- **During:** focus on amount and zones, with a small sting when one check turns red.
- **After:** satisfaction at a settled receipt with no waste, and clarity when a pass is refused.
- **Peak and ending:** confirming a pass with all three lights green is the peak; the receipt is the ending. Remove the feeling of losing water to a broken pivot.

## Juice and feedback moments

- **Three checks turn green** (level 1): each card settles with its value, one after another; reduced motion: all cards update at once; sound: none.
- **Pass receipt** (level 2): litres, kWh and cents count to their settled values while the field water bar rises; reduced motion: final values with a highlight; sound: sprinkler patter, opt-in.
- **Failed pass** (level 1): the red card expands with the reason and the next action; reduced motion: same; sound: none.

## Open questions

- Is the three-card stack read top-to-bottom as a checklist, or do students treat the red card as the only thing that matters?
- Should zone factors be visible on the first pass, or withheld until the first multi-zone field?
- Is a lost stand after dispatch understandable as rare and documented, or does it feel unfair even with the replant offer?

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
- [ ] No raw tool name, JSON or pivot/right id appears on a player surface; the budget strip shows human labels and raw ids live only in hover titles.
- [ ] The amount and zone factors are bounded, unit-labelled and defaulted; a test names that a capped zone total is stated, not silently truncated.
- [ ] The pass ends on a receipt stage with the settled numbers and per-zone applied; the deal line is on the confirm button.
- [ ] Each blocked check card states its reason in text and offers its enabling action; a test names the broken-pivot case.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules.
- Pivot uniformity, zone factor caps and settlement math are engine calibration.
- Soil-water response and crop yield effects are engine models.
- The budget view's data is engine state; the UI only presents it read-only.
