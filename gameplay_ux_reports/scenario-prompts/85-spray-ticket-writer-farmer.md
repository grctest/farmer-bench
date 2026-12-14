# Spray-ticket writer farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/85-spray-ticket-writer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Spray a field is a generic schema form and the Pest desk shows stage/window advisories, but there is no ticket composer, completeness meter, stop-rule card, drift-exposure preview, execution board, breach receipt or coverage verification, even though the engine scores ticket completeness and prices drift and stop breaches.

## What the prompt asks for

- A Spray desk with a Ticket composer, Stop-rule card, Drift-exposure preview and Execution board; spray-card verification in the Field desk; suggestion cards and journal/inbox results.
- The inputs seen first: crop stage, recent scouting, trafficability, wind and rain, buffers, sensitive neighbours, product inventory and qualified operators.
- A complete ticket - field, product, rate, setup, map reference, buffer, stop rule, rate card and read-back - with required fields actually required.
- Instruction quality understood: what is scored, what is persisted, and what changes drift odds, rework, efficacy or cost.
- Drift priced honestly: a complete ticket reduces exposure; a vague one does not get the same benefit.
- Stop breaches respected: the cutoff against observed weather before and during execution, with a receipt when crossed.
- Execution and verification: activation, qualified operator, machine readiness, coverage check, pause/resume/cancel.
- The loop closed: residue and quality at sale, costs, dual-basis NAV.
- Manual field-work and scheduler tools; an AI view of ticket and execution calls, the drift term and rejected codes.
- A preview of completeness, estimated drift exposure and cost before booking; warnings for missing fields, read-back mismatch, stop near, buffer short and no operator.
- Never hiding a breach charge, a vague-ticket drift penalty, or that instruction text is advisory if the engine does not consume it.
- A completeness meter that names each missing field, units, tabular money, labelled estimates, keyboard-complete composer, read-back comparison table, reduced motion.
- Practice mode where tickets are editable before activation and a cancelled pass keeps its record.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ticket composer grouped What / Where / How much / Safety with a completeness meter | no | partial | no | The generic `ActionDialog` renders the schema fields (`action-dialog.tsx:57-70`); `spray_field` lists `mapRef`, `bufferM`, `stopRule`, `rateCardId` and `readBack` as optional (`registry/field-work.ts:369-400`); the engine's `sprayTicketCompleteness` (`spray-ticket-terms.ts:66-104`) is never shown |
| Drift-exposure preview with an explicit estimate label | no | no | no | The drift multiplier exists (`spray-ticket-terms.ts:169-186`); no preview component; drift geometry (`observe-views.ts:490-500`) is unprojected |
| Stop-rule card with thresholds, current reading and will pause/continue | no | partial | no | `get_spray_stop_status` is a Manual read tool (`registry/observability.ts:2828-2870`); no card, no live state |
| Read-back confirmation compared to the ticket identity and day | no | partial | no | `readBack` is an optional object in the schema; no two-column comparison exists |
| Execution board with machine, operator, start, coverage, costs, pause/resume/cancel | no | partial | no | Scheduler tools exist (`registry/scheduler.ts:340,372,440,486`); `workOrders` is in the context (`protocol.ts:1201`) but the only UI use is a resume plan (`equipment-desk.tsx:450`) |
| Breach receipt with crossing time, observed weather, charge and complaint | no | no | no | The engine prices a breach (`spray-ticket-terms.ts:262-321`); the journal shows only a generic code line |
| Coverage verification of planned versus applied | no | partial | no | `verify_field` supports `spray_card` (`registry/scheduler.ts:603-640`); no guided surface calls it |
| Qualified operator and machine readiness before activation | partial | partial | no | Certifications show on crew cards (`people-desk.tsx:233-241`); machine condition on the dossier (`equipment-desk.tsx:770-790`); neither appears in the spray flow |
| Advisory-instruction honesty | no | no | no | `scoreSprayTicketInstruction` only marks completeness in strict policy (`spray-ticket-terms.ts:134-160`); the UI never says text is advisory |
| Empty state teaching the first ticket | no | no | no | No spray-ticket empty state |
| Warnings: missing field, read-back mismatch, stop near, buffer short, no operator | partial | partial | no | Only generic required-field validation in the dialog |
| Journal rejection with plain code and next action | partial | partial | no | `language.ts:3-38` maps generic codes; no spray-ticket codes |
| AI view of ticket/execution calls, drift term and rejected codes | no | no | partial | `AIScreen.tsx:74,806-820` is a job log; `decision-trace.ts` groups `spray_` under pest without ticket detail |

