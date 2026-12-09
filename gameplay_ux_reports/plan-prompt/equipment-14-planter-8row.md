# 8-row planter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-14-planter-8row.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Plant is a Guided chore with a crop picker, suggested seed units and a preview, but there is no planting wizard, readiness checklist, calibration state or stand check.

## What the prompt asks for

- Make planting a timed, satisfying job with field, crop, population, depth, options, tractor and seed visible before the pass.
- Make calibration meaningful: an overdue planter visibly produces a worse stand, and calibrating is a cheap, quick fix.
- Teach capacity as a window (5 ac/h against the optimum planting window), not just a number.
- Make tractor compatibility and no-till/trafficability gates plain before committing.
- Keep wear, service, breakdown, repair and lay-up on the same asset page.
- Keep every planted acre traceable to an inspectable stand.
- Provide a Planting Wizard, readiness checklist, stand-check card, planter asset page, shop compare card and planting log.
- Support crew planting, a multi-field planting queue and per-pass review in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant a field | yes | yes | no | Plant maps to `plant_field` with field target (`action-catalog.ts:43-52`); crop options come from the catalog |
| Crop / seed selection | partial | partial | no | Crop options from `context.crops`; seed units suggested from acres x rate (`action-catalog.ts:684-732`) |
| Population and depth controls | partial | partial | no | Whatever keys the generated schema declares (`action-catalog.ts:544-561`); no recommended ranges |
| Planting window / trafficability | no | no | no | `trafficable` is in the field observation (`observe-views.ts:1935`) but dropped by `view-model.ts:72`; no window badge |
| Tractor hp match | no | partial | no | Machinery list has no hp (`observation.ts:83`); an underpowered rejection appears only as a result code |
| Calibration state / overdue warning | no | partial | no | `calibrate_equipment` is a separate Manual tool form; no planter calibration chip |
| Factory options with price/weight | no | partial | no | `buy_machine` accepts option ids; the form is generic and does not explain effects |
| Preview acres, seed, hours, diesel, cost, stand | partial | partial | no | Generic preview sections/details (`preview-results.tsx:12-58`) |
| Stand check after emergence | no | no | no | Field tiles show a stage string only (`view-model.ts:72`) |
| Planter condition / service / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`); no asset page |
| Planting log by field | partial | partial | no | Browser-local journal; generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The wizard is a generic dialog.** There is no field picker with window and trafficability badges, no recommended population/depth, no seed-on-hand chip and no right-hand preview.
- **No readiness checklist.** Tractor power, seed availability, calibration currency, trafficability and planter condition are never shown together, so failures arrive as codes after submission.
- **Calibration is invisible.** The planter's calibration stamp is not in `TurnContext.machines`, and the standalone `calibrate_equipment` tool is not connected to any planting flow.
- **No stand check.** After emergence the player sees only a stage label; there is no emerged-versus-target card, gap pattern, zone map or cause-and-fix note.
- **The window is not surfaced.** Acres-per-hour (5), working width (6.1 m) and lead time (0 days) are catalog values that never reach the UI.
- **Trafficability and no-till gates are hidden.** The engine refuses, but the UI does not pre-empt the refusal with a reason or next window.
- **No planter asset page.** Attachments, options, hours and calibration have no home.
- **AI review is absent.** The cockpit log does not compare settings, seed use, acres or stand outcome per pass.

## Proposed UX

- **Planting Wizard** from a field's Plant chip: field picker with window and trafficability badges, crop and seed picker, population and depth steppers with recommended ranges, factory-option toggles with weight and price, tractor picker with hp match, seed-on-hand chip, and a right-hand preview.
- **Readiness checklist:** Tractor 75 hp+, seed available, calibration current, field trafficable, planter not grounded. Each row is a green check or an amber action link.
- **Stand-check card** after emergence: emerged plants versus target, gap pattern, a small field-map heat overlay and a "what caused it" note (calibration, depth, crusting, compaction).
- **Planter asset page:** condition ring, hours, service due, calibration date, attached tractor, factory options.
- **Shop compare card:** new / used / lease, 0-day lead, 75 hp requirement, 6.1 m width, 5 ac/h capacity.
- **Primary flow:** field card "Planting window open - 6 days left" -> wizard pre-filled with crop and population -> checklist resolves amber rows -> preview -> Plant -> stand check follows emergence.

## Data and server needs

- Promote the field's planting window, trafficability, no-till policy and residual plant-back state into the fields projection (some already ride in `context.fields` records but are dropped by `view-model.ts`).
- Add planter calibration state, attached tractor, installed options and delivery status to the machinery projection (`observation.ts:83`).
- Expose catalog specs (hp requirement, width, ac/h, lead time) in the shop card; they are already available through `get_machinery_status` but not in `TurnContext`.
- Return typed `plant_field` preview details: acres, seed units, hours, diesel, cost, expected stand and warnings.
- Add a stand outcome record (population, depth, options, cause) to records or a typed `StandView`.

## Accessibility

- Field and tractor pickers are searchable selects; steppers take arrows; the primary Plant button is last in tab order after the preview.
- Window and trafficability badges use icon + text, not colour alone.
- Reduced motion disables the field-map sweep and number tweening.
- Units are always shown (ac, seeds/ac, in, hp, m, ac/h); population uses thousands separators.
- The stand map has a table alternative with per-zone values.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The readiness checklist covers tractor power, seed, calibration, trafficability and planter condition.
- [ ] An overdue calibration produces a visibly worse stand and a clear cause-and-fix link.
- [ ] The preview shows acres, seed, hours, diesel, cost and expected stand before confirming.
- [ ] Planting a no-till field or an underpowered tractor is refused with a plain reason.
- [ ] Factory options show their price, weight and field effect.
- [ ] Every planted acre is inspectable in the field map and records.
- [ ] Retrying a rejected pass does not double-plant or double-charge.

## Core dependencies (out of scope)

- The exact emergence, population-error and compaction math, seed prices and crop-yield response are engine-owned; the UI displays their outcomes.
- Field capacity and working width come from the catalog; if they are absent from a projection, the UI must not invent them.
- Calibration kinds and intervals are engine-owned; if planter calibration is not live, do not show a calibration control.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
