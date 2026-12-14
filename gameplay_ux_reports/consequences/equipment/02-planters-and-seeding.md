# Planters and seeding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/02-planters-and-seeding.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a student can plant from a real form with a planter and operator, and the crop desk shows seed lots, seed rates and later stand/loss evidence, but there is no planting wizard with population, depth and downforce, no window strip, no seed-lot contamination card and no priced replant decision beyond a one-click button.

## What the prompt asks for

- Planter tiles for `planter_8row`, `planter_16row` and `potato_planter_4row` with condition, hours, service ring, calibration chip, fouling chip and attachment stamp.
- A planting wizard: field summary with soil temperature, moisture and window days left; a seed lot card with variety, quantity, germination or contamination flag; population and depth controls with an expected stand; a final review with estimates labelled.
- A window strip with the optimal window, the late band and the void point, today marked.
- A stand monitor comparing target population with the counted stand, gaps and doubles on a simple map, and a priced replant decision.
- A seed lot card with quantity, moisture, contamination or expiry chips and the fields it was used on.
- Calibration that changes seed-rate error and fuel visibly, not just a status chip.
- Clean implement, repair, reseed/replant, order seed, test seed lot and sell planter flows.
- Warnings before harm: window closing, frost, cold or wet soil, uncalibrated planter, contaminated seed, row-unit fault, low tank reserve.
- The result traceable from field to crop lot to buyer, with the first loss kept after a replant.
- Manual planter/seed-lot/field pickers; the AI cockpit with the order call, seed consumption, stand deltas and rejected configurations.
- Accessibility: keyboard path, icon-plus-text window/contamination/frost, seeds/ac, bu, cm/in toggle, reduced motion, plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant a field with a planter | yes | yes | yes | `plant` action (`action-catalog.ts:44-52`, `plant_field`) with `machine_id`/`operator` |
| Planter tile specifics | no | no | no | `equipment-desk.tsx:233-274` `MachineRow` is generic; no calibration or fouling chip on the tile |
| Calibration state and consequence | partial | partial | no | Stamp table `equipment-desk.tsx:979-1039`; `calibrationBoard` (`machine-dossier.ts:730-767`) shows days since, not error or fuel impact |
| Seed lot card | partial | partial | partial | `crop-desk.tsx:441-463` lists product, quantity, value and expiry; `seedLots` (`input-plan.ts:455`) has no germination or contamination |
| Population control | partial | partial | partial | Read-only population gauge `crop-desk.tsx:485-500` from seed rate x acres; no input in the plant form |
| Depth and downforce | no | partial | partial | No UI inputs; `plant_field` extras reachable only through the generic tool form in Manual |
| Window strip | no | no | partial | No window component; planting-window deadlines exist in the engine (`work-order-planning.ts:303-335`) and in the deadline list (`journal-panel.tsx:364-387`) |
| Stand monitor | partial | partial | partial | `FieldStandCard` (`field-stand-card.tsx:161-266`) shows emerged plants, crust loss and the engine replant trigger; no gaps/doubles map |
| Priced replant decision | no | no | no | `field-stand-card.tsx:241-257` is a single "Replant this field" button with "Costs a second planting pass." |
| Soil and frost warnings before planting | partial | partial | partial | `agronomyHints` (`field-desk.tsx:160-229`) shows moisture/trafficability; `fieldConditions` (`machine-dossier.ts:1147-1245`) warns frost/wind; no planting-window band |
| Service / repair / sell planter | partial | partial | no | Workshop groups `equipment-desk.tsx:59-67`, `:1266-1330`; `repair-machine` `action-catalog.ts:520-526`; `sell-machine` `:528-534` |
| Traceable thin or contaminated stand | partial | partial | partial | `crop-desk.tsx:569-660` `FieldPerformanceCard` links lots to fields with reported loss; contamination chips are not carried |
| Manual pickers | n/a | yes | n/a | `machine-care-wizard.tsx:28` `machineChoices`; prefill `equipment-desk.tsx:120-133` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No planter-specific tile: the six-machine fleet is a flat `Machines` list (`equipment-desk.tsx:653-666`) with a generic condition gauge, so calibration and fouling are invisible until the dossier is opened.
- Seed lots carry no germination, moisture or contamination state in the UI (`crop-desk.tsx:441-463`); `seedLots` (`input-plan.ts:455`) returns product, quantity, unit, value and expiry only.
- Population is computed after the fact (rate x acres) and shown as a gauge (`crop-desk.tsx:485-500`); the plant form has no population, depth or downforce input, so the student cannot set them.
- No window strip: the optimal/late/void bands are not drawn anywhere, and the planting deadline is only a kind and a day count in the journal (`journal-panel.tsx:380-382`).
- Stand evidence has no gaps/doubles map and no target comparison; `field-stand-card.tsx:206-237` shows emerged plants and crust loss only.
- Replant is not priced: the button says "Costs a second planting pass" with no seed, fuel or expected gain, and no comparison of leave versus replant (`field-stand-card.tsx:241-257`).
- Calibration has no visible consequence on the planter card or in the planting preview; the table only lists kind, last day and days since (`equipment-desk.tsx:979-1039`).
- No clean-implement entry in the catalog: `action-catalog.ts` has plant, till and machine-market actions but no cleanout action.
- No frost/cold-soil gate in the planting flow; agronomy hints are on the field desk (`field-desk.tsx:160-229`), not in the confirm step.
- No seed-lot "used on fields" list; the lot card is a flat product row.
- No rejected-configuration display in the cockpit beyond the generic receipt (`journal-panel.tsx:160-197`).

