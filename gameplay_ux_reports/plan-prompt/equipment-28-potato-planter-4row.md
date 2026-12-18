# Potato planter (4-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-28-potato-planter-4row.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a notable trust finding. The catalog machine matches the prompt exactly (150 hp, 3 m, 3 ac/h, potato-only, 28-day lead, $26,000 / $13,650 / $585 per month), the shop shows labelled prices and delivery, the equipment dossier shows condition/hours/service/calibration and a delivery window, and `plant` is a guided verb (`action-catalog.ts:159-167`). But the planting dialog does not expose seed/N requirements, a stand estimate or the cost waterfall; and the guided form already carries a `populationFactor` argument (`action-fields.ts:320-322`) that could silently become the "corn-style germination fudge" the prompt forbids unless it is explicitly bounded and explained.

## What the prompt asks for

- Shop card with 4-row badge, 3 m width, "Potato only" chip, 150 hp, 3 ac/h, three labelled prices and a 28-day delivery pill; "What can it plant?" expander.
- Delivery tracker in Holdings with ordered day → arrives day → "ready to plant" and an amber post-window warning.
- Machine detail panel: condition gauge, hours, hours-to-service, calibration meter, attachment, operator, last field and a "next best action" line.
- Planting dialog: field summary (acres, soil temperature, seedbed, stone class, frost risk), seed requirement, N recommendation, expected population, pass time and cost preview; Confirm disabled until seed/tractor/operator valid.
- Calibration pairs seed-size select with a target-population stepper bounded to what the planter holds; Configure greys tractors under 150 hp with "Needs 150 hp" beside them.
- Seed defaults to acres × 2,200 lb/ac, N to acres × 200 lb/ac, whole lb with unit chip and editable override; arrival date read-only, derived from the lead.
- Live pass card with acres, hopper level, stand estimate and a stop control at the last boundary; journal entry with seed, acres, population %, fuel, hours, wear and cash.
- Warnings: cold soil, frost, crusting, mud (wear ×2.5), frozen ground (×1.6), forced pass (×1.5), calibration overdue banner; no hidden germination fudge.
- Service, repair, lay-up ($85), sale/auction from machine detail; in-dialog receipt with "Plant another field" / "Service the planter"; AI cockpit can replay the chain.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with three prices + 28-day lead | yes | yes | no | `shop-dialog.tsx:139-179,455-541`; `equipment.json:837-862` |
| Potato-only crop scope enforced + explained | partial | partial | no | `shop-dialog.tsx:180-184` raw scope; `language.ts:523` `CROP_SCOPE_MISMATCH` |
| Delivery tracker ordered → arrives → ready | partial | partial | no | `equipment-desk.tsx:1578-1607` `DateWindow`; `machine-dossier.ts:1338` `rollingWindow` |
| Post-window amber warning + next window | no | partial | no | No harvest/planting window overlay in `field-pass-planner.tsx` |
| Machine detail condition/hours/service/calibration | yes | yes | partial | `equipment-desk.tsx:1419-1748` dossier, service, calibration |
| Tractor picker greys <150 hp with reason | partial | partial | no | `equipment-desk.tsx:1486-1525` `powerCheck`; reason via `title` pattern |
| Field/planter/tractor/operator pickers | partial | yes | no | `action-catalog.ts:159-167`; `action-fields.ts:135-160` entity families |
| Seed 2,200 lb/ac + N 200 lb/ac defaults | no | partial | no | No seed/N prefill in `action-fields.ts:320-322`; `order-input` at `action-catalog.ts:660-669` |
| Seed-size / population calibration stepper | no | partial | no | `equipment-desk.tsx:1656-1748` calibration row only; no seed-size select |
| Stand estimate without hidden germination fudge | no | partial | no | `populationFactor` optional arg at `action-fields.ts:321` |
| Planting dialog cost + cash-after preview | no | partial | no | `action-dialog.tsx:506-541` generic preview |
| Live pass card + stop at boundary | no | no | no | No pass-card component in `components/game/` |
| Calibration overdue banner with stand loss | partial | partial | no | `equipment-desk.tsx:1690-1706` overdue badge; `language.ts:470-473` advisory |
| Service/repair/lay-up/sale from detail | yes | yes | no | `equipment-desk.tsx:1077-1119,1750-1783`; `machine-care-wizard.tsx:14-54` |
| No raw ids in shop/dialog/journal | partial | partial | partial | `equipment-desk.tsx:1338,1348-1352`; `machine-plan.ts:49` |
| AI cockpit replays order → plant → lay-up → sell | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- No planting dialog. The guided `plant` action (`action-catalog.ts:159-167`) has `extraInputs: ['machine_id','operator']` and the optional population/depth fields (`action-fields.ts:320-322`); there is no field summary, seed/N requirement, stand estimate, pass time or cost block.
- Seed and N defaults are missing: the order-input action prefills only `quantity: 1` (`action-catalog.ts:668-669`), not acres × 2,200 lb/ac or acres × 200 lb/ac. The prompt's bounded whole-lb steppers with unit chips do not exist.
- The `populationFactor` argument (`action-fields.ts:321`) is exposed as an optional generic field with no label tying it to a real stand loss. This is the exact "hidden germination fudge" risk; it must be bounded, labelled and reconciled in the journal or withheld.
- Calibration has no seed-size select or target-population stepper; the dossier shows a generic interval/overdue row (`equipment-desk.tsx:1656-1748`) and `language.ts:470-473` says calibration is advisory for some jobs.
- No live pass card with hopper level, acres progress and a stop control; the action dialog jumps from preview to receipt (`action-dialog.tsx:480-505`).
- The delivery window (`equipment-desk.tsx:1578-1607`) shows ordered/available days but does not compare arrival to the potato planting window or offer hire.
- Refusals are generic codes (`language.ts:810` `NO_OPERATOR`, `482-483` `COLD_START_REFUSED`, `523` `CROP_SCOPE_MISMATCH`) shown after the fact, not a named precondition list above a disabled Confirm.
- Raw machine ids remain in the asset card, care wizard and machine plan (`equipment-desk.tsx:1338`, `machine-care-wizard.tsx:116`, `machine-plan.ts:49`).

