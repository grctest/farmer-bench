# Pull-type sprayer (60 ft) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the sprayer's back half is well built (hygiene card with a label pre-flight, label reference, calibration board with consequences, pollinator notices, rinsate, boom spills), and the per-field spray stop is now real: the engine publishes work-window status, drift decision and a forecast band per field (`observe-views.ts:3719-3765`) and the field board renders them (`field-desk.tsx:1301-1317`), fixing the previous blank row. The front half - the decision to spray - is still a bare work-order form: wind, PHI/REI clocks, buffer and bee hazard are not assembled into one pre-flight beside the Spray button, the pollinator notice is not required by the job, and the applicator certification never appears at the point of decision.

## What the prompt asks for

- Make chemical application responsible and precise: label, rate, window, buffer, pollinator notice and a clean boom in one flow.
- Teach the label gates (PHI, REI, plant-back, buffer, pollinator notice) as a protective checklist, each row green or amber with an action.
- Make weather a real decision: wind, humidity, leaf wetness, rain forecast and inversion.
- Make calibration visible: a 180-day interval, over-application and overlap waste when overdue, and a drift notice.
- Keep the spray-to-crop effect legible: pressure falls, residue state is recorded, yield is protected.
- Make every job traceable with product, rate, acres, cost and constraints.
- Guided Farm: a "Protect crop" card on rising pressure, a Spray Wizard, a weather-window strip, a pollinator notice card, a residue/PHI calendar chip and a calibration banner.
- Manual: sprayer in the machinery roster, a spray work-order form with field, product, rate, carrier volume, tractor and operator, chemical/water inventory, calibration, cleanout, repair and lay-up.
- AI cockpit: a spray job view with product, label constraints, weather at decision time, acres, chemical used, drift risk and the exact gate on a rejection.
- Progression: first job guided with a safe product and window; later unlocks product choice, rate tuning, calibration, buffer management, pollinator protocol and residue planning.
- Failure recovery: underpowered tractor, wind/rain/inversion refusal with a next window, untrafficable field, unlabelled chemical, active PHI/REI/plant-back, missing pollinator notice, overdue calibration, broken sprayer, and a retry that never double-charges chemical or acres.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sprayer purchasable with prices, width, power and lead | partial | partial | no | Dealer row with tier, power, width, new/used/lease and lead (`shop-dialog.tsx:139-174`); compare sheet with cash after (`:447-575`); lease still opens the specialist form (`:568-572`) |
| Spray form with field, product, rate, carrier, operator, machine | partial | partial | no | `spray` action (`action-catalog.ts:234-243`); rate/water/nozzle fields with units (`action-fields.ts:565-577`); product picker filtered to crop protection (`action-fields.ts:1378`); no wind, PHI, REI, buffer or pollinator input |
| Label gates shown before commitment | partial | partial | no | Label catalog panel with wind cap, PHI, REI, rainfast, buffer, plant-back (`pest-desk.tsx:1968-2090`); sprayer label pre-flight now shows crop stage, product, rate, buffer and distance, pending harvest, hours since application, plant-back, mode of action, strict mode and block reasons (`sprayer-hygiene-card.tsx:163-254`); none of it sits in the spray dialog |
| Pollinator notice required and actionable | partial | partial | no | Bloom/hive hazard line in the crop-protection drawer (`pest-desk.tsx:1591-1596`); notices with expiry and `Notify an apiary` (`sprayer-hygiene-card.tsx:298-347`); the spray form neither requires nor references a notice |
| Weather window for spraying | partial | partial | no | Weather strip publishes the spray work-window status (`weather-strip.tsx:87,156-163`; `weather-card.tsx:76,139-155`); per-field spray stop now rendered (`field-desk.tsx:1301-1317`) from the engine projection (`observe-views.ts:3719-3765`) |
| Wind shown against the product cap | partial | no | no | Wind warning against the guideline in the machine field-conditions card (`machine-dossier.ts:1323-1334`); label wind cap is on the pest desk (`pest-desk.tsx:1993-1994`); no wind row in the spray form |
| Calibration age, due day and consequence | yes | partial | no | Calibration board with interval, due day, days left, overdue tone, consequence and Calibrate (`equipment-desk.tsx:1656-1748`); sprayer consequence (`machine-dossier.ts:439`); board logic (`machine-dossier.ts:783-858`) |
| Certified applicator visible as a gate | partial | partial | no | Engine requires `sprayer_applicator` + `wps_handler` (`task-assignments.ts:114`); worker picker shows certs and disabled reasons (`entity-options.ts:95-115`); no chip on the spray surface |
| Sprayer hygiene, stored product, rinsate, boom spills | yes | partial | no | Care card (`sprayer-hygiene-card.tsx:21-489`), with stored product (`:256-296`), pollinator notices (`:298-347`), rinsate (`:349-431`) and boom spills (`:453-472`) |
| Post-pass effect, chemical used and receipt | partial | partial | no | Generic preview/receipt stages (`action-dialog.tsx:506-588`, `:1043-1099`); work-order list (`work-orders-desk.tsx:226-320`); no chemical/acres/efficacy ticket |
| Drift record inspectable on the field | partial | partial | no | Per-field drift code, risk and tolerance are now rendered when the engine refuses (`field-desk.tsx:1301-1317`); no persisted drift history or complaint record |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The spray form is blind to wind: the dialog collects rate, water and nozzle (`action-fields.ts:565-577`) while the product wind cap lives on another desk (`pest-desk.tsx:1993-1994`). The window is learned from a failed submit, not from the form.
- No single pre-flight. Buffer, pending harvest and plant-back now appear on the machinery desk (`sprayer-hygiene-card.tsx:163-254`), but PHI, REI, wind and pollinator notice are still split across the pest label panel (`pest-desk.tsx:1968-2090`), the drawer (`:1638-1654`) and the notices card (`sprayer-hygiene-card.tsx:298-347`); none is a checklist row beside the Spray button.
- The pollinator notice is not bound to the job. The notices card can notify an apiary (`sprayer-hygiene-card.tsx:298-347`), but the spray form neither requires nor references it.
- Certification is invisible at the point of decision: the requirement exists (`task-assignments.ts:114`) and certs appear as picker detail (`entity-options.ts:95-115`), but there is no "no certified applicator" chip or training link on the spray plan.
- (fixed) The per-field spray stop is no longer a blank row: the engine projects `sprayStop` with work-window status/code, forecast band and a drift decision (`observe-views.ts:3719-3765`), and `field-desk.tsx:1301-1317` renders it.
- The calibration consequence is text on the calibration board (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:439`), not a priced line in the spray preview.
- No residue calendar: PHI is a number in a table, not a per-field timeline with an earliest-safe-harvest date.
- No spray log by field and product with drift/waste notes; the work-orders desk shows generic orders (`work-orders-desk.tsx:226-320`).
- The post-pass effect is not attributed: the receipt lists engine lines (`action-dialog.tsx:1043-1099`), but there is no "pressure before -> after, chemical used, waste, drift verdict" spray ticket.
- No spray-tank capacity is published for the pull sprayer (`equipment.json:141-167` has `fuel_capacity_l: null`), so a tank-size meter would be invented.
- (new) The same product rate is shown in different units on adjacent surfaces: `lb/ac` in the sprayer pre-flight (`sprayer-hygiene-card.tsx:178`) and `L/ac` in the spray form (`action-fields.ts:566`), with no conversion or explanation.
- (new) Carrier volume is advertised as `min: 0` (`action-fields.ts:567-572`) but the engine refuses below 20 or above 400 L/ac (`registry-work-orders.ts:2112-2133`), so the control accepts a value it knows is invalid.
- (new) The label catalog notes it publishes only the first field's label inputs and that per-pass rate, buffer, wind, REI, PHI, plant-back and resistance are enforced at submit (`src/_elysia/app/src/sessions/observation.ts:2836`), which confirms the checklist cannot be honest per field yet.

## Proposed UX

- **Sprayer card (machinery desk)**: condition ring, diesel gauge, rated burn, service countdown, calibration chips per kind with due day and one-line consequence, attached tractor check with hp comparison, bound spray orders and a `Spray history` expander.
- **Protect crop card (Guided Farm, on the field)**: appears when pest or disease pressure crosses the advisory threshold. One line of pressure and stage, one verb `Plan spray`, one quiet secondary `Scout again`.
- **Spray Wizard, step 1 - Field and product**: field rows carry crop, stage, acres, pressure and trafficability; product rows carry target pests, rate range, PHI, REI and a disabled reason ("not labelled for this crop", "out of stock", "PHI would miss the harvest"), with the nearest legal alternative.
- **Spray Wizard, step 2 - Rate and carrier**: bounded steppers with unit chips (L/ac, L), defaults at the label midpoint, and a live line "at this rate: X L over Y ac".
- **Spray Wizard, step 3 - Pre-flight checklist**: one actionable row per gate - certified applicator, calibration current, wind versus cap, buffer versus nearest sensitive site, PHI versus next harvest, REI versus crew, plant-back, pollinator notice, rainfast window. Each row passes/ambers/blocks with a one-line reason and a fix button (`Train`, `Calibrate`, `Notify apiary`, `Wait - next window day N`, `Book contractor`). Spray enables only when every blocking row is clear.
- **Weather window strip** inside the wizard: wind speed and direction as text ("from the west"), humidity, leaf wetness, rain in 24 h, inversion flag and a plain verdict.
- **Confirm sheet**: acres, product rate x acres, water, diesel, hours, cost, cash after, expected pressure reduction labelled (estimate) with its basis, drift risk band, PHI date and "harvest before day N is blocked".
- **Receipt stage in the wizard**: seal, settled acres, product, water, cost, the measured pressure change, drift verdict, waste line (if any) and the new PHI chip, with `Spray another` and `Done`.
- **Residue calendar chip** on the field card: active PHI and plant-back windows as short bars with the earliest safe date, and a conflict flag when a harvest booking falls inside.
- **Calibration banner** on the sprayer card when overdue: "Overdue 37 days - over-application and overlap waste. Calibrate (1 h)". The spray preview repeats the expected waste percentage.
- **Drift record** on the field: dated entry with cause, magnitude, product and complaint risk, cleared only by an explicit clean pass.
- Primary flow: pest pressure rises -> Protect crop -> product -> rate -> checklist -> confirm -> receipt -> PHI chip -> residue calendar -> calibration/cleanout as needed.

## Data and server needs

- The per-field spray stop now exists (`observe-views.ts:3719-3765`); project it into the spray dry run as well so the wizard can pre-check wind and window instead of only displaying it on the field board.
- Project drift geometry (wind, direction, buffer, nearest sensitive target, deposition) from the apiary readout shape into a typed spray desk, not only through `get_field_status`.
- Add the selected product's label block (wind cap, PHI, REI, rainfast, buffer, plant-back, stage cut-off) and the field's active clocks to the spray dry run so the checklist can name which gate applies before commit; the label catalog currently publishes only the first field's inputs (`src/_elysia/app/src/sessions/observation.ts:2836`).
- Project applicator readiness: certifications, specialty and shift state for the spray operation, plus the enabling workforce action for a `Train` link.
- Return the drift decision as structured data in the preview; today `LABEL_VIOLATION` carries per-gate blocks only after submit (`registry-work-orders.ts:2204-2252`).
- Persist a drift record (field, day, product, cause, magnitude) and project it to the field record and journal.
- Add a chemical-used and efficacy line to the spray result view so the receipt can show product litres, acres and measured change.
- Surface the `manage_sprayer` residue test next to the PHI chip, so a residue check is one click from the calendar.
- Reconcile units: one rate unit across the label panel, pre-flight and spray form, or show both with a conversion.

## Accessibility

- Wind is a number with a unit and a labelled band ("11 km/h · caution · cap 16"), never a colour-only needle; the band word repeats the bar's meaning.
- The checklist is a list of rows, each with a text status (`pass`, `advisory`, `blocked`), the gate name and a real button for its fix; an `aria-live="polite"` summary announces the verdict once per change, not per keystroke.
- Keyboard path: Protect crop -> field -> product -> rate -> checklist rows -> Spray -> receipt; Escape closes with a discard guard and returns focus to the Protect crop card; the draft keeps field, product and rate.
- Rate and carrier steppers are arrow-key operable; the primary action follows the preview in DOM order.
- Reduced motion: the boom sweep and pressure bar jump to final values; the numbers and verdict text carry all meaning.
- Tabular figures with units (ac, L, L/ac, km/h, days, h, $) and AA contrast for amber and red row text.
- At 360 px the checklist rows, product picker and steppers stack without horizontal overflow; gate-fix buttons are 44 px targets; names match visible text (`Spray`, `Notify beekeeper`, `Calibrate`).

## Player mental model and learnability

- **Prerequisites:** the student has seen a pest pressure number, knows a spray uses a machine and a driver, and has completed a work order.
- **Likely misconception:** spraying as soon as pests appear is always right, and a big sprayer removes the limits. Wind, bee hazard, PHI/REI, plant-back and an overdue boom calibration can each make a pass illegal or wasteful, so the checklist must be the visible gate, not a footnote.
- **First success:** the guided first job uses a pre-chosen safe product and window, every checklist row turns green, and the receipt shows pressure fall plus the PHI chip.
- **Teaching order:** pressure event -> label card -> weather window -> pollinator notice -> calibration -> residue calendar.
- **Safe practice:** a refused pass costs no chemical, no acres and no residue record, and the wizard keeps the chosen product so the student can retry in the next window.

## Usability risks

- **Spraying with a missing pollinator notice** - prevention: the checklist row is amber and the notice action is one click; recovery: notifying stamps the row with a timestamp and the journal records the decision.
- **Missing a PHI conflict with a planned harvest** - prevention: the residue calendar flags the harvest inside the window with the earliest safe date; recovery: the harvest booking shows the conflict.
- **Treating the weather verdict as advisory** - prevention: the pass is refused with a plain reason and the next good window; recovery: any forced pass records a drift note and its consequence.
- **Assuming an overdue calibration is a cosmetic badge** - prevention: the preview shows "over-application ~X% and overlap waste ~Y%" and the chemical cost rises; recovery: one-hour Calibrate clears the clock.
- **A greyed-out product with no clue why** - prevention: the row keeps its reason as text and offers the nearest legal alternative; recovery: choosing the alternative re-runs the checklist.
- **Reading pressure reduction as a promise** - prevention: the figure is labelled an estimate with its basis, distinct from settled post-pass readings; recovery: the receipt shows the measured change.

## Emotional experience and pacing

- **Before:** vigilance - is this the right product, the right day, the right field? The Protect crop card should feel like a responsible knock, not an alarm.
- **During:** careful, checklist-driven focus; the wind row and the bee row are the tense beats, the calibration row the quiet chore.
- **After:** quiet responsibility when the pressure drops and the residue clock starts; a waste line is an honest lesson, never shame.
- **Peak and ending:** the checklist going fully green is the peak; the PHI chip appearing on the field is the ending. Remove the temptation to bulldoze a gate and the smugness of a pass that ignored one.

## Juice and feedback moments

- **Checklist completes** (level 1): the final row turns green and the Spray button gains focus; reduced motion: same; sound: none.
- **Boom pass settles** (level 2): the boom sections sweep the field map and the pressure bar falls to its measured value; reduced motion: map and bar jump to final; sound: sprayer hum, opt-in.
- **Residue timer starts** (level 1): the PHI chip appears on the field with its countdown; reduced motion: static chip; sound: none.
- **Pollinator notice sent** (level 1): the hive chip flips to "notified" with a timestamp; reduced motion: same; sound: none.

## Open questions

- Which gate - wind, PHI or pollinator - trips students first, and should the guided first job deliberately exercise it?
- Is buffer distance understandable without neighbour fields drawn on the map?
- Does the boom-cleanout step read as stewardship or as an extra click?

## Acceptance criteria

- [ ] A student can complete a legal, effective spray job without reading JSON or a tool name.
- [ ] PHI, REI, plant-back, buffer and pollinator gates appear as checklist rows before commitment.
- [ ] A weather refusal names the reason and the next window.
- [ ] An overdue calibration visibly raises chemical use/cost and offers the calibrate action.
- [ ] Pressure change and the residue timer are visible after the pass.
- [ ] Chemical, water, hours and cash each change exactly once.
- [ ] A refused or failed job leaves field and inventory unchanged.
- [ ] The spray log is inspectable per field and product.
- [ ] No raw tool name, JSON or id appears on the spray surface; fields, products, tractors and hives are chosen by name from pickers.
- [ ] Rate and carrier are bounded, unit-labelled steppers with defaults; pressure reduction is labelled an estimate.
- [ ] The deal (acres, product, water, hours, diesel, cost, cash after) is visible before Spray, and the receipt stays in the wizard with `Spray another` and `Done`.
- [ ] At 360 px the checklist and pickers have no horizontal overflow, gate-fix buttons are 44 px, and axe is clean with the wizard open.
- [ ] A test names the gate behaviour: a missing pollinator notice or a PHI conflict cannot reach the receipt, and a refused pass leaves chemical, acres and residue unchanged.

## Core dependencies (out of scope)

- The pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned.
- Label data, PHI/REI/plant-back values and buffer rules come from the engine catalog; the UI renders them rather than hard-coding them.
- Boom cleanout/drain behaviour and residual chemical handling are engine-owned.
- Chemical prices, diesel pricing, repair quotes and auction economics are engine numbers.