## Gaps

- **No ticket surface.** The five precision fields are optional schema properties (`field-work.ts:369-400`), so a blank ticket looks exactly like a complete one; nothing names the missing fields.
- **The completeness score is engine-only.** `sprayTicketCompleteness` returns `presentCount`, `missing` and `readBackConfirmed` (`spray-ticket-terms.ts:66-104`), and the drift factors (0.5 complete with read-back, 0.75 specified) are constants (`44-47`) with no client view.
- **No drift preview.** The player cannot see that a vague ticket costs more exposure before booking.
- **No stop-rule card.** The stop status read tool exists (`observability.ts:2828-2870`) but is buried in Manual, and a breach is discovered only as a journal line.
- **No read-back comparison.** The identity check - ticket id, field, product, rate and day side by side - does not exist.
- **No execution board.** Work order tools and the `workOrders` projection exist, but nothing shows the running pass, coverage, cost or pause/resume controls.
- **No breach receipt.** The priced crossing (`spray-ticket-terms.ts:287-321`) is not itemized for the player.
- **No verification surface** for the `spray_card` check, and no planned-versus-applied table.
- **No honesty label** for advisory instruction text, which the prompt explicitly requires.
- **No glossary first use** for drift, read-back or rate card.

## Proposed UX

- **Spray desk (Pests tab):** a Ticket composer on the left and a sticky `Preview` rail on the right with completeness, drift band, cost and the Book button.
- **Composer groups:** `What` (field, product, rate with unit and acres x rate = quantity), `Where` (zone, map reference with a `from map` button), `How much` (setup: nozzle, pressure, boom height, water volume), `Safety` (buffer, stop rule, rate card, read-back). Each missing field is named inline under its group and counted in the meter.
- **Completeness meter:** five segments with a text line - "3 of 5 - missing buffer, read-back" - and each segment links to its field; read-back counts only when confirmed, matching the engine.
- **Drift-exposure preview:** a band (`low | moderate | high`) with the factors used ("complete ticket x0.5; read-back confirmed") and an explicit `estimate` chip.
- **Stop-rule card:** wind and rain thresholds, the current reading, and a `Will pause` / `Will continue` word; if the reading is near the threshold, a calm amber note.
- **Read-back panel:** two columns - `Ticket` and `Read back` - for id, field, product, rate and day, with a mismatch row highlighted by word.
- **Execution board:** order rows with machine, operator and start, a coverage bar, cost so far, and `Pause`, `Resume`, `Cancel`; a queued order says when a certified operator is next free.
- **Breach receipt:** a card with crossing time, observed weather, the charge and whether a complaint followed; attributed to the pass, never the worker.
- **Verification card:** planned versus applied coverage with a `Pass` or a finding and its rework.
- **Flow:** Pests -> Spray -> pick field and product -> fill the ticket -> watch completeness and drift -> read back -> book -> activate -> watch the stop rule -> verify coverage -> close the season.

## Data and server needs

