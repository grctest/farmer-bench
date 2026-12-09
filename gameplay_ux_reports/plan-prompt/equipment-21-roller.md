# Roller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-21-roller.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - rolling is only a raw work-order operation, with no crust card, window indicator, emergence forecast or roller asset page.

## What the prompt asks for

- Make crusting and emergence a visible problem the roller can fix.
- Teach the timing window: too early and too late are not the same as in-window.
- Make the pass's before/after emergence risk clear and attributable.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Be honest about what a roller is not: no fake calibration, no invented settings.
- Keep every pass traceable to the crop outcome.
- Provide a "Crust forming" card, Rolling Planner with a window indicator, before/after emergence card, roller asset page, shop compare and rolling log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roll a field | no | partial | no | `roll` is a work-order operation (`equipment.ts:17`); no Guided action maps it |
| Notice crusting | no | no | no | `crustLossPct` rides inside the crop-stand observation (`observe-views.ts:2410`) but no UI reads it |
| Window indicator (early / in / late) | no | no | no | No window state is projected |
| Before/after emergence forecast | no | no | no | No stand-forecast projection in the UI |
| Honest preview (no fake calibration) | partial | partial | no | Generic preview; no roller settings are shown, which is correct, but no benefit is shown either |
| Roller condition / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Rolling log with window | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Guided entry point.** The player must open Manual, find `start_work_order`, and type `roll`.
- **No crust card.** The crust index and a plain explanation ("a hard crust traps seedlings") have no home.
- **No window.** The UI cannot say "roll in the next 2 days", "too early" or "too late", so the central timing lesson is lost.
- **No emergence strip.** There is no before/after stand forecast or reason line, and an out-of-window pass is not labelled low-benefit.
- **No wrong-crop/stage consequence** beyond a raw rejection.
- **Wear is invisible.** A low-condition roller's lower acres and weaker effect are not previewed.
- **No asset page or shop compare.** If a second unit is owned, the shop silently duplicates rows instead of naming units.

## Proposed UX

- **"Crust forming" card** on a planted field when the crust index rises: index, plain explanation and a window chip ("Roll in the next 2 days").
- **Rolling Planner:** field picker with crust index, crop stage, moisture and trafficability; window indicator (in window / too early / too late); preview of emergence gain, fuel, hours and cost.
- **Before/after emergence strip:** two small bars for stand forecast with the reason, plus a text summary.
- **Roller asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m width; owned units named rather than duplicated.
- **Primary flow:** field card "Surface crusting - emergence at risk" -> planner shows in-window -> preview -> Roll -> crust index falls and the log records the window.
- **Honesty rule:** do not render speed or ballast unless the engine models them.

## Data and server needs

- Surface `crustLossPct` (and any crust index) from the crop-stand observation into the field projection.
- Add a rolling-window state and an emergence forecast to the field view, or return them as typed preview details from the roll work order.
- Include the roll operation in the Guided action catalog with a field target and a preview.
- Add roller condition/hours and catalog specs to the asset page and shop card.
- Record the window state with each rolling pass in records.

## Accessibility

- The planner is fully operable by keyboard; the primary Roll action follows the preview.
- The window indicator uses words and icons, not colour alone.
- Reduced motion removes field-map animation.
- Units are shown (ac, h, L, hp, m); the crust index is explained in plain language.
- The emergence strip has a text summary.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labelled as low-benefit.
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned.
- Working width and tractor requirement come from the catalog.
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.
