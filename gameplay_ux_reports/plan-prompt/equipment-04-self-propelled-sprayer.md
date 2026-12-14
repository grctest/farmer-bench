# Self-propelled sprayer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-04-self-propelled-sprayer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the spray action, a wind line in pest triage and a calibration stamp table exist, but certification, calibration intervals, drift/buffer, PHI/REI dates and the overdue-calibration consequence are never shown together before a pass, so the "crop doctor" gate fantasy is missing.

## What the prompt asks for

- Acquire and run a T3 self-propelled sprayer (400 L tank, 36.6 m boom, 14 ac/h, 12 L/h) respecting the 35-day lead.
- Make applicator certification and boom calibration first-class gates, not footnotes.
- Preview wind, drift, buffer, PHI/REI and bee hazard before every pass.
- Show the cost of an overdue calibration as over-application, overlap waste and a drift notice.
- Keep wear, fuel, repair and resale legible on a $140,000-class asset.
- Guided Farm: a Machinery Shop card, a Spray Plan card on pressured fields, a Certification chip on the crew panel.
- Manual: spray work order, calibration panel, drift check dialog, refuel, repair and auction.
- AI cockpit: spray decisions with wind, certification, calibration state and crop-protection outcome.
- Core loop: notice the pest alert and window, choose spray/wait/contractor/calibrate, confirm the drift and label preview, see efficacy and waste, then refuel/recalibrate/service.
- Failure handling: no certified applicator queues the order, high wind offers a window forecast or contractor, overdue calibration is allowed with consequences pre-shown, and every rejection rolls back.
- Accessibility: wind as a number plus a labeled band, announced icon-labelled warnings, a keyboard path, tabular numbers and reduced motion for the wind animation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray action bound to a machine and operator | partial | partial | partial | `spray_field` takes `machine_id` and `operator` (`action-catalog.ts:106-116`); the Equipment desk prefills ids from a selected machine (`equipment-desk.tsx:120-133,206-231`) |
| Shop card with sprayer spec, prices and 35-day lead | no | no | no | The Equipment shop tab is one generic "Buy machinery" button (`shop-dialog.tsx:124-133`); catalog values exist (`equipment.json:169-195`) |
| Wind shown before a pass | partial | no | no | Pest triage prints one wind number from today's weather (`pest-triage-wizard.tsx:127-135`); field wind warning in the dossier (`machine-dossier.ts:1232-1243`) |
| Wind bands, drift and buffer | no | no | no | Only the 5 m/s guideline constant (`machine-dossier.ts:936,1235-1241`); engine has label wind, drift and buffers (`application-constraints.ts:288-291,335-346,525-645`) |
| PHI / REI dates | partial | no | no | Triage echoes pest-record window fields by name (`pest-triage-wizard.tsx:126,267-276`) but computes no dates against the harvest ETA |
| Bee hazard | partial | no | no | Bloom note with an apiary/hive check (`pest-triage-wizard.tsx:185-207`); no chip in the spray form |
| Applicator certification as a gate | partial | no | no | A certification ledger exists for workers (`crew-plan.ts:628-644`); the spray flow never reads it |
| Calibration stamps | no | partial | no | Table of kind, last calibrated day and days since (`equipment-desk.tsx:979-1039`; `machine-dossier.ts:730-767`) |
| Calibration interval / overdue state | no | no | no | No interval in `MachineCalibrationView` (`protocol.ts:1055-1058`); the engine knows `calibrationOverdue` (`machinery-system.ts:1270-1290`) |
| Overdue consequence: waste and drift notice | no | partial | no | Engine posts over-application waste and a drift notice (`machinery-system.ts:1229-1310`); the UI shows neither before nor after |
| Contractor spraying fallback | partial | partial | no | Spraying quote and service label (`contractor-desk.tsx:38-55`; `crew-plan.ts:9-10`) but no comparison inside the spray dialog |
| Machine card: condition, hours, fuel, service, calibration | no | partial | no | Machine dossier and service sections (`equipment-desk.tsx:758-1074`); raw field list rather than a sprayer card |
| Persistent drift notice on the field | no | no | no | No component or projection carries a drift record |
| Sale shows net proceeds and NAV | no | partial | no | Auction check lists dependents only (`equipment-desk.tsx:1281-1322`; `machine-dossier.ts:639-696`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The spray form is a generic schema form: `spray_field` exposes `field_id`, `machine_id` and `operator` (`action-catalog.ts:106-116`), and nothing reconstructs the label gates (`maxWindMph`, `phiDays`, `reiHours`, `bufferM`, restricted-use certification) that the engine evaluates (`application-constraints.ts:209-263,371-377`).
- Certification is not a gate in the flow. The crew ledger knows certifications (`crew-plan.ts:628-644`) and the engine refuses restricted-use application without one (`application-constraints.ts:371-377`), but the spray dialog never says "no certified applicator" or offers training.
- Calibration is a passive table, not a panel: it shows a day and "days since" (`equipment-desk.tsx:1010-1036`) with no interval, no expiry date and no "Overdue" chip, even though the engine treats a missing or stale stamp as overdue and debits cash (`machinery-system.ts:1270-1310`).
- The drift/buffer idea has no visual: wind is one number in triage (`pest-triage-wizard.tsx:132-135`), with no safe/caution/unsafe band, no downwind sensitive-site direction, no buffer ring and no bee-hazard chip.
- PHI/REI are echoed as record keys, not resolved dates: the triage preview prints the raw window entry (`pest-triage-wizard.tsx:267-273`) without comparing it to the field's harvest ETA.
- No sprayer shop card, no tank/boom/burn comparison and no lead-time warning: the shop Equipment tab is a single button (`shop-dialog.tsx:124-133`), so the 35-day lead is invisible until the machine record has `leadTimeDays` (`protocol.ts:1037-1039`).
- The post-pass story is absent: there is no efficacy/cost/waste ticket, no drift notice stamp and no link from a waste line back to the calibration that caused it.
- The auction check shows dependents only (`equipment-desk.tsx:1281-1322`); hammer, commission, transport, lien and NAV delta are not shown before listing.
- Suggestions and hints stop at "check the label, wind and harvest interval" (`hints.ts:9-10`, `suggestions.ts:91-95`); no suggestion ever names a spray window, a calibration or a certification.

## Proposed UX

- **Equipment > Sprayer card** (selected machine): a compact header with boom width, 400 L tank, 14 ac/h, 12 L/h, condition ring, fuel gauge, service countdown and two gate chips - `Calibration: overdue 12 d` and `Applicator: certified` - each linking to its panel. A one-line cost strip reads "Overdue calibration: +18% chemical, +overlap waste, drift notice per pass" when true.
- **Spray Plan card** on a field with pest pressure: target pest with pressure, product picker, then a drift gauge whose needle sits in a labeled band (`Safe < 3 m/s · Caution 3-5 · Unsafe > 5`), a small compass showing the wind blowing toward or away from the nearest sensitive site (water, homes, hives), a buffer ring with distance, PHI/REI dates beside the harvest ETA, and a bee chip (`Bloom - hives within range`) when triage would raise it.
- **Drift check dialog** before confirming: a three-gate checklist - calibration (with days left), applicator certification, weather/label - each green, amber or red with a plain reason. The primary button is `Spray` and is disabled with the first failing reason; secondary buttons are `Wait for window` (next 7 days from `WeatherView.days`, best window highlighted) and `Hire contractor` (spraying quote with acres and per-acre basis).
- **Calibration panel**: one row per calibration kind with interval, last stamp, days remaining, an `Overdue` chip and the named consequence ("you are paying for over-application and overlap waste"). `Calibrate` is one click and the preview shows the worker-hours cost and the new expiry date (`machinery-logistics.ts:112-120`).
- **Certification card** on the crew panel: applicator and WPS handler rows with `Certified`/`Expires day N`/`Train` and the exam cost; the spray order queues with a "waiting for a certified applicator" badge instead of failing silently.
- **Post-pass ticket**: efficacy, chemical used, a waste split (`over-application`, `overlap`), fuel litres, engine hours and the resulting drift notice stamped on the field record with its reason and day.
- **Primary flow:** pest alert -> Spray Plan card -> drift check -> (calibrate / certify / wait / contractor if blocked) -> confirm -> pass ticket -> field drift record -> service or refuel.
- **Machine card consolidation:** move the sprayer-specific rows (tank, boom, calibration, bound orders) above the generic parts/booking tables so the desk reads as a machine story, not a record dump.

## Data and server needs

- Extend `MachineView` (`protocol.ts:1018-1053`) with sprayer-relevant fields already in engine state where available: spray tank level/capacity, boom width, burn L/h, calibration kind stamps with interval days, and a derived `calibrationOverdue` flag rather than re-deriving it in the client.
- Add a typed `SprayPlanView` to `EquipmentDeskView` (`protocol.ts:994-997`) or `TurnContext`: product options, label limits (`maxWindMph`, `phiDays`, `reiHours`, `bufferM`, restricted-use), resolved PHI/REI dates for the selected field, nearest sensitive-site bearing/distance, bee-hazard state, expected efficacy and chemical/fuel cost, and the overdue-calibration waste estimate.
- Project today's and the 7-day `windMs` series from `WeatherView.days` (`protocol.ts:1152-1166`) into the window forecast; surface the engine's spray work-window status (`machine-dossier.ts:1049-1054`) instead of a client guess.
- Project applicator certification from crew records (`crew-plan.ts:628-644`) into a small `ApplicatorStatusView` and read it in the spray preview.
- Add named preview details for `spray_field` and `calibrate_equipment` so the form shows cost, worker-hours, expiry reset and gate outcomes before submit.
- Expose the drift notice as a bounded field/record entry so the Equipment and Field desks can read the same record; keep seed redaction in `observation.ts`.
- No new route: the session context and existing specialist tools carry the data (`sessions.ts:40-178`).

## Accessibility

- Wind is always a number plus words ("4.2 m/s - caution"): the band is a label, not a color; the gauge has `aria-valuetext`.
- Every gate chip pairs an icon with text and an `aria-live="polite"` announcement when it changes from green to red.
- Keyboard path: Spray Plan card -> drift check -> gate list (Tab per gate, Enter opens calibrate/train) -> Wait/Contractor/Spray.
- Buffer and compass are text-described ("wind toward the creek, 240 m buffer required, 310 m available"), never direction-only.
- Tabular numbers and units (m/s, m, L, L/h, days, $) with AA contrast; reduced motion makes the needle and buffer ring jump to the final reading while the band text updates.

## Player mental model and learnability

- **Prerequisites:** the student reads a pest alert and a field pressure number, and knows a sprayer needs a certified applicator and a calibrated boom.
- **Likely misconception:** spraying as soon as pests appear is always right. The planner shows up to four independent gates - wind, certification, calibration, PHI/bee hazard - before the Spray button.
- **First success:** plan one spray on a pressured field, see every gate pass, and read efficacy, cost and waste on the same ticket.
- **Teaching order:** pest alert -> applicator certification -> calibration -> wind/drift/label -> contractor comparison -> wear and service.
- **Safe practice:** cancelling the drift check consumes no chemical, cash or hours, and a contractor quote is a no-equipment fallback while the 180-day calibration idea is still new.

## Usability risks

- **Overriding an unsafe wind warning** - prevention: `Spray` is disabled with the named failing gate and any legal override requires an explicit acknowledgement checkbox; recovery: cancel returns to the planner with chemical, cash and hours untouched.
- **Reading "Overdue" as a cosmetic badge** - prevention: the chip states the over-application and overlap waste it causes and the last drift notice; recovery: one-click `Calibrate` shows the new expiry date and the next pass's clean preview.
- **Treating a contractor quote as final** - prevention: the quote is labeled an estimate with its basis (acres x rate); recovery: the settled invoice is shown beside it in the journal.
- **Spraying without a certified applicator** - prevention: the certification gate blocks binding while the order waits with a `Train applicator` link; recovery: the queued order resumes automatically after the exam.

## Emotional experience and pacing

- **Before:** urgency with responsibility - aphids rising and wind picking up.
- **During:** careful focus on the drift check, with mild tension at the bee and PHI gates.
- **After:** relief on a clean pass; honest accountability, not shame, when a drift notice or waste posts.
- **Peak and ending:** the drift check resolving green is the peak; the efficacy/waste ticket is the ending. Remove the smugness of bulldozing a warning.

## Juice and feedback moments

- **Drift check settles** (level 1): the needle eases into its labeled band and the buffer ring closes; reduced motion: band text updates instantly; sound: none.
- **Pass completes** (level 2): boom sections sweep the field map and efficacy counts up to the settled value; reduced motion: final values with a field highlight; sound: soft pump-off, opt-in.
- **Drift notice stamped** (level 1): an amber stamp lands on the field record with the reason; reduced motion: static stamp; sound: none.
- **Overdue calibration chip** (level 1): the chip pulses once in amber; reduced motion: static chip; sound: none.

## Open questions

- Does the 400 L tank actually force a refuel decision on a typical field, or is it busywork?
- Which gate - wind, PHI, bee hazard - blocks a first spray most often, and should it be explained on the field card before the planner?
- Should a drift notice clear after a later clean pass, or stay as a permanent record?

## Acceptance criteria

- [ ] A student can spray a field legally without reading JSON or a tool name.
- [ ] Certification and calibration are visible gates with plain explanations.
- [ ] Wind, drift, buffer, PHI/REI and bee hazard are previewed before confirmation.
- [ ] An overdue calibration produces a visible waste line and a drift notice.
- [ ] A blocked spray offers wait, calibrate, certify or contractor options.
- [ ] Repair and sale show net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Certification requirements, calibration intervals and over-application postings are engine rules (`calibration.ts:55-110`; `machinery-system.ts:1229-1310`).
- Drift tolerance, label limits and bee-hazard conditions are server-side checks (`application-constraints.ts:209-263,525-645`).
- Delivery lead, sprayer prices and used condition are catalog values (`equipment.json:169-195`).
- Whether switch-trip speed is the only place the catalog speed applies is a core detail.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The spray form is a generic schema form: `spray_field` exposes `field_id`, `machine_id` and `operator` (`action-catalog.ts:106-116`), and nothing reconstructs the label gates (`maxWindMph`, `phiDays`, `reiHours`, `bufferM`, restricted-use certification) that the engine evaluates (`application-constraints.ts:209-263,371-377`). - still open
  - Certification is not a gate in the flow. The crew ledger knows certifications (`crew-plan.ts:628-644`) and the engine refuses restricted-use application without one (`application-constraints.ts:371-377`), but the spray dialog never says "no certified applicator" or offers training. - still open
  - Calibration is a passive table, not a panel: it shows a day and "days since" (`equipment-desk.tsx:1010-1036`) with no interval, no expiry date and no "Overdue" chip, even though the engine treats a missing or stale stamp as overdue and debits cash (`machinery-system.ts:1270-1310`). - _likely addressed - verify_ (wave: "calibration state")
  - The drift/buffer idea has no visual: wind is one number in triage (`pest-triage-wizard.tsx:132-135`), with no safe/caution/unsafe band, no downwind sensitive-site direction, no buffer ring and no bee-hazard chip. - still open
  - PHI/REI are echoed as record keys, not resolved dates: the triage preview prints the raw window entry (`pest-triage-wizard.tsx:267-273`) without comparing it to the field's harvest ETA. - still open
  - No sprayer shop card, no tank/boom/burn comparison and no lead-time warning: the shop Equipment tab is a single button (`shop-dialog.tsx:124-133`), so the 35-day lead is invisible until the machine record has `leadTimeDays` (`protocol.ts:1037-1039`). - still open
  - The post-pass story is absent: there is no efficacy/cost/waste ticket, no drift notice stamp and no link from a waste line back to the calibration that caused it. - _likely addressed - verify_ (wave: "calibration state")
  - The auction check shows dependents only (`equipment-desk.tsx:1281-1322`); hammer, commission, transport, lien and NAV delta are not shown before listing. - still open
  - Suggestions and hints stop at "check the label, wind and harvest interval" (`hints.ts:9-10`, `suggestions.ts:91-95`); no suggestion ever names a spray window, a calibration or a certification. - _likely addressed - verify_ (wave: "calibration state")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
