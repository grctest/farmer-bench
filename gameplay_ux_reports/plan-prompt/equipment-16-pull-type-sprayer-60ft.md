# Pull-type sprayer (60 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the sprayer's back half is well built (hygiene card, label reference, calibration board with consequences, pollinator notices, rinsate), but the front half - the decision to spray - is still a bare work-order form: wind, buffer, PHI/REI clocks, bee hazard and applicator certification are never assembled into one pre-flight, and the drift verdict only arrives as a refusal after submit.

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
| Sprayer purchasable with real prices, width, power and lead | partial | partial | no | Dealer row with tier, power, width, new/used/lease and lead (`shop-dialog.tsx:245-311`); buy new/used buttons (`:400-423`); lease only opens a specialist form (`:423`) |
| Spray form with field, product, rate, carrier, operator, machine | partial | partial | no | `spray` action (`action-catalog.ts:231-238`); rate/water/nozzle hints (`action-fields.ts:553-565`); product picker filtered to crop protection (`:1331`); no PHI/REI/buffer/wind field |
| Label gates shown before commitment | partial | partial | no | Label reference table with wind cap, PHI, REI, rainfast, buffer and plant-back (`pest-desk.tsx:1948-2067`); label checks from records (`input-plan.ts:1143-1185`; `crop-desk.tsx:742`); these sit on other desks, not in the spray dialog |
| Pollinator notice required and actionable | partial | partial | no | Bloom-hive hazard line (`pest-desk.tsx:1580-1586`); notices with expiry and "Notify an apiary" (`sprayer-hygiene-card.tsx:270-318`); nothing ties the notice to the spray form |
| Weather window for spraying | partial | partial | no | Weather card shows the spray work-window status chip (`weather-card.tsx:137-160`); per-field spray stop is rendered (`field-desk.tsx:1301-1314`) but never published by the observation, so the row stays empty |
| Wind shown against the product cap | partial | no | no | Wind warning only in the machine desk's linked-field conditions (`machine-dossier.ts:1340-1350`); drift geometry is only surfaced on the apiary desk (`apiary-plan.ts:189-210`; `apiary-desk.tsx:785-790`) |
| Calibration age, due day and consequence | yes | partial | no | Calibration board with interval, due day, days left, overdue tone, consequence and a Calibrate CTA (`machine-dossier.ts:795-873`; `equipment-desk.tsx:1662-1745`); sprayer consequence text (`machine-dossier.ts:439`) |
| Certified applicator visible as a gate | partial | partial | no | Engine requires `sprayer_applicator` + `wps_handler` (`task-assignments.ts:120`); operator picker shows certs as detail (`entity-options.ts:33-120`); no chip on the spray surface |
| Sprayer hygiene, stored product, rinsate, boom spills | yes | partial | no | Full care card (`sprayer-hygiene-card.tsx:19-457`); bladder actions via `manage_sprayer` with adapted schema (`tool-form-overrides.ts:115-201`) |
| Post-pass effect, chemical used and receipt | partial | partial | no | Preview/receipt stages in the dialog (`action-dialog.tsx:86,427-530`); work-order list (`work-orders-desk.tsx:240-360`); no chemical/acres/efficacy ticket |
| Drift record inspectable on the field | no | no | no | Only uncalibrated notice and boom spills exist (`sprayer-hygiene-card.tsx:426-445`); no field-level drift stamp |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The spray button is blind to wind: the dialog collects rate, water and nozzle (`action-fields.ts:553-565`) while the product wind cap lives two desks away (`pest-desk.tsx:1948-2067`). The player learns the window is shut from a failed outcome, not from the form.
- No single pre-flight. PHI, REI, plant-back and buffer are split across the pest label panel, the sprayer pre-flight (`sprayer-hygiene-card.tsx:162-205`) and the plant-back text in the review tab (`pest-desk.tsx:1636-1641`); none of them is a checklist row beside the Spray button.
- The pollinator notice is not bound to the job. The notice card can notify an apiary (`sprayer-hygiene-card.tsx:270-318`), but the spray form neither requires nor references it.
- Certification is invisible at the point of decision: the requirement exists (`task-assignments.ts:120`) and certs appear as picker detail (`entity-options.ts:33-120`), but there is no "no certified applicator" chip or training link on the spray plan.
- The per-field spray stop is a permanently blank row (`field-desk.tsx:1301-1314`) because the observation never publishes it; the only weather evidence is the global chip (`weather-card.tsx:137-160`).
- The calibration consequence is text on the calibration board, not a priced line in the spray preview (`machine-dossier.ts:439`; `equipment-desk.tsx:1662-1745`).
- No residue calendar: PHI is a number in a table, not a per-field timeline with an earliest-safe-harvest date.
- No spray log by field and product with drift/waste notes; the history desk and work-orders desk show generic orders (`work-orders-desk.tsx:240-360`).
- The post-pass effect is not attributed: the journal records an order result, but there is no "pressure before → after, chemical used, waste, drift verdict" receipt.
- The 60 ft sprayer's 400 L figure is its diesel tank in the catalog, not a spray tank; no spray-tank capacity exists, so a tank-size meter would be invented.

