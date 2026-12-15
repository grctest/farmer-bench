# Pivot, water right and field seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Irrigation pass wizard already stacks Machine, Water right, Field and Water service readouts with the engine's first refusal and a settled season receipt, but the three checks are prose lines rather than pass/blocked cards with values, the budget strip is not framed read-only, zone factors are tool-only, and a refused pass leaves no persistent recovery card.

## What the prompt asks for

- One pass dialog that reads as the meeting of three things: the machine, the water right and the field.
- Silent waste prevented: a broken pivot, an expired right or a saturated field blocks the pass and names the reason.
- The field water budget as read-only truth (limit, used, last event), never editable in the dialog.
- Zone factors applied once and shown per zone in the preview and the receipt.
- A failed pass that stays visible with one recovery action per blocker (service, renew, wait, repair burst, replant).
- A pass dialog with three check cards, an amount slider, a zone table, a preview block, a budget strip and a receipt stage.
- A pivot chip on the field card, an inbox failed-pass card and a pivot-specific empty state.
- Passes as work orders with a pivot operator; a controller whose decisions are logged and still receipted.
- Accessibility: keyboard path, pass/blocked announced as text, real zone tables, units, reduced motion, plain language for uniformity, wilting point and zone factor.
- An AI cockpit view of the three checks, the settlement and any refusal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Three checks visible in one dialog | partial | partial | no | `Machine`, `Water right`, `Field` are three `PreviewPanel` lines in one list (`irrigation-pass-wizard.tsx:320-338`); status is a tone plus prose, never the word `pass` or `blocked` |
| Machine check with pivot identity, condition, uniformity, service and inspect | partial | partial | no | Machine line is derived from action availability (`225-241`); a uniformity gauge sits in the amount step (`817-825`); service is `manage_water_ops action:pivot` (`water-operations.ts:632-696`, registry `water-operations.ts:217`) but is not offered from the check |
| Water-right check with id, source, remaining ML, expiry and renew | partial | partial | no | `rightText` shows only ML left (`197-201`, `242-252`); the right id is the `sourceId` inside the Water service line (`335`), expiry is published (`water-plan.ts:1013`) and the Water desk shows it with `Renew` (`water-desk.tsx:913-997`) but the wizard does not |
| Field check with soil band, saturated/wilting note and drainage | partial | partial | no | `fieldOk` is only `trafficable !== false` (`230-231`, `247-252`); `SOIL_SATURATED` and `BELOW_WILTING_POINT` appear only if the engine's 1 mm probe returns them (`water-rights.ts:689-721`; probe `observe-alerts.ts:3829-3840`) |
| Amount slider bounded by deliverable mm with the binding limit named | partial | partial | no | Range is hard-coded 0-100 with a number input (`601-627`); the stage window is shown (`724-753`); no binding limit under the track |
| Zone factors bounded per zone with a capped total | no | partial | no | Zone table lists acres, share and litres at mm (`629-691`) with no factor column; factors are set only by `set_variable_irrigation` (`crop-animal-expansion.ts:252-292`), bounded 0.5-1.5 for six zones (`variable-irrigation.ts:136-172`) |
| Preview block: mm, litres, kWh, cents, field water after, binding limit | partial | partial | no | Volume, energy and cost estimates with a "needs ..." fallback (`388-417`); no field-water-after and no binding limit, only the engine gate code (`369-377`) |
| Read-only budget strip | partial | partial | no | `Limit / Used / Last pass day` plus a gauge (`288-318`); no lock icon and no sentence saying renewal happens in the Water desk (that sentence exists at `water-desk.tsx:991-997`) |
| Per-pass settled receipt with per-zone applied and journal link | partial | partial | no | The "Settled receipt" is season-to-date from `waterBudget.irrigation` (`423-461`; projection `observe-alerts.ts:3746-3784`), with zone soil water (`449-460`); no per-pass receipt, no per-zone applied, no journal link |
| Failed pass keeps the blocker and offers one action per fix | partial | partial | no | Wizard alert with one enabling button (`479-511`); after closing, the generic banner offers a single `Open <tool>` (`outcome-banner.tsx:551-560`); no persistent card |
| Replant after a lost stand | partial | partial | no | `Replant recommended` and `Replant this field` live on the stand card (`field-stand-card.tsx:463-466`, `595-606`), not on the failed pass |
| Pivot chip on the field card | no | no | no | Field risk chips cover weed, carryover, wildlife, soil water, water stage and water gate (`crop-plan.ts:289-427`) but not pivot uniformity; chips are non-interactive spans with a title (`crop-desk.tsx:190-230`) |
| Pivot-specific empty state | partial | partial | no | "No fields yet." (`irrigation-pass-wizard.tsx:550-552`); no "no pivot yet" state |
| AI view of checks, settlement and refusal | no | no | partial | `irrigate_field` maps to the water domain (`decision-trace.ts:10`, `65-67`); the trace shows counts, errors and a summary only (`173-248`, `287-295`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The three checks are text lines inside a shared preview, not cards that settle one after another. A green tone is the only "pass", and an unavailable check reads `unknown`, never `blocked` (`irrigation-pass-wizard.tsx:233-252`), so the traffic-light state is carried by colour and prose.
- The machine check is a proxy: it asks whether any irrigation action is available, not whether this field's pivot is healthy. The pivot's condition, clog state and uniformity factor are already published in `waterService` (`water-plan.ts:939-946`, `1008-1011`) and only a raw-record regex feeds the gauge (`irrigation-pass-wizard.tsx:135`, `817-825`).
- The water-right check hides the right's expiry even though `expiresYearIndex` is published (`water-plan.ts:1013`) and the Water desk renders it with an expiry badge (`water-desk.tsx:111-134`, `931-934`). No `Renew` is offered from the pass.
- The field check is a trafficability boolean. Saturation and wilting point are engine gates (`water-rights.ts:689-721`) but the probe's `data` (waterMm, fieldCapacityMm, wiltingPointMm) is not projected, so a blocked card cannot quote the numbers.
- The amount slider is bounded by a literal 100, not the pass's deliverable depth; `remainingRightMm` and `capacityMm` are returned on a successful feasibility check (`water-rights.ts:770-778`) but never published, and the well-capacity refusal already carries a `suggestedMm` (`753-767`) that the wizard discards.
- Zone factors cannot be set or seen in the dialog. The engine settles per-zone `appliedMm`, `effectiveMm`, `factor`, acres and soil water (`variable-irrigation.ts:101-120`), but neither the settlement nor the configured factors are projected into the pass (table at `irrigation-pass-wizard.tsx:629-691`).
- The budget strip is an unstyled readout in the preview footer; it has no lock affordance and no "renewed in the Water desk" line, and `capacityStatus` sums every ML-numbered record key it can find (`water-plan.ts:180-233`) rather than the field's own right.
- The "Settled receipt" shows the crop-year aggregate, so a student can read last month's totals as the result of this pass. There is no per-pass receipt, no per-zone applied and no link to the journal entry.
- A failed pass leaves no persistent card. The wizard's alert disappears with the wizard, and the outcome banner collapses the failure to one generic tool button (`outcome-banner.tsx:551-560`) that does not pre-bind the field.
- The lost-stand path is disconnected: the replant recommendation lives on the stand card, not on the failed pass (`field-stand-card.tsx:595-606`).
- The field card has no pivot chip and its risk chips are inert spans, so a pivot problem is only discoverable inside the Water desk.
- The AI cockpit shows neither which check blocked a pass nor the mm, litres, kWh and cents it settled; `recentErroredDecisions` lists only the tool and error code (`decision-trace.ts:261-284`).

## Proposed UX

- **Pass dialog header:** field, crop and stage, and one summary line - "3 checks - 2 pass, 1 blocked: water right expired". The dialog stays one shell: field step, amount step, review step, then a receipt stage (`ActionWizard` already has the stage concept at `game-flows.tsx:222-340`).
- **Three check cards, stacked and collapsed to one line each:**
  - `Machine` - pivot name, condition %, uniformity with a word (`good` / `uneven` / `clog risk`), `Inspect` and `Service` (with the service price).
  - `Water right` - right name, source icon, remaining ML, expiry ("expires this year"), `Renew`.
  - `Field` - soil water `34 / 120 mm`, a saturated or below-wilting note with the number, drainage state.
  - Each card ends in a text status (`pass` / `blocked`) plus a one-sentence reason; expanding a blocked card shows the engine's own sentence from `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3314-3331`).
- **Amount and zones:** the slider's max is the smallest of remaining right mm and well capacity mm, with the binding limit named under the track ("limited by the water right: 9.4 mm left"). The zone table gains `Factor` (bounded number input, 0.5-1.5, unitless) and `Effective mm`, with a capped total row that says which zones were reduced.
- **Preview block:** mm, litres, kWh, cents, field water after, and the binding limit with its after value; the same definition list the receipt repeats.
- **Budget strip:** pinned above the footer, `Limit 25 ML | Used 12.4 ML | Last pass day 148`, a lock icon and "Renewed in the Water desk". It never becomes an input.
- **Receipt stage:** repeats the preview with a `settled` label, per-zone applied mm, the right after, the field water after, and `View in journal`; `Irrigate again` or `Done`.
- **Failed-pass card:** the exact blocker, the state left behind and one button per fix (`Service pivot`, `Renew right`, `Wait`, `Repair burst`, `Replant field`), staying in the inbox until resolved.
- **Field card:** a `Pivot 84%` chip beside the soil-water chip; clicking opens the pass dialog with that field chosen.
- **Empty state:** "This field has no pivot yet. Build one in the Shop to irrigate by machine."
- **Primary flow:** field card `Irrigate` -> checks -> amount and zones -> preview -> confirm -> receipt, or -> failed-pass card -> fix -> retry.

## Data and server needs

- Extend `FieldWaterServiceObservation` (`observe.ts:1005-1038`) with the right's remaining ML, its display name, pivot condition and last-service day; the engine already resolves the right and well (`observe-alerts.ts:3800-3815`).
- Publish the feasibility success values (`remainingRightMm`, `capacityMm`, `effectiveMm`) from `checkIrrigationFeasibility` (`water-rights.ts:770-778`) so the slider can be bounded and the binding limit named.
- Publish the last pass as a receipt row: day, mm, volume, energy, cost, wasted mm and per-zone applied. The event already carries day, volume, energy and cost (`observe-alerts.ts:3746-3784`); per-zone settlement exists in `variable-irrigation.ts:101-120` but is not projected.
- Publish configured zone factors and the cap so the zone table can render factor and effective mm without the tool round-trip (`crop-animal-expansion.ts:252-292`).
- Project the probe's rejection `data` (waterMm, fieldCapacityMm, wiltingPointMm, remainingMm) into the service block instead of only the code and sentence (`observe-alerts.ts:3829-3880`).
- Add a typed `water` desk block in `DeskViews` (`protocol.ts:2385`) for per-field checks and the budget, so the strip does not scan unrelated records.
- Keep `irrigate_field`'s own refusals as the settlement authority; the UI previews, it never settles.

## Accessibility

- Keyboard path: field list -> three check cards in order -> each card's action -> slider (arrows) -> zone table -> review -> confirm; `ActionWizard` is a plain section, so there is no Escape handler or focus return to the field card (`game-flows.tsx:252-330`).
- Each check card announces `pass` or `blocked` as text, not only a tone; the summary line is `aria-live="polite"`.
- The zone table keeps real headers and tabular figures (`irrigation-pass-wizard.tsx:638-683`); the factor inputs carry an accessible name with the zone.
- Every number carries a unit (mm, L, kWh, ¢, ML); estimates stay labelled `estimate` and the receipt `settled`.
- Plain-language glosses for "uniformity", "wilting point" and "zone factor" - `glossary.ts` has none of the three today (only `Pump` at `518` and `Leaching` at `737`).
- Reduced motion: no sprinkler motion; the receipt appears at once.
- At 360 px the checks and zone table stack in one column, the slider and confirm keep 44 px targets, and the dialog has no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be watered by machine and that water is limited by a right.
- **Likely misconception:** a green field check means the pass will succeed. All three checks must pass, and the dialog must show which one is red.
- **First success:** a guided pass with a healthy pivot, a fresh right and a moist field, ending on a receipt with litres, kWh and cents.
- **Teaching order:** the three check cards, the amount slider, zone factors, the read-only budget, then one failed pass and its recovery.
- **Safe practice:** the first pass is 12 mm on a moist field with a fresh right, so it cannot overdraw the right or waste much energy (`irrigation-pass-wizard.tsx:121`).

## Usability risks

- **Trying to edit the budget strip** - prevention: read-only text with a lock icon and no input affordance; recovery: the line says renewal happens in the Water desk.
- **Confirming with a silently capped zone total** - prevention: the capped total names the reduced zones; recovery: adjust factors before confirming.
- **Retrying a failed pass without fixing the blocker** - prevention: the failed-pass card names the blocker and confirm stays disabled while the gate code is active (`waterBlocked`, `irrigation-pass-wizard.tsx:134`, `530-532`); recovery: one button per blocker.
- **Reading the season receipt as this pass's result** - prevention: the receipt stage repeats the pass numbers with a settled label; recovery: the journal link holds the same values.
- **Reading a missing value as fine** - prevention: an unpublished uniformity, right or soil reading shows `not measured` and an amber card, never green; recovery: `Inspect` or `Renew` refreshes it.

## Emotional experience and pacing

- **Before:** quiet competence when the three checks are green.
- **During:** focus on amount and zones, with a small sting when one card turns red.
- **After:** satisfaction at a settled receipt with no waste; clarity when a pass is refused.
- **Peak and ending:** confirming with all three lights green is the peak; the receipt is the ending. Remove the feeling of losing water to a broken pivot.

## Juice and feedback moments

- **Three checks settle** (level 1): each card updates with its value in order; reduced motion: all at once; sound: none.
- **Pass receipt** (level 2): litres, kWh and cents count to their settled values while the field water bar rises; reduced motion: final values with a highlight; sound: sprinkler patter, opt-in.
- **Failed pass** (level 1): the red card expands with the reason and the next action; reduced motion: same; sound: none.

## Open questions

- Is the three-card stack read top-to-bottom as a checklist, or do students treat the red card as the only thing that matters?
- Should zone factors appear on the first pass, or be withheld until the first multi-zone field?
- Is a lost stand after dispatch understandable as rare and documented, or does it feel unfair even with the replant offer?

## Acceptance criteria

- [ ] A student can complete a pass from the field card without reading JSON or a tool name.
- [ ] The three checks are visible in one dialog, each with a text `pass` / `blocked` status and a reason.
- [ ] A broken pivot cannot apply water and the block names the pivot, with `Service` and `Inspect` offered.
- [ ] A saturated or below-wilting field is refused with its numbers and a next action.
- [ ] The budget strip is clearly read-only and says where the right is renewed.
- [ ] The amount slider is bounded by the deliverable depth and names the binding limit; a test names the capped case.
- [ ] Per-zone factors are shown in the preview and the receipt and applied once.
- [ ] A failed pass leaves a persistent card with one recovery action per blocker.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] A refused pass changes nothing.
- [ ] No raw pivot or right id is the only label on a player surface; ids live in hover titles.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules (`water-rights.ts:643-779`).
- Pivot uniformity, zone factor caps and settlement math are engine calibration (`water-rights.ts:902-925`; `variable-irrigation.ts:101-120`).
- Soil-water response and crop yield effects are engine models.
- The budget view's data is engine state; the UI only presents it read-only.
