# Label-compliant applicator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/84-label-compliant-applicator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk shows pressure thresholds, stage/window facts, plant-back and resistance history, and the engine has a real label gate with buffer, pollinator, PHI/REI and strict mode, but there is no label card, gate summary, buffer map, zone picker or consequence panel, and the engine's ready-made gate inputs and drift geometry are not projected.

## What the prompt asks for

- A Spray desk with a Label card, Field conditions, Buffer map, Gate summary and Consequence panel, plus suggestion cards and journal/inbox results.
- Crop and stage, product inventory, rate units, wind, buffer distance, bloom and pollinators, PHI/REI/plant-back clocks and resistance history read before booking.
- Every product's label consulted: crops, stages, rates, buffers, pollinator notes, re-entry, plant-back and resistance group, coherent and visible.
- The gate understood: whether each condition blocks, prices, warns or is not enforced at all.
- The same legal checks at creation and activation, per zone as well as whole field.
- Consequences lived: re-entry closure, a safety block, drift complaints, efficacy loss, resistance, and the PHI at harvest.
- The season closed with yield, cost, standing and penalties reconciled.
- Manual field-work tools (scout, label, spray, verify) with schema forms and field pickers; an AI view of label reads, spray bookings and rejected calls.
- A preview listing every check and its status before confirm, warnings for bloom, wind, buffer, PHI and resistance, and honesty about which rule is enforced versus advisory.
- Readable label text, both rate units, status words with every colour, a text buffer list, a wind arrow with direction and speed, reduced motion.
- Progression from one field and product to a resistance plan and a rejection-free season.
- Every refusal in the journal with a plain-language reason and the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Label card with product rules and a "source: label" chip | no | partial | no | `get_crop_protection_label` is a read tool (`registry/w3-read-tools.ts:224-268`); the Pest desk shows generic hints only (`pest-desk.tsx:360-395`) |
| Field card with crop, stage, GDD, wind, buffer distance, bloom, moisture, trafficability | partial | partial | no | `pest-desk.tsx:225-227,377-394` shows stage/window facts and a GDD advisory; wind appears only in triage review (`pest-triage-wizard.tsx:126-135`); no buffer, bloom or trafficability |
| Gate summary with Blocked / Warned / Priced / Not enforced per row | no | no | no | The engine gate exists (`application-constraints.ts:557-644`); `labelGateInputs` (`observe.ts:387-410`) carries `reasons` and `strict` but is not projected (`sessions/observation.ts:610-652`) |
| Buffer map with required ring and actual distance | no | partial | no | `DriftGeometryReadout` publishes buffer, setback, nearest target and deposition (`observe-views.ts:490-500,532`) but no component reads it; `get_drift_risk` is a Manual tool (`registry/community.ts:1864`) |
| Zone picker with per-zone annual rate used | no | partial | no | `spray_field` accepts zone scope (`registry/field-work.ts:369-400`, `ZONE_SCOPE_PROPERTIES`) but the guided dialog never offers zones |
| Consequence panel: re-entry, safety block, complaint risk, efficacy, resistance | partial | partial | no | Resistance history renders (`pest-desk.tsx:720-727`; `pest-plan.ts:337-402`); no re-entry clock, complaint risk or efficacy line |
| Rate field showing the label maximum | partial | partial | no | The generic form shows a rate input; `spray_field` refuses `LABEL_RATE_EXCEEDED` (`registry/field-work.ts:445-460`) but the maximum is never displayed before submit |
| PHI / REI / plant-back clocks visible and enforced | partial | partial | no | Window facts strip (`pest-desk.tsx:225-227,373-376`), plant-back window (`pest-plan.ts:595-630`), PHI glossary (`glossary.ts:141-147`); no clock with dates |
| Bloom and pollinator warning | no | no | no | Pollinator gating is engine-only (`application-constraints.ts:447-460,618`); no UI line |
| Resistance warning naming mode of action and an alternative | partial | partial | no | Resistance segments (`pest-desk.tsx:372`) and advice text (`pest-plan.ts:405-413`) exist; no alternative product is named |
| Book pass refusal with reason and next action | partial | partial | no | Generic outcome banner and code text; `language.ts:3-38` has no `LABEL_VIOLATION` or `BUFFER_SHORT` |
| Journal/inbox inspectable result | partial | partial | no | Local journal (`language.ts:132-152`); inbox for informational tools |
| AI view of label reads, spray bookings and rejected calls | no | no | partial | `AIScreen.tsx:74,806-820` is a job log; `decision-trace.ts` maps `spray_` to pest but shows no gate detail |