## Proposed UX

- **Sprayer card (machinery desk)**: condition ring, diesel gauge, rated burn, service countdown, calibration chips per kind with due day and one-line consequence, attached tractor check with hp comparison, bound spray orders and a `Spray history` expander.
- **Protect crop card (Guided Farm, on the field)**: appears when pest or disease pressure crosses the advisory threshold. One line of pressure and stage, one verb `Plan spray`, one quiet secondary `Scout again`. The card never opens a wall of panels.
- **Spray Wizard, step 1 - Field and product**: field picker rows carry crop, stage, acres, pressure and trafficability; product picker rows carry target pests, rate range, PHI, REI and a disabled reason ("not labelled for this crop", "out of stock", "PHI would miss the harvest"). The nearest legal alternative is offered on a disabled row.
- **Spray Wizard, step 2 - Rate and carrier**: rate and carrier steppers bounded to the label range with unit chips (L/ac, L), defaults at the label midpoint, and a live line "at this rate: X L over Y ac".
- **Spray Wizard, step 3 - Pre-flight checklist**: one actionable row per gate - certified applicator, calibration current, wind vs cap, buffer vs nearest sensitive site, PHI vs next harvest, REI vs crew, plant-back, pollinator notice, rainfast window. Each row is pass/amber/blocked with a one-line reason and a fix button (`Train`, `Calibrate`, `Notify apiary`, `Wait - next window day N`, `Book contractor`). The primary Spray button enables only when every blocking row is clear.
- **Weather window strip** inside the wizard: wind speed and direction as text ("from the west"), humidity, leaf wetness, rain in 24 h, inversion flag and a plain verdict ("Good window until late afternoon").
- **Confirm sheet**: acres, product rate × acres, water, diesel, hours, cost, cash after, expected pressure reduction labelled (estimate) with its basis, drift risk band, PHI date and "harvest before day N is blocked".
- **Receipt stage in the wizard**: seal, settled acres, product, water, cost, the measured pressure change, drift verdict, waste line (if any) and the new PHI chip, with `Spray another` and `Done`.
- **Residue calendar chip** on the field card: active PHI and plant-back windows as short bars with the earliest safe date, and a conflict flag when a harvest booking falls inside.
- **Calibration banner** on the sprayer card when overdue: "Overdue 37 days - over-application and overlap waste. Calibrate (1 h)". The spray preview repeats the expected waste percentage.
- **Drift record** on the field: dated entry with cause, magnitude, product and complaint risk, cleared only by an explicit clean pass.
- Primary flow: pest pressure rises -> Protect crop -> product -> rate -> checklist -> confirm -> receipt -> PHI chip -> residue calendar -> calibration/cleanout as needed.

## Data and server needs

- Publish the per-field spray stop (work-window status, drift code, risk and tolerance) in `TurnContext.fields` so `field-desk.tsx:1301-1314` stops rendering an empty row and the wizard can pre-check wind.
- Project drift geometry (wind, direction, buffer, nearest sensitive target, deposition) from the apiary readout shape into a typed spray desk, not only through `get_field_status`.
- Add the selected product's label block (wind cap, PHI, REI, rainfast, buffer, plant-back, stage cut-off) and the field's active clocks to the spray dry run so the checklist can name which gate applies before commit.
- Project applicator readiness: certifications, specialty and shift state for the spray operation, plus the enabling workforce action for a `Train` link.
- Return the drift decision as structured data in the preview (code, risk, tolerance, detail) instead of only a refusal payload.
- Persist a drift record (field, day, product, cause, magnitude) and project it to the field record and journal.
- Add a chemical-used and efficacy line to the spray result view so the receipt can show product litres, acres and measured change.
- Surface `manage_sprayer` residue test (`tool-form-overrides.ts:155-201`) next to the PHI chip, so a residue check is one click from the calendar.

## Accessibility

- Wind is a number with a unit and a labelled band ("11 km/h · caution · cap 16"), never a colour-only needle; the band word repeats the bar's meaning.
- The checklist is a list of rows, each with a text status (`pass`, `advisory`, `blocked`), the gate name, and a real button for its fix; an `aria-live="polite"` summary announces the verdict once per change, not per keystroke.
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