## Proposed UX

- **Shop + delivery:** keep the labelled price table (`shop-dialog.tsx:455-541`) and add a `3 ac/h · potato only · 150 hp` line; reuse `DateWindow` (`equipment-desk.tsx:1578-1607`) for ordered → arrives → ready with an amber "arrives after window" note and a "Hire the planting done" fallback.
- **Machine panel:** reuse the equipment-desk dossier (`equipment-desk.tsx:1419-1900`) and add a "next best action" line from `machinePlan` warnings (`machine-plan.ts:79-112`), using human names rather than the raw id at line 49.
- **Planting dialog:** field summary first (acres, soil temperature, seedbed, stone class, frost risk), then a seed stepper defaulted to acres × 2,200 lb/ac and an N recommendation of 200 lb/ac, both whole-lb with unit chips and editable overrides; tractor picker greys <150 hp with "Needs 150 hp" written beside the row; operator picker shows skill as words.
- **Stand honesty:** if `populationFactor` is exposed, label it as the engine's real loss input and show "projected stand = population − named losses" with the source; otherwise keep it out of the guided form. Never apply a hidden germination factor.
- **Calibration:** pair a seed-size select with a target-population stepper bounded to the 4-row planter, and make the overdue banner name the estimated stand loss with one-click Calibrate.
- **Pass + receipt:** a pass card with acres progress, hopper level, stand estimate and a stop control that respects the boundary; the receipt (`action-dialog.tsx:1043-1134`) repeats field, acres, seed, population, fuel, hours, wear and cash with "Plant another field" / "Service the planter".
- **Manual / AI cockpit:** Manual keeps the same bounded fields on `plant_field` (`action-fields.ts:14-31`); the AI cockpit shows the order → arrive → attach → calibrate → plant → service → lay-up chain as level-0/1 tool chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project a planting-window start/end and the order arrival date together so "arrives after window" can be shown (`equipment-desk.tsx:1578-1607` has arrival only).
- Project seed requirement (2,200 lb/ac) and N recommendation (200 lb/ac) for the field, or state them not published; no such fields exist in `field-ops-plan.ts`.
- Project a stand estimate and the named losses that compose it; the engine's emergence modelling is read-only context.
- Clarify `populationFactor` (`action-fields.ts:321`): if it is a genuine engine input, bound and label it; if it is a silent factor, remove it from the guided form.
- `MachineView` publishes attachment, hours, calibration and lead time (`protocol.ts:3449-3504`); the frontend must render them with human labels, not ids.
- Custom-hire availability for potato planting is a catalog/contractor question (`action-catalog.ts:755-763`); show an honest unavailable state.

## Accessibility