## Gaps

- **The gate inputs are dead on the client.** `observe.ts:387-410` publishes stage, product, rate, annual applied, distance to sensitive area, buffer, harvest day, REI hours, plant-back elapsed/required, mode of action, `strict` and `reasons`; nothing forwards them.
- **The drift geometry is dead on the client.** `DriftGeometryReadout` (`observe-views.ts:490-500`) has exactly the buffer map's data - buffer, setback, nearest target distance, deposition, wind-toward-sensitive - and appears in `projectEnvironmentalDerived` (`observe-views.ts:532`) without a renderer.
- **No label card.** The label table is reachable only by calling a read tool in Manual; the guided desk shows whatever scalar fields the record happens to carry.
- **No gate summary.** The distinction that prevents "why did it let me do that?" - blocked vs warned vs priced vs not enforced - exists in engine code (`application-constraints.ts:116-157,557-644`) but not on screen.
- **No buffer map or zone picker.** Zones exist in the tool schema but not in the guided flow, so the same legal checks per zone are invisible.
- **No PHI/REI clock.** The facts strip is keyword-matched from record fields (`pest-desk.tsx:225-227`), not a clock with an end date.
- **No pollinator line** even though bloom gating is enforced (`application-constraints.ts:618`).
- **No resistance alternative.** The advice names rotation but not a product with a different mode of action.
- **No spray hint beyond a generic line.** `hints.ts:10-11` says "Check the label, wind and the harvest interval" with no link to the label.
- **Glossary holes** for buffer, REI and plant-back (PHI exists).

## Proposed UX

- **Spray desk (Pests tab):** a five-card layout - Label, Field conditions, Buffer, Gate summary, Consequences - with the Gate summary always visible beside the Book button.
- **Label card:** a product picker; grouped rules (crops, stages, rate range with units, buffer, pollinator note, REI, PHI, plant-back, resistance group); a `source: label` chip; long sections collapsed behind `More` with the first lines always open.
- **Field conditions:** stage on the ladder with the current rung marked, GDD progress, a wind arrow with speed and direction, bloom state, soil moisture and trafficability as words.
- **Buffer map:** the field outline, the sensitive neighbour, the required ring and the actual distance, with a `Map | List` toggle; shortfall is stated in metres ("18 m short").
- **Gate summary:** one row per check with an icon, a status word (`Blocked`, `Warned`, `Priced`, `Not enforced`) and a one-line reason citing the label line; blocked rows come first and the Book button is disabled with the reason until they clear.
- **Zone picker:** `Whole field | Zone`, with the zone's acres and annual applied rate used so far shown beside it.
- **Consequence panel:** re-entry clock, PHI date, plant-back date, resistance band with an alternative mode of action, and a complaint-risk line labelled as an estimate.
- **Strict toggle:** `Standard | Strict label` explained in one line; the summary marks which rules are advisory in the current mode.
- **Flow:** Pests -> Spray -> pick field -> pick product -> read the label -> check conditions -> fix blocked rows -> preview -> book -> see the pass and clocks -> harvest after PHI.

## Data and server needs

- Add a typed `spray` slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`): the existing `labelGateInputs` (`observe.ts:387-410`) and `driftGeometry` (`observe-views.ts:490-500`), plus the label table from `get_crop_protection_label` (`w3-read-tools.ts:224-268`) or the same `CROP_PROTECTION_LABELS` authority.
- Publish the stage ladder and REI modes once, as the read tool already does.
- Expose zone scope and per-zone annual applied rate on the field projection.
- Extend `PreviewResult.details` for `spray_field` with rate versus max, buffer required/actual, stage verdict, PHI/REI/plant-back dates, resistance band and each gate's status word.
- Add `LABEL_VIOLATION`, `BUFFER_SHORT`, `POLLINATOR_ACTIVE`, `REI_ACTIVE` and `PHI_ACTIVE` to `language.ts` with plain sentences and next steps.
- Give the spray action field, zone and product catalog targets so the dialog prefills from selection.
- Project re-entry and PHI stamps into `deadlines` so the journal carries them.

## Accessibility

- The label is readable text in a table, never a scanned image; long sections collapse and keep the first lines visible.
- Rates show both units where the product uses them (L/ac and lb/ac) with tabular figures.
- Status words accompany every colour: Blocked, Warned, Priced, Not enforced.
- The buffer map has a text list of distances; the wind arrow carries direction and speed in text.
- Keyboard path: Pests -> Spray -> field -> product -> gate rows -> Book -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:21-22`).
- Reduced motion removes map transitions but keeps distances and gates (`global.css:216-220`); sound is opt-in.
- 8th-grade copy; buffer, REI and plant-back explained on first use.