## Proposed UX

- **Planter tiles** in the Equipment fleet board: condition, hours, service ring, calibration chip (`current` / `overdue 12 d`), fouling chip and the attached tractor. A tile with an overdue calibration shows what it is costing ("seed-rate error ~10% high") rather than a bare date.
- **Planting wizard** opened from a field or a planter: step 1 Field (soil temperature, moisture, window days left, frost risk), step 2 Seed lot (variety, quantity, germination or contamination chip, fields already planted), step 3 Setup (population, depth, downforce with the expected stand), step 4 Review (acres, seed bushels, expected population and emergence as a labelled range, fuel and hours).
- **Window strip** on the field card from the first day: optimal band, late band, void point, today marker and the deadline countdown. Late-band penalties are named as published tiers.
- **Stand monitor** after emergence: target versus counted stand, gaps and doubles as a calm field map, and a replant comparison ("leave: expected X; replant: seed Y + fuel Z, expected gain W").
- **Seed lot card:** quantity, moisture, contamination or expiry chips, and a list of fields it touched; a contaminated lot carries the chip into the wizard.
- **Primary flow:** notice the planting card -> choose field and lot -> tune population/depth/downforce or calibrate first -> confirm the labelled estimate -> see the field flip and seed drop -> return at emergence to compare and decide.
- **Manual:** the same fields as a dense form with planter, seed lot and field pickers; no prose.
- **AI cockpit:** the order call, seed consumed, stand delta and any rejected configuration code, one line each.

## Data and server needs

- `MachineView` carries calibration entries (`protocol.ts:1052-1060`), condition, hours, service due and attachment; the wizard needs a calibration-overdue verdict and its published error effect.
- Seed lot germination, moisture and contamination are engine/catalog fields (`seedLots`, `input-plan.ts:455` reads products); the UI needs them projected, not inferred.
- Planting-window tiers already exist in the engine (`work-order-planning.ts:303-335`, `lateTiers`/`replantTool` in `DeadlineObservation`, `observe.ts:1759-1780`); the window strip should read those fields.
- The stand projection exists (`field-stand-card.tsx` reads `emergedPlantsPerAcre`, `crustLossPct`, `replantRecommended`); a priced replant needs the engine's seed and fuel quote plus an expected-gain number or an honest "not published".
- `TurnContext.fields` and `.products` are `unknown[]` (`protocol.ts:1199-1203`); typed stand and seed-lot views would remove the UI's defensive parsing (`field-stand-card.tsx:97-125`).
- No UI-side yield or emergence model; the wizard displays engine estimates only.

## Accessibility

- Keyboard path: field -> planting wizard -> confirm -> stand monitor; each step keeps focus and Escape returns to the field card.
- Window bands, contamination and frost are icon plus text with a number, never colour alone; the timeline has a list view.
- Populations in seeds/ac, seed in bu, depth in cm or in with a unit toggle; tabular figures throughout.
- Reduced motion: the stand map does not animate; counts settle immediately.
- Population, downforce, emergence and compaction get plain-language tooltips on first use.

## Player mental model and learnability