- Add a typed `sprayTicket` slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`): open and running spray work orders with machine, operator, start day, coverage, cost, stop state and breach charge.
- Expose the engine's completeness result (`sprayTicketCompleteness`, `spray-ticket-terms.ts:66-104`) and the drift multiplier (`169-186`) rather than reimplementing them in the client.
- Extend `PreviewResult.details` for `spray_field` with completeness, missing fields, drift band and multiplier, estimated cost, stop-rule verdict and operator qualification.
- Surface `get_spray_stop_status` (`observability.ts:2828`) as a desk readout with the current reading and the last breach.
- Publish the breach receipt fields from `priceSprayStopBreach` (`spray-ticket-terms.ts:287-321`): time, weather, charge, complaint.
- Publish the read-back identity from the order so the comparison is against the persisted ticket, not a UI copy.
- Add `TICKET_INCOMPLETE`, `READBACK_MISMATCH`, `STOP_BREACHED`, `NO_OPERATOR` and `BUFFER_SHORT` to `language.ts`.
- Give the spray, activate, pause, cancel and verify tools catalog targets (field, order, machine, operator) and map them to a spray domain in `decision-trace.ts`.

## Accessibility

- The completeness meter names each missing field; no colour-only red field.
- Rates show units (L/ac), money is tabular, and estimates are labelled.
- The composer is keyboard-complete with field-level errors announced; the dialog already traps focus (`action-dialog.tsx:21-22`).
- The read-back comparison is a two-column text table with proper headers.
- Reduced motion removes the coverage animation; the numbers settle immediately (`global.css:216-220`; `juice.ts:14-21`).
- 8th-grade copy; drift, read-back and rate card explained on first use.

## Player mental model and learnability

- **Prerequisites:** a ticket tells someone else what to do.
- **Likely misconception:** that a blank ticket is harmless, or that the read-back is a formality. The game must show the drift term and the identity check before the first pass.
- **First success:** writing a complete ticket and seeing a clean pass with no breach.
- **Teaching order:** fill the required fields -> read back -> book -> execute -> verify.
- **Safe practice:** practice mode; tickets can be edited before activation, and a cancelled pass keeps its record.

## Usability risks

- **A vague ticket looks fine** - prevention: the completeness meter and named missing fields; recovery: fill them.
- **A breach is discovered only at the end** - prevention: the stop-rule state is visible during execution; recovery: pause and rebook.
- **The instruction grade is assumed to matter** - prevention: "advisory" is labelled when it is, and the drift term is shown when it changes.
- **The buffer is copied wrong** - prevention: a map-derived default with the source shown; recovery: recompute from the map.
- **A breach charge is read as a fine for the worker** - prevention: the receipt attributes it to the pass, not the person.

## Emotional experience and pacing

- **Before:** focus - the field is waiting and the wind is moving.
- **During:** careful writing and the tension of watching the stop rule.
- **After:** pride in a clean pass; a lesson in a priced breach.
- **Peak and ending:** the peak is a pass stopped just in time; the ending is the season ticket book. Remove pointless paperwork: every field must visibly change what the pass costs or does.

## Juice and feedback moments

- **Ticket completes** (level 2): the completeness meter closes and the Book button enables; reduced motion: static meter; sound: none.
- **Pass executes** (level 2): coverage fills along the field and the cost settles; reduced motion: final coverage; sound: a soft engine pass, opt-in.
- **Breach priced** (level 2): a calm receipt card shows the reading and charge; reduced motion: static card; sound: one low tone, opt-in.

## Open questions

- How much field detail belongs on one ticket screen?
- Should a blank ticket be blocked outright, or allowed with a higher priced risk?
- How do we teach stop rules without making the player afraid to ever spray?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The composer names each missing field and shows completeness before booking.
- [ ] Drift exposure is labelled an estimate and changes with ticket completeness.
- [ ] A stop-rule breach produces a receipt with the reading, time and charge.
- [ ] The read-back is compared to the ticket identity and day.
- [ ] If instruction text is advisory, the UI says so instead of showing a fake grade.
- [ ] Coverage verification compares planned and applied values.
- [ ] Any value the engine does not publish - a live drift deposition, a future stop reading - shows an honest unavailable state.

## Core dependencies (out of scope)

- Ticket parsing, completeness scoring and drift multipliers are engine rules (`spray-ticket-terms.ts`).
- Stop-rule weather and breach pricing are engine/weather settlement.
- Scheduler execution, coverage, efficacy and residue sale gates are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - **No ticket surface.** The five precision fields are optional schema properties (`field-work.ts:369-400`), so a blank ticket looks exactly like a complete one; nothing names the missing fields.
  - **The completeness score is engine-only.** `sprayTicketCompleteness` returns `presentCount`, `missing` and `readBackConfirmed` (`spray-ticket-terms.ts:66-104`), and the drift factors (0.5 complete with read-back, 0.75 specified) are constants (`44-47`) with no client view.
  - **No drift preview.** The player cannot see that a vague ticket costs more exposure before booking.
  - **No stop-rule card.** The stop status read tool exists (`observability.ts:2828-2870`) but is buried in Manual, and a breach is discovered only as a journal line.
  - **No read-back comparison.** The identity check - ticket id, field, product, rate and day side by side - does not exist.
  - **No execution board.** Work order tools and the `workOrders` projection exist, but nothing shows the running pass, coverage, cost or pause/resume controls.
  - **No breach receipt.** The priced crossing (`spray-ticket-terms.ts:287-321`) is not itemized for the player. - likely addressed - verify
  - **No verification surface** for the `spray_card` check, and no planned-versus-applied table.
  - **No honesty label** for advisory instruction text, which the prompt explicitly requires.
  - **No glossary first use** for drift, read-back or rate card.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
