# Label-compliant applicator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/84-label-compliant-applicator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Pest and Crop desks publish a real label catalog, the Crop desk lists PHI/REI/buffer/resistance per label record, the Sprayer care card shows a label pre-flight for the first field, and the spray tool enforces hard gates; but there is no Spray desk, no gate summary with Blocked/Warned/Priced/Not-enforced words, no buffer map with required versus actual distance, and no consequence panel or started-clock view.

## What the prompt asks for

- Read before booking: crop and stage, product inventory, rate units, wind, buffer distance, bloom and pollinators, PHI/REI/plant-back clocks and resistance history.
- Consult the label: crops, stages, rates, buffers, pollinator notes, re-entry, plant-back and resistance group, coherent and visible.
- Understand the gate: whether each condition blocks, prices, warns or is not enforced at all.
- Handle zones and whole fields with the same legal checks.
- Live the consequences: re-entry closure, a safety block, drift complaints, efficacy loss, resistance and the PHI at harvest.
- Close the season: yield, cost, standing and penalties reconciled.
- A Spray desk with Label card, Field conditions, Buffer map, Gate summary and Consequence panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Label card with rules | partial | partial | partial | `ProtectionLabelCatalogPanel` `pest-desk.tsx:1948-2066`; catalog `pest-plan.ts:499-560` |
| Crops, stages, buffer, resistance on the label | partial | partial | partial | label entries `pest-desk.tsx:1970-2010`; stage ladder `:2049-2052` |
| Field conditions (wind, stage, buffer) | partial | partial | partial | spray-stop line `field-desk.tsx:1300-1316`; environment board `:1197-1326`; wind in triage `pest-triage-wizard.tsx:127-135` |
| Buffer map, required versus actual | no | no | no | label buffer `pest-desk.tsx:1979`; actual distance in the pre-flight `sprayer-hygiene-card.tsx:182-190`; no map |
| Gate summary with status words | no | no | no | refusals are codes explained by `language.ts:154-158`; no pre-flight list |
| Re-entry, PHI and plant-back clocks | partial | partial | partial | PHI/REI static rows `crop-desk.tsx:1194-1213`; plant-back in pre-flight `sprayer-hygiene-card.tsx:203-210`; gates `application-constraints.ts:305-335` |
| Resistance history and warning | partial | partial | partial | resistance row `crop-desk.tsx:1204`; `resistancePenaltyPct` `application-constraints.ts:500-519` |
| Zone versus whole-field parity | partial | partial | partial | zone board `field-desk.tsx:510-610`; `ZONE_WORK_HINT` on spray `field-work.ts:375` |
| Strict versus standard label mode explained | no | no | no | strict flag shown in pre-flight `sprayer-hygiene-card.tsx:215-218`; the policy split `application-constraints.ts:181-206` is not explained |
| Spray triage before the form | yes | n/a | n/a | `pest-triage-wizard.tsx:238-299` |
| Re-entry consequence after the pass | no | partial | partial | REI is engine state (`application-constraints.ts:325-334`); no started-clock panel |
| Season reconciliation of spray outcomes | no | no | no | no spray rows in `season-recap.ts` |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no Spray desk. The label catalog sits on the Pest desk (`pest-desk.tsx:1948-2066`) and the spray pre-flight sits on the Equipment desk's Sprayer care card (`equipment-desk.tsx:838-842`), far from the spray form (`action-catalog.ts:231-238`); the player reads the label in one place and books in another.
- The label panel and the spray tool tell different stories about how much the label bites: the panel presents magnitudes as reference while the tool treats PHI/REI/plant-back/buffer as hard gates (`field-work.ts:374`); nothing player-facing explains the split between standard and strict mode (`application-constraints.ts:181-206`).
- No gate summary exists. A refusal returns a code (`LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, drift codes at `field-work.ts:402-459`) and a plain-language explanation (`language.ts:154-158`), but there is no pre-flight list of every check with Blocked / Warned / Priced / Not enforced.
- There is no buffer map and no required-versus-actual distance view, though both values exist (`pest-desk.tsx:1979`; `sprayer-hygiene-card.tsx:182-190`; `application-constraints.ts:335-349`).
- The pre-flight covers only the first field (`protocol.ts:4007-4020` comment; `observation.ts:2551`), so a multi-field farm sees one field's label state.
- No re-entry clock panel: hours since application is printed (`sprayer-hygiene-card.tsx:199-202`) but there is no closure with the crew blocked until it ends.
- PHI appears as a static day count per label record (`crop-desk.tsx:1197-1200`); there is no remaining-days clock tied to the harvest card.
- No per-zone annual rate used, though zones are accepted (`field-work.ts:376-380`).
- Resistance warning exists only as a row (`crop-desk.tsx:1204`); the rotation alternative is not named.
- No spray consequence panel and no season reconciliation of spray cost, efficacy, standing and resistance.
- The spray form exposes only machine, operator, product and rate (`action-catalog.ts:231-238`); boom width, zone and setup inputs are buried as optional raw arguments (`action-fields.ts:552-564`; `action-dialog.tsx:623-692`).

## Proposed UX

- **Spray desk (one card reached from the field card):** Label card, Field conditions, Gate summary and Consequence panel in a single column; the Book button sits at the bottom of the gate summary.
- **Label card:** product name and a source chip, crops, stage window, rate range with units, buffer, pollinator note, PHI/REI/plant-back, resistance group; long sections collapse and the stage ladder is a ribbon.
- **Field conditions:** crop and stage on the ladder, GDD, wind speed and direction arrow, buffer distance to the nearest sensitive area, bloom status, soil moisture and trafficability.
- **Gate summary:** one row per check with a status word and a one-line reason - Blocked (re-entry active), Warned (bloom and pollinators), Priced (over-rate), Not enforced (a rule this run does not check). Every row cites its label line.
- **Buffer map:** the field, the sensitive neighbour, the required ring and the actual distance, plus a text list; a shorter boom or another zone is offered inline.
- **Zone picker:** whole field or named zone with the annual rate used so far.
- **Consequence panel:** re-entry hours, safety block, complaint risk, efficacy and resistance after the pass, and the PHI date.
- **Primary flow:** field card -> pest triage -> spray form -> gate summary -> book -> consequence panel -> journal.
- **Progressive disclosure:** the label card collapses to its product header; the gate summary is the only always-open list.

## Data and server needs

- `SprayLabelCheckView` already publishes stage, product, rate, annual applied, distance to sensitive, buffer, harvest day, hours since application, plant-back elapsed/required, mode of action and strict flag (`protocol.ts:4007-4020`); render it as the gate summary and extend it per field rather than only the first field.
- `get_spray_stop_status` returns the work-window verdict and stop-rule breach (`observability.ts:2821-2860`); surface it beside the gate.
- The label catalog is already a desk projection (`pest-plan.ts:499-560`).
- Per-zone annual applied rate needs a projection from the zone commit records; if absent, show an honest unavailable state.
- The spray tool's data payload should name each gate it passed or priced so the consequence panel is not guessed.

## Accessibility

- The label is readable text with a rules table, not a scanned image; long sections collapse (`pest-desk.tsx:2011-2066` is already structured).
- Rates show both units where the product uses them, with tabular figures.
- Status words accompany every colour: Blocked, Warned, Priced, Not enforced.
- The buffer map has a text list of distances; the wind arrow carries direction and speed.
- Reduced motion removes map transitions while distances and gates remain.
- 360 px: the label card, gate summary and buffer list fit one column, the label table scrolling inside itself; 44 px targets on Book and each gate detail toggle; axe has no serious/critical violations on the desk and with the form open; each gate row's accessible name includes the status word it visibly shows.

## Player mental model and learnability

- **Prerequisites:** products have rules and crops have stages.
- **Likely misconception:** that a checker's first refusal equals the tool's behaviour, or that a warning is a block. The gate summary separates blocked, warned, priced and unenforced.
- **First success:** booking a fully compliant pass that works without a complaint.
- **Teaching order:** read the label -> check conditions -> book -> handle a refusal -> harvest after PHI.
- **Safe practice:** practice mode; the first passes are on a forgiving field, and a refusal never destroys the crop.

## Usability risks

- **A warning is read as a block, or a block as a warning** - prevention: an explicit status word and icon per row; recovery: the reason detail and the next valid action.
- **The buffer is guessed** - prevention: the map shows required and actual; recovery: a smaller boom or another zone.
- **The PHI is forgotten at harvest** - prevention: the harvest card carries the PHI clock; recovery: the gate refuses early harvest and says how long remains.
- **A rule is assumed enforced when it is not** - prevention: "not enforced in this run" is stated; recovery: no false confidence.
- **A refusal is read as a product ban** - prevention: the refusal names the single condition; recovery: fix it and rebook.
- **The Book button is disabled with no visible reason** - prevention: the blocking gate row is named beside the button; recovery: the row links to the field or clock that fixes it.
- **A missing buffer distance reads as zero metres** - prevention: the map says "distance not measured", never 0 m; recovery: the buffer check recomputes from field geometry.
- **The re-entry clock is read as a suggestion** - prevention: it is shown as a closure with the crew blocked until it ends; recovery: the gate links the clock and the crew schedule.

## Emotional experience and pacing

- **Before:** focus - the label is in front of you.
- **During:** careful reading and a satisfying checklist of green statuses.
- **After:** confidence when the pass is clean; a lesson when it is refused.
- **Peak and ending:** the peak is a legal pass that visibly works; the ending is the resistance and season summary. Remove arbitrary rules: every gate cites its label line.

## Juice and feedback moments

- **Gate passes** (level 1): each check row settles to Pass in order and the Book button enables; reduced motion: static rows; sound: none.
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
- [ ] No raw tool name, JSON, product id or field id appears on the Spray desk or in the gate summary; the label reads as rules with their label lines.
- [ ] Rate is bounded by the label maximum with its unit and a default; zone is a picker; the boom width change updates the buffer figure live.
- [ ] The gate summary shows every check's status and current value (wind, buffer, stage, clocks) beside the choice, and the deal - cost, re-entry, PHI - before booking.
- [ ] Booking ends in a receipt with the re-entry clock and PHI date; a refusal keeps the typed values and names one rule to fix.
- [ ] A missing measurement is worded as "not measured", never shown as 0.
- [ ] The desk and form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a short buffer blocks the booking with the required and actual distance shown, and a warned bloom gate is still recorded as warned on the receipt.

## Core dependencies (out of scope)

- The label table, stage ladder, buffer geometry and REI/PHI/plant-back clocks are engine authority (`application-constraints.ts`).
- Drift deposition, resistance accumulation and complaint risk are engine/weather models (`application-constraints.ts:43-103, 463-484`).
- Spray efficacy, coverage and over-application pricing are engine rules.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