## Player mental model and learnability

- **Prerequisites:** products have rules and crops have stages.
- **Likely misconception:** that a checker's first refusal equals the tool's behaviour, or that a warning is a block. The gate summary must separate blocked, warned, priced and unenforced.
- **First success:** booking a fully compliant pass and seeing it work without a complaint.
- **Teaching order:** read the label -> check conditions -> book -> handle a refusal -> harvest after PHI.
- **Safe practice:** practice mode; the first passes are on a forgiving field, and a refusal never destroys the crop.

## Usability risks

- **A warning is read as a block, or a block as a warning** - prevention: an explicit status word and icon per row; recovery: the reason detail.
- **The buffer is guessed** - prevention: the map shows required and actual; recovery: a smaller boom or a different zone.
- **The PHI is forgotten at harvest** - prevention: the harvest card carries the PHI clock; recovery: the gate refuses early harvest.
- **A rule is assumed enforced when it isn't** - prevention: "not enforced in this run" is stated; recovery: no false confidence.
- **A refusal is read as a product ban** - prevention: the refusal names the single condition; recovery: fix it and rebook.

## Emotional experience and pacing

- **Before:** focus - the label is in front of you.
- **During:** careful reading and a satisfying checklist of green statuses.
- **After:** confidence when the pass is clean; a lesson when it is refused.
- **Peak and ending:** the peak is a legal pass that visibly works; the ending is the resistance and season summary. Remove arbitrary rules: every gate cites its label line.

## Juice and feedback moments

- **Gate passes** (level 1): each check row settles to pass in order and the Book button enables; reduced motion: static rows; sound: none.
- **Pass completes** (level 2): coverage fills to the settled value and the re-entry clock starts; reduced motion: final values; sound: a soft sprayer hiss, opt-in.
- **Resistance warning** (level 2): a calm amber card names the mode of action and an alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much label text should be shown before the student tunes out?
- Should warnings ever be hard blocks, or is the current split right?
- How do we teach the difference between a legal rule and an advisory without a lecture?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every gate row states whether it is blocked, warned, priced or not enforced.
- [ ] The buffer requirement and the actual distance are both shown before booking.
- [ ] The re-entry, PHI and plant-back clocks are visible and enforced at the right places.
- [ ] A zone pass and a whole-field pass receive the same legal checks.
- [ ] Harvest refuses inside the PHI and says how long remains.
- [ ] A resistance warning names the mode of action and an alternative.
- [ ] Any value the engine does not publish - a deposition figure, a complaint probability - shows an honest unavailable or estimate label.

## Core dependencies (out of scope)

- The label table, stage ladder, buffer geometry and REI/PHI/plant-back clocks are engine authority (`application-constraints.ts`); the UI displays them.
- Drift deposition, resistance accumulation and complaint risk are engine/weather models.
- Spray efficacy, coverage and over-application pricing are engine rules.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - **The gate inputs are dead on the client.** `observe.ts:387-410` publishes stage, product, rate, annual applied, distance to sensitive area, buffer, harvest day, REI hours, plant-back elapsed/required, mode of action, `strict` and `reasons`; nothing forwards them.
  - **The drift geometry is dead on the client.** `DriftGeometryReadout` (`observe-views.ts:490-500`) has exactly the buffer map's data - buffer, setback, nearest target distance, deposition, wind-toward-sensitive - and appears in `projectEnvironmentalDerived` (`observe-views.ts:532`) without a renderer.
  - **No label card.** The label table is reachable only by calling a read tool in Manual; the guided desk shows whatever scalar fields the record happens to carry.
  - **No gate summary.** The distinction that prevents "why did it let me do that?" - blocked vs warned vs priced vs not enforced - exists in engine code (`application-constraints.ts:116-157,557-644`) but not on screen.
  - **No buffer map or zone picker.** Zones exist in the tool schema but not in the guided flow, so the same legal checks per zone are invisible.
  - **No PHI/REI clock.** The facts strip is keyword-matched from record fields (`pest-desk.tsx:225-227`), not a clock with an end date.
  - **No pollinator line** even though bloom gating is enforced (`application-constraints.ts:618`).
  - **No resistance alternative.** The advice names rotation but not a product with a different mode of action.
  - **No spray hint beyond a generic line.** `hints.ts:10-11` says "Check the label, wind and the harvest interval" with no link to the label.
  - **Glossary holes** for buffer, REI and plant-back (PHI exists).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