- **Prerequisites:** seed needs the right depth, spacing, moisture and temperature to emerge; a planter meters seed; a missed window cannot be recovered by more seed.
- **Likely misconception:** "more seed means more plants." The stand monitor must show that doubles waste seed and crowd plants while skips leave gaps - population is a target, not a maximum.
- **First success:** planting one field inside the window and seeing an even stand estimate close to target.
- **Teaching order:** population -> depth -> window -> calibration -> soil conditions -> stand count -> replant -> contamination.
- **Safe practice:** practice mode; planting is previewed; the stand monitor lets the player compare leave versus replant before paying.

## Usability risks

- **A student trusts the target population instead of the stand** - prevention: the monitor compares counted versus target and labels the estimate; recovery: the replant decision with expected gain.
- **The planting window is discovered after it closes** - prevention: the window strip sits on the field card from day one with a countdown; recovery: late-band penalties are shown and a cover crop or alternate crop is offered.
- **A contaminated seed lot is used unknowingly** - prevention: the lot chip follows into the wizard and the preview; recovery: the lot stays traceable to the field and every buyer.
- **Yield blame lands on the wrong cause** - prevention: the field history keeps each pass with planter, calibration and conditions; recovery: the season summary itemises stand, weather and compaction contributions as the engine reports them.

## Emotional experience and pacing

- **Before:** spring optimism with a clock running - the window is short and the field is waiting.
- **During:** careful tuning; the pleasure of a good setup and the small dread of a frost forecast.
- **After:** relief at an even stand, or the honest sting of a thin one and a considered replant.
- **Peak and ending:** the peak is emergence, the stand count arriving; the ending is harvest yield tracing back to the planting decision. Remove blame without removing cause: show the chain, not a scolding.

## Juice and feedback moments

- **Planting pass completes** (level 2): the field strip fills with rows and the seed counter ticks to the settled bushels; reduced motion: final strip; sound: a soft mechanical rhythm, opt-in.
- **Emergence stand count** (level 3): rows appear one by one and the stand number counts up to the settled value with gaps highlighted calmly; reduced motion: final map and number; sound: a light chime, opt-in.
- **Contaminated lot warning** (level 2): an amber card with the lot id and the fields it touched; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the stand estimate should be shown before planting versus discovered at emergence?
- Should replant be a single decision or a per-zone choice for students?
- Is the potato planter better taught in the same lesson as the row planters or later as a specialist?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting wizard shows window band, soil temperature and expected stand as a labelled estimate before dispatch.
- [ ] Calibration state changes seed-rate error and fuel visibly, not just a status chip.
- [ ] A thin or contaminated stand is traceable from the field card to the crop lot and the buyer.
- [ ] Replant is priced with seed, fuel and expected gain, and the first loss stays on the record.
- [ ] Seed consumption, repair and sale reconcile once in the ledger.

## Core dependencies (out of scope)

- Seed-rate error, emergence, frost gates, crusting and replant triggers are engine timing models; the UI displays them.
- Stand counts, yield factors and lot contamination are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No planter-specific tile: the six-machine fleet is a flat `Machines` list (`equipment-desk.tsx:653-666`) with a generic condition gauge, so calibration and fouling are invisible until the dossier is opened.
  - Seed lots carry no germination, moisture or contamination state in the UI (`crop-desk.tsx:441-463`); `seedLots` (`input-plan.ts:455`) returns product, quantity, unit, value and expiry only.
  - Population is computed after the fact (rate x acres) and shown as a gauge (`crop-desk.tsx:485-500`); the plant form has no population, depth or downforce input, so the student cannot set them.
  - No window strip: the optimal/late/void bands are not drawn anywhere, and the planting deadline is only a kind and a day count in the journal (`journal-panel.tsx:380-382`).
  - Stand evidence has no gaps/doubles map and no target comparison; `field-stand-card.tsx:206-237` shows emerged plants and crust loss only.
  - Replant is not priced: the button says "Costs a second planting pass" with no seed, fuel or expected gain, and no comparison of leave versus replant (`field-stand-card.tsx:241-257`).
  - Calibration has no visible consequence on the planter card or in the planting preview; the table only lists kind, last day and days since (`equipment-desk.tsx:979-1039`).
  - No clean-implement entry in the catalog: `action-catalog.ts` has plant, till and machine-market actions but no cleanout action.
  - No frost/cold-soil gate in the planting flow; agronomy hints are on the field desk (`field-desk.tsx:160-229`), not in the confirm step.
  - No seed-lot "used on fields" list; the lot card is a flat product row.
  - No rejected-configuration display in the cockpit beyond the generic receipt (`journal-panel.tsx:160-197`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
