# Self-propelled sprayer - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the sprayer's care loop is well surfaced (tank residue per machine, stored product with shelf life, a label pre-flight, pollinator notices, rinsate disposal, contamination and boom spills in `sprayer-hygiene-card.tsx:21-489`), and the Crop protection drawer now has Decide/Compare/Review views with cost, efficacy, resistance, a bloom-spray hazard and a plant-back clock (`pest-desk.tsx:1390-1664`) - but the spray decision itself is still the generic field-work form: wind, buffer, PHI/REI, bee hazard and applicator certification are never assembled into one pre-flight, and an uncalibrated pass posts its waste to the inbox instead of stamping the field (`machinery-system.ts:1277-1311`). What moved since the previous report: the drawer's compare view is a real three-way option card (spray / release / wait) and the care card has a per-label pre-flight. What is still missing: a wind gate on the Spray button, a rate bound, a certification chip and a spray-specific receipt. New this run: the pre-flight label block is published for the first field only (`protocol.ts:4511`), and the shared number input is 40 px tall, not 44 (`action-inputs.tsx:398`).

## What the prompt asks for

- Acquire and run the self-propelled sprayer as the backbone of crop protection, treating the 35-day lead as a planning constraint.
- Make certification and calibration first-class gates: certified applicator, WPS handler, spray-hand specialty, boom calibration with its 180-day clock.
- Show wind, drift, buffer and bee hazard before a pass, with Spray disabled and a named reason when unsafe, overridable only with an explicit acknowledgement where legal.
- Show the cost of an overdue calibration as over-application, overlap waste and a drift notice - a named consequence, not a badge.
- Keep the machine's wear, fuel, repair, service and resale/NAV legible.
- Guided Farm: a Machinery Shop card, a Spray Plan card on fields with pest pressure, a certification chip on the crew panel.
- Manual: spray work order, calibration panel, drift check dialog, refuel, repair and auction.
- AI cockpit: spray decisions with wind, certification, calibration state and the crop-protection outcome.
- Failure recovery: no certified applicator (queue, do not lose the order), wind too high (wait window or contractor), overdue calibration (allowed, consequences pre-shown), empty tank, breakdown, lien-blocked sale, rollback without consuming chemical or cash.
- Workers and automation: bound applicator, contractor fallback, sprays staged by window, advisor warnings, copilot proposal for approval.
- Accessibility: wind as a number plus a labelled band (never colour alone), announced warnings, keyboard path, tabular numbers, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with prices, capability and 35-day lead | partial | partial | no | Dealer row shows tier, boom width, new/used/lease, lead and capabilities (`shop-dialog.tsx:121-188`); compare table shows delivery and cash after (`:453-574`); NAV impact is explicitly deferred (`:539-542`); 35 days is `equipment.json:192` |
| On-order tracking against a pest window | partial | partial | no | Delivery window with days left (`equipment-desk.tsx:1578-1608` via `machine-dossier.ts:1338-1363`); no calendar or window being missed |
| Certified applicator and WPS handler as a visible gate | partial | partial | no | Spray requires both certifications plus the `spray_hand` specialty (`field-work.ts:375`); crew certifications are listed (`workforce-panel.tsx:112-116,151-153`; `people-desk.tsx:1470-1483`); no chip on the spray plan |
| Calibration age, due date, overdue chip and consequence | yes | partial | no | Calibration board with interval, due day, days left, overdue tone, consequence and a Calibrate CTA (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783-857`); sprayer interval 180 days (`calibration.ts:80`) |
| Wind, drift, buffer, PHI/REI and bee hazard before the pass | partial | partial | no | Label catalog card has max rate, wind cap, PHI, REI, rainfast, buffer, stage window and bloom flags (`pest-desk.tsx:1968-2073`); today's wind in triage (`pest-triage-wizard.tsx:124-133,265-275`); field drift codes (`field-desk.tsx:1057-1062,1104-1124,1302-1316`); the spray form asks only machine, operator, product and rate (`action-catalog.ts:234-243`; `action-fields.ts:565-577`) |
| Named reason and disabled Spray when unsafe | partial | partial | no | The engine computes the drift decision and refuses with code, risk, tolerance and detail (`field-work.ts:389-416`); the form is not pre-checked, so the refusal arrives after submit |
| Deal before commitment: chemical, fuel, hours, round cost, cash after | partial | partial | no | Generic Details -> Review with dry-run preview and hash (`action-dialog.tsx:506-588`); settlement line items when the tool returns them (`:1136-1225`); no spray-specific cost stack (`action-summary.ts:466-483` has no spray case) |
| Pass receipt with hectares, litres, efficacy, waste, drift stamp | partial | partial | no | Receipt stage with do-another (`action-dialog.tsx:1043-1134`); generic outcome banner, no spray ticket |
| Drift notice persisted on the field | no | no | no | The uncalibrated pass posts an inbox notice (`machinery-system.ts:1277-1311`); no field-level drift record is published |
| Sprayer hygiene, stored product, rinsate, pollinator notices | yes | partial | no | Care card with machines/residue, stored product, notices, rinsate, contamination and boom spills (`sprayer-hygiene-card.tsx:21-489`); projection `protocol.ts:4504-4523` |
| Refuel, repair, service, resale and auction | partial | partial | no | Fuel gauges (`equipment-desk.tsx:854-1075`), service marker (`:1610-1654`), auction dependants (`:1990-2031`), fuel desk (`protocol.ts:3392-3408`); auction shows no hammer/net |
| Contractor fallback from a blocked spray | partial | partial | no | Contractor desk exists in the office (`office-dialog.tsx:181-184,285`); the blocked spray dialog does not offer it |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The Spray button is blind to wind. The engine's drift decision (`field-work.ts:389-416`) is only seen after submit; the form (`action-fields.ts:565-577`) has no wind number, band or product cap, and the Crop protection drawer does not show wind either (`pest-desk.tsx:1535-1604`).
- The label facts exist twice and neither is the decision. The reference card (`pest-desk.tsx:1968-2073`) lists caps and intervals, and the care card's label pre-flight (`sprayer-hygiene-card.tsx:163-254`) reads the observation block - but the spray dialog has no PHI/REI date, buffer distance or bee-hazard chip.
- The pre-flight is for the first field only: `SprayLabelCheckView` is documented as "the observation's published label inputs for the first field" (`protocol.ts:4511`), so it can describe a different field than the one being sprayed.
- Rate is unbounded: `rate_l_ac` has `min: 0` and no max, step or tank-limited ceiling (`action-fields.ts:566`), though the engine enforces the label max (`field-work.ts:423-438`).
- No certification chip before the pass. The crew ledger and training exist (`people-desk.tsx:1470-1483`), but nothing on the spray plan says "no certified applicator", and the order is refused rather than queued.
- `sprayStop` is typed and rendered by the field desk (`field-desk.tsx:1057-1062,1104-1124,1302-1316`) but it is not in `MachineView` or `DealerMachineView` (`protocol.ts:3370-3389,3449-3504`); the row shows a raw work-window code, not a labelled window.
- No drift record on the field: contamination and boom spills are persisted (`protocol.ts:4480-4497`), but a plain drifted pass has no field stamp to inspect.
- The 35-day lead is not a planning surface: the shop row shows it (`shop-dialog.tsx:169-173`) and the dossier draws the delivery window (`equipment-desk.tsx:1578-1608`), but no surface says which pest or PHI window the delivery misses.
- No post-pass efficacy ticket: the work-order desk shows status (`work-orders-desk.tsx:127-146`), not chemical used, efficacy, overlap waste and drift in one receipt.
- Auction is blind: dependent orders, fields and same-capability machines are listed (`equipment-desk.tsx:1990-2031`), but no hammer estimate, commission, transport or net appears before listing (`machinery.ts:1819-1837`).
- The 400 L in the prompt is the diesel tank in the catalog (`equipment.json:193`); no spray-tank capacity is published (`protocol.ts:4426-4439` has residue, not tank litres), so it cannot be shown as chemical capacity.
- (new) The shop header says "orders arrive next morning" (`shop-dialog.tsx:310-313`) while this machine carries a 35-day lead, and the buy receipt flavour says it is "on your fleet" (`action-dialog.tsx:1037`).
- (new) T3 purchase requires equipment training (`registry/machinery.ts:853-865`), but the shop card does not say so; the only text is `You do not yet qualify for that tier` (`language.ts:955-956`).
- (partly fixed) The Crop protection drawer now has Compare (three option cards with cost, efficacy, resistance note) and Review (resistance factor, plant-back clock) views (`pest-desk.tsx:1574-1660`) - the spray decision is no longer only a list, but the gates are still absent.

## Proposed UX

- **Shop > Machinery > Self-propelled sprayer card**: "T3 · 36.6 m boom · 12 L/h", $140,000 new / $73,500 used / $3,150/mo lease, "Special order - arrives in 35 days", "sprays and transport", plus a certification chip reading "Needs a certified applicator" with a link when the crew cannot staff it, and a training chip for the T3 gate. The compare row adds "days until delivery vs your next pest window".
- **Spray Plan card** on a field with pest pressure (Pest desk, beside Pressure/Threshold): target pest and product, a wind gauge with safe/caution/unsafe bands against the product cap, buffer distance and nearest sensitive site, PHI and REI dates, bee-hazard chip, expected efficacy, chemical litres and cost, fuel and hours. Primary verb `Plan spray`; secondary `Wait for window` and `Hire a contractor`.
- **Drift check dialog** as the review step: one row per gate - certified applicator, calibration current, wind, buffer, PHI, REI, bee hazard - each with a green tick, an amber advisory or a red block and a plain reason. Wind reads "6 kph from the south-west · cap 16 kph for this product" with the needle in its labelled band. When a gate blocks, the footer replaces `Spray` with the real exits: `Wait - best forecast day N`, `Calibrate now`, `Book a contractor`.
- **Confirm sheet**: product and rate, acres, litres drawn, chemical cost, fuel, applicator hours, round cost, cash after, machine and operator, PHI date, and "harvest is blocked until day N" when the PHI crosses a harvest window. Estimates are labelled as estimates.
- **Pass receipt**: hectares sprayed, litres used, efficacy, overlap or over-application waste as a line item, drift verdict, fuel, hours, wear, and a link to the field record, with `Spray another field`.
- **Field drift stamp**: a dated entry with the cause (uncalibrated, wind, buffer), neighbour-complaint risk if any, and an explicit "cleared by a later clean pass?" state rather than silent decay.
- **Machine card**: condition ring, diesel gauge, rated burn, service countdown, calibration chips per kind with due day, mounted boom/nozzle setup, bound spray orders, resale and book value, and a `Spray history` expander of the last passes.
- **Certification card** in the crew panel: applicator and WPS handler status per worker, the spray_hand specialty, and a `Train` action that opens `manage_workforce` with the exam preselected.
- **Auction card**: hammer estimate, commission, transport, relist fee, lien state and net estimate before listing; the settlement reconciles each line.
- Primary flow: Shop > Machinery -> order with lead warning -> on-order countdown -> delivery -> certify and calibrate -> pest alert -> Spray Plan -> drift check -> confirm sheet -> receipt -> drift/refuel/service -> resale review.

## Data and server needs

- Project the engine's drift geometry and spray work-window verdict into `TurnContext.fields` or a typed `SprayPlanView`, so the planner can draw wind, buffer and nearest sensitive site instead of only the raw refusal in the inbox (`field-work.ts:389-416`).
- Publish the per-field label block, not only the first field's (`protocol.ts:4526-4541`, especially `:4511`), with the selected field's stage and PHI/REI clocks, so the dialog can name which gate applies.
- Project applicator readiness: worker certifications and specialties for the spray operation plus the enabling `manage_workforce` action, so the chip is actionable (`field-work.ts:375`).
- Add a typed `SprayPlanView` with wind now and forecast band, buffer, nearest sensitive distance, bee-hazard state, PHI/REI dates, expected efficacy, litres, cost, fuel, hours and machine/operator binding.
- Return the drift decision as data in the spray dry run (code, risk, tolerance, detail), not only as a refusal payload.
- Persist a drift record with field, day, product, cause, magnitude and complaint path, and project it to the field record.
- Surface `cancel_machine_order` on the on-order card with its terms, and project dealer lead time against the next relevant crop window.
- Project the dealer auction quote (hammer, commission, transport, relist, lien, net) into the listing preview (`machinery.ts:1954-2010,2106-2125`).
- No new route: the session context already carries machines, sprayer hygiene and pest labels; keep seed redaction in `observation.ts`.

## Accessibility

- Keyboard path through planner, drift check and confirm; Escape closes the planner back to the field card with focus returned, matching the discard-prompt discipline of `action-dialog.tsx:262-271`.
- Wind is always a number plus a labelled band and an icon, never colour alone; the band text updates instantly under reduced motion (`global.css:216-222`).
- The Spray/Wait/Contractor row needs 44 px targets: the shared number input is `min-h-10` = 40 px on small screens (`action-inputs.tsx:398,646,749,856`), so this must be raised, not assumed.
- Every gate row announces its state in text (`aria-live` on the review summary), and a blocked Spray's accessible name includes the disabled reason.
- At 360 px the planner stacks field, gates and deal into one column with no horizontal overflow (a target, not an evidenced result in this static audit).
- Tabular figures for rate, litres, cost and wind (`equipment-desk.tsx:211`); reduced motion keeps the needle static and the numbers final (`global.css:216-222`).

## Player mental model and learnability

- **Prerequisites:** the student can read a pest alert, knows a field carries pest pressure, and understands that a sprayer needs a certified applicator and a calibrated boom.
- **Likely misconception:** spraying as soon as pests appear is always right. Wind bands, bee hazard, PHI/REI and the 180-day calibration can make a pass illegal or wasteful, so every gate must be visible before Spray.
- **First success:** plan one spray on a pressured field, pass the drift check, and see efficacy and cost on the same card.
- **Teaching order:** pest alert, applicator certification, calibration, wind/drift/label gates, contractor comparison, then machine wear and service.
- **Safe practice:** a preview can be cancelled without consuming chemical or cash, and a contractor quote is a no-equipment fallback while the student learns.

## Usability risks

- **Overriding an unsafe wind warning** - prevention: Spray is disabled with a named reason and any override needs an explicit acknowledgement; recovery: cancelling returns to the planner with chemical, cash and hours untouched.
- **Treating the "Overdue" calibration chip as cosmetic** - prevention: the board states the drift and over-application waste it causes (`machine-dossier.ts:436-453,783-857`); recovery: one-click Calibrate resets the 180-day clock and shows the new expiry date.
- **Trusting a contractor quote as the final number** - prevention: the quote is labelled an estimate with its basis (acres, product); recovery: the settled invoice appears beside it in the journal.
- **Reading a stale or missing wind reading as calm** - prevention: an unmeasured wind says "wind not measured", never 0 kph, and a stale reading carries its age; recovery: refresh or wait, and the Spray gate re-evaluates.
- **Getting stuck in the drift-check dialog** - prevention: Escape closes it and focus returns to the Spray button; recovery: cancelling leaves chemical, cash and hours untouched.
- (new) **Trusting the first-field label pre-flight for another field** - prevention: the panel names the field its numbers belong to (`protocol.ts:4511`); recovery: opening the label card for the selected field.

## Emotional experience and pacing

- **Before:** urgency and responsibility - aphids rising, wind picking up, calibration quietly ageing.
- **During:** careful focus on the drift check, with mild tension at the bee-hazard and PHI gates.
- **After:** relief on a clean pass; honest accountability, not shame, when a drift notice or waste posts.
- **Peak and ending:** the drift check resolving green is the peak; the efficacy and waste ticket is the ending. Remove the smugness of bulldozing a warning.

## Juice and feedback moments

- **Drift check settles** (level 1): the wind needle eases into its labelled band and the buffer ring closes; reduced motion: band text updates instantly; sound: none.
- **Pass completes** (level 2): boom sections sweep the field map and efficacy counts up to the settled value; reduced motion: final values with a field highlight; sound: soft pump-off, opt-in.
- **Drift notice stamped** (level 1): an amber stamp lands on the field record with the reason, using the existing `fb-stamp` vocabulary (`global.css:155-186`); reduced motion: static stamp; sound: none.
- **Overdue calibration chip** (level 1): the chip pulses once in amber via `fb-pulse-dot`; reduced motion: static chip; sound: none.

## Open questions

- Does the 400 L diesel tank actually force a refuel decision on a typical field, or is it busywork?
- Which gate - wind, PHI or bee hazard - blocks a first spray most often, and is it best explained on the field card or in the planner?
- Should a drift notice clear after a later clean pass, or stay as a permanent record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Certification and calibration are visible gates with plain explanations.
- [ ] Wind, drift, PHI/REI and bee hazard are previewed before confirmation.
- [ ] An overdue calibration produces a visible waste line and a drift notice.
- [ ] A blocked spray offers wait, calibrate or contractor options.
- [ ] Rate is bounded by the nozzle range with a unit label and a tank-limited maximum, and wind is never colour-only.
- [ ] The deal - chemical, fuel, hours, round cost, cash after - is visible before Spray is pressed, with estimates labelled.
- [ ] The pass ends in a receipt stage with a do-another action, and a drifted pass shows its notice there.
- [ ] An unmeasured wind never renders as calm, and a test names that behaviour.
- [ ] At 360 px the planner has no horizontal overflow, and axe is clean for serious/critical issues with the drift dialog open.
- [ ] The label pre-flight identifies the field it describes, and the gate uses that field's numbers.

## Core dependencies (out of scope)

- Certification requirements, calibration intervals and over-application postings are engine rules (`calibration.ts:76-90,174`; `machinery-system.ts:1210-1312`).
- Drift tolerance and bee-hazard conditions are server-side checks (`field-work.ts:389-438`).
- Delivery lead and used condition are catalog values (`equipment.json:169-193`).
- Spray-tank capacity does not exist in the catalog or protocol; only the diesel tank and residue state are published (`protocol.ts:4426-4439`).