- Keyboard: full path Shop → machine → Configure → plant; focus trapped and restored (`action-dialog.tsx:166`).
- Condition, calibration and population use colour + text/icon; numbers tabular with explicit units (ac, lb, L, h, %).
- Warnings are readable text, not colour alone; reduced motion makes pass progress discrete (`styles/global.css:216-217,263`).
- Screen-reader labels for condition gauge, calibration meter and hopper; names match visible content.
- 360 px: shop card, machine detail and planting dialog stack in one column with no horizontal overflow; 44 px targets on steppers, stop control and machine cards; axe clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has a potato field or contract, knows a planter needs a tractor and seed, and can read Holdings.
- **Likely misconception:** ordering when the window opens is early enough; the 28-day lead means ordering a month before. A second misconception is that a stand percentage is a fixed germination roll.
- **First success:** order in time, attach to a 150 hp tractor, calibrate, plant one field and read the journal numbers against it.
- **Teaching order:** order timing → attach/configure → calibration → seed and N → planting dialog → journal → service/lay-up.
- **Safe practice:** a refused planting changes nothing; the mud/frost "force pass" choice is explicit with its wear multiplier.

## Usability risks

- **Reading three price figures as one number** - prevention: distinct labels and cash-after rows (`shop-dialog.tsx:455-541`); recovery: compare-with-hire quote.
- **Trust risk — population factor hidden** - prevention: label and bound `populationFactor` or remove it; show projected stand = population − named losses; recovery: journal breaks out the losses.
- **Planting after the window** - prevention: delivery tracker warns in amber against the window; recovery: hire or next window.
- **Overdue calibration** - prevention: banner with estimated stand loss and one-click Calibrate; recovery: journal shows population error.
- **Disabled Confirm with no reason** - prevention: named precondition lines above the button (model: `lime-card.tsx:302-309`); recovery: each line carries its fix.
- **Estimating pass from 3 ac/h under mud/frost** - prevention: label pass time estimate and show the active wear multiplier; recovery: journal reconciles estimated vs actual hours.

## Emotional experience and pacing

- **Before:** anticipation and planning pressure - order early enough.
- **During:** precise setup and an absorbed pass.
- **After:** satisfaction reading a clean journal entry; honest explanation if the stand is short.
- **Peak and ending:** the planter arriving and the first pass are the peak; the journal review is the ending. Remove the confusion of numbers that do not reconcile.

## Juice and feedback moments

- **Delivery arrives** (level 2): tracker flips from countdown to "ready to plant"; reduced motion: instant; sound: opt-in chime.
- **Planting pass** (level 2): progress bar and hopper drain; reduced motion: discrete updates; sound: opt-in planter rhythm.
- **Calibration meter** (level 1): OK/due/overdue with population-error preview; reduced motion: same; sound: none.
- **Journal entry** (level 2): delta chips settle; reduced motion: final chips; sound: none.

## Open questions

- Does the 28-day lead teach planning or merely frustrate students who did not know?
- Is the calibration meter understandable as a cause of population error without a lesson?
- When should the game recommend hiring versus owning for a small potato acreage?

## Acceptance criteria

- [ ] A student can order, receive, attach, calibrate and plant a potato field without reading JSON or a tool name.
- [ ] The three price figures are labelled distinctly and never interchangeable.
- [ ] The 28-day lead is shown before ordering and arrival tracked against the window.
- [ ] Potato-only scope is enforced and explained; a corn field cannot be planted.
- [ ] Seed 2,200 lb/ac and N 200 lb/ac are bounded whole-lb defaults shown before planting.
- [ ] Calibration status and its population-error consequence are visible before and after a pass.
- [ ] The projected stand is population minus real losses, with the source explained; no hidden fudge.
- [ ] A refused planting changes nothing and offers a next action.
- [ ] The pass ends in an in-dialog receipt with "Plant another field".
- [ ] No raw planter/tractor/worker id appears in shop, dialog or journal.
- [ ] At 360 px the planting dialog has no horizontal overflow and axe is clean; a test asserts the stand equals population minus real losses.

## Core dependencies (out of scope)

- Potato emergence, stand modelling (soil temperature, crusting, frost) and condition scaling live in the engine (`field-work.ts`); the UI only presents what is exposed.
- Calibration debit and its stand consequence are engine-owned (`calibration.ts`, `language.ts:470-473`).
- Weather-driven wear multipliers, custom-hire availability and auction economics are core/catalog facts.
- A live pass card with hopper level and stand estimate needs a new engine projection; the action dialog currently has only preview and receipt stages.
- Whether `populationFactor` is a real engine input is a core modelling question; the UI must not silently apply one.
