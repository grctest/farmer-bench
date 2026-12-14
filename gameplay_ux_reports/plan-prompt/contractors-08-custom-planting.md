# Custom planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-08-custom-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the real planting action, seed lots, a per-crop Plant button and a stand-and-replant card all exist, and the engine already quotes a `plant` crew, but the dashboard never shows that quote, never offers planting in the booking wizard, and never presents the booking as capacity that must be followed by `plant_field`.

## What the prompt asks for

- A field enters its planting window and the field card shows soil temperature, "No planter - hire or own" and the seed inventory.
- The Contractor Board offers "Custom planting" with a quote strip; a week can be reserved before the window opens.
- The booking card says "Crew booked - Next: plant field", and a hand-off card keeps the real planting action visible with a seed picker and a soil thermometer.
- The plant action consumes seed and establishes the stand; a booking alone never creates a stand.
- Seed gates are honest: no seed shows a Shop link while the booking stays valid; cold soil shows the day the window opens and keeps the booking.
- The stand report shows population versus target, emergence outlook and seed used.
- Two separate cost lines (crew expense and seed cost) reconcile in the journal.
- An immediate-use attempt is rejected with "The crew is booked, but planting happens on the field. Use Plant field."
- Cancelling previews the penalty and standing and leaves seed untouched.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planting crew on the board | partial | partial | partial | The row exists (`contractor-desk.tsx:46`), but the shared hire action is claimed by another row (`contractor-desk.tsx:246-259`); `plant` is a valid `hire_contractor` service (`hire-contractor.ts:222-232`). |
| Plant quote strip | no | partial | no | The engine publishes `plant` weeks (`observe-views.ts:4977-5013`), but the desk projection drops it (`observation.ts:572-575`, `protocol.ts:914-919`); the wizard has no Planting service (`contractor-booking-wizard.tsx:16-21`). |
| Booking card "Next: plant field" | no | no | no | No card component exists; the plan tray holds generic entries (`plan-tray.tsx:35-118`). |
| Hand-off card with seed picker | partial | partial | partial | The Crop desk has a per-crop Plant button (`crop-desk.tsx:186-251`) and the action dialog has a seed-units number with a suggested value (`action-catalog.ts:1317-1365`), but no hand-off card persists after booking. |
| Soil thermometer at planting | partial | partial | no | Soil temperature is read in the crop guide (`crop-plan.ts:121-129`) and season plan (`season-plan.ts:44-48`), not in the plant form. |
| Booking does not create a stand | partial | partial | partial | The engine rejects immediate plant hire with `ENABLING_TOOL_REQUIRED` (`hire-contractor.ts:254-276`), but nothing in the UI repeats it; the journal shows only the code (`GameScreen.tsx:484-496`). |
| No-seed recovery | partial | partial | no | `plant_field` refuses when seed is missing with an enabling hint (`field-work.ts:294-295`); the form has no inline "Buy seed" link. |
| Cold-soil gate | partial | partial | no | The engine enforces planting gates in `plant_field`; the UI shows the temperature but not the gate or the opening day. |
| Stand report | partial | partial | no | `FieldStandCard` shows emerged plants/ac, crust loss and a forecast band (`field-stand-card.tsx:156-266`; `crop-desk.tsx:1091`), but not the population-vs-target or seed-used right after planting. |
| Two cost lines reconciled | partial | partial | no | The journal records each turn separately (`GameScreen.tsx:470-507`); seed is inventory, so the seed cost line is not paired with the planting entry. |
| Cancellation preview | partial | partial | no | Penalty is projected (`protocol.ts:908`) but unrendered; cancel is the raw tool (`machinery.ts:1992-2055`). |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-booking-wizard.tsx:16-21`: no Planting service, so the guided path cannot reserve planting capacity at all.
- `observation.ts:572-575`: the `plant` quote and its `nextAvailableWeek` are silently dropped even though the engine computes them.
- `crop-desk.tsx:186-251`: the Plant button opens the form with a crop prefill but no booking link, no seed lot choice and no soil-temperature gate.
- `action-catalog.ts:44-52`: `contractor_booking_id` is accepted by `plant_field` (`input-schema-fallbacks.ts:1391-1410`) but is not a visible input - it survives only in the Expert JSON editor (`action-dialog.tsx:200-210`).
- `field-stand-card.tsx:156-266`: the stand card reports emergence after the fact; there is no immediate population-vs-target or seed-used report from the planting turn.
- `plan-tray.tsx:35-118`: "book crew" and "plant field" are unrelated entries; no checklist shows seed on hand, soil temperature, plant field.
- `suggestions.ts:97-341`: the only planting suggestion is "Plant a crop" for an empty field (`:127-140`); nothing mentions the crew, the window or the soil gate.
- `glossary.ts:27-41`: `Stand` and `Emergence` exist, but the seed-unit and booking-versus-planting split is never taught.

## Proposed UX

- **Field card planting state.** A "Planting window open" chip with soil temperature (number, unit, band word), seed available for the selected crop, and one primary verb: "Book a crew" or "Plant field" depending on whether a booking exists.
- **Planting board card.** "Custom planting - reserves a planting crew; you still plant the field", $32-$80/acre, next week, crew-day pill. The drawer shows the 8-week strip, the small-print that seed is not included, and the pool note.
- **Booking wizard.** Field (annotated with soil temperature and seed status) -> Week (quote strip, crew-days) -> Review with a "What happens next" checklist: seed on hand [yes/no], soil temperature [12 C, gate 10 C], plant field [button]. No offer field is required.
- **Hand-off card.** Persistent after booking: "Crew booked Week 6 - 3 crew-days - $X. Planting: not done." with a seed picker (crop, variety, bags, cost), a soil thermometer, a big "Plant field" button and a "not enough seed - open Shop" inline state.
- **Immediate-use rejection.** If the player tries to spend the booking directly, the card answers "The crew is booked, but planting happens on the field. Use Plant field." and focuses the button.
- **Stand report.** Immediately after planting: population planted versus target, seed used, emergence outlook as a band, and a link to the scouting view; the existing `FieldStandCard` covers the later emergence check.
- **Cost reconciliation.** The journal entry pairs the crew expense line with the seed line (lot, bags, value) so the two spend sources are visible together.
- **Cancellation.** A dialog: "Cancel this booking? You pay 25% ($X) and lose 3 standing points. Seed is untouched." Confirm keeps the filed seed.

## Data and server needs

- Project the engine's `plant` quote (weeks, pool, booked, available, next week) into `ContractorDeskView.quotes` or a shared contractor market (`protocol.ts:914-919`; `observe-views.ts:4977-5013`).
- Expose `contractor_booking_id` as a first-class input on the guided plant form rather than an expert JSON key (`input-schema-fallbacks.ts:1391-1410`).
- Return the stand outcome from `plant_field` (population, seed used, emergence band) so the report reads settled values rather than re-deriving them in the UI.
- Seed lots already flow through `context.products` and `crop-desk.tsx:274`; the hand-off picker can read them, with cost from the shop catalog.
- Keep the quote, emergence outlook and soil gate as estimates; the locked crew cost, seed consumed and stand are settled.

## Accessibility

- Soil temperature has a numeric value, a unit and a labelled band - never colour alone.
- The hand-off card is reachable from the plan tray and the field card; focus moves to "Plant field" after booking.
- Confirmation announces crew cost and seed cost separately.
- Money is dollars; seed is in bags and population in plants/acre with units.
- Reduced motion removes sprout animations; the stand numbers carry the result.
- Forms keep required fields first and collapse advanced depth/population controls.

## Player mental model and learnability

- **Prerequisites:** the student has a field in its planting window, seed or a shop, and knows a planter is a machine; `Stand` and `Emergence` are in the glossary (`glossary.ts:27-41`).
- **Likely misconception:** "booking the planting crew plants the field." The booking card must say "Next: plant field" and the hand-off card must carry the actual action.
- **First success:** book a week, buy seed, plant one field, then read the stand report with population and emergence outlook.
- **Teaching order:** window and soil temperature, booking capacity, seed choice, then the plant action and stand report.
- **Safe practice:** the review's "What happens next" checklist lets a student see seed, temperature and plant field before paying.

## Usability risks

- **Assuming the booking planted the crop** - prevention: the hand-off card with the big button stays visible until planted; recovery: an immediate-use attempt is redirected to the plant action.
- **Planting with no seed** - prevention: the seed picker shows a "not enough seed" state before confirm; recovery: the inline Shop link keeps the booking and field intact.
- **Planting into cold soil** - prevention: the thermometer shows the value against the gate and the day the window opens; recovery: the booking stays and the player can wait or choose a warned planting if the engine allows.
- **Trust risk: losing costs in the ledger** - prevention: the journal keeps crew and seed as two lines; recovery: the stand report reconciles seed used with the cost.

## Emotional experience and pacing

- **Before:** time pressure - the window is open and every delayed day costs yield.
- **During:** focused logistics - capacity, seed and temperature in one flow.
- **After:** satisfaction at a stand report with population near target.
- **Peak and ending:** the planting confirmation with the stand established is the peak; the stand report is the ending. Remove the feeling that the crew alone made the crop.

## Juice and feedback moments

- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI 0): the plan card shows "Crew booked - Next: plant field" and focus moves to the hand-off card; reduced motion: instant focus, no slide; sound: none.
- **Planting** (Guided Farm 3 at the first successful stand / Manual 1 / AI 0): seed rows draw across the field and the population counter settles; reduced motion: final stand numbers; sound: seed drum rattle, opt-in.
- **Cold-soil gate** (Guided Farm 1 / Manual 1 / AI 0): the thermometer turns amber with the day the window opens; reduced motion: same; sound: none.
- **Stand report** (Guided Farm 2 / Manual 1 / AI 0): population-versus-target bars fill with a plain-language verdict; reduced motion: final bars; sound: none.

## Open questions

- Do students buy seed before or after booking, and should the wizard nudge the order?
- Is a cold-soil planting with a yield penalty better for learning than a hard block?
- Should the stand report open automatically or wait for the player to ask?

## Acceptance criteria

- [ ] A student can book a planting crew and then plant the field without guessing that these are two steps.
- [ ] The UI rejects immediate use and names the planting action.
- [ ] Seed and soil temperature are visible before planting.
- [ ] The stand report and two cost lines appear in the journal after planting.
- [ ] A booking with no seed or cold soil remains recoverable, not wasted.
- [ ] Cancelling previews penalty and standing and leaves seed untouched.
- [ ] Paying more cannot add crew-days.
- [ ] The review checklist names seed, soil temperature and plant field before the player pays.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned; the UX shows their outcome and does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `contractor-booking-wizard.tsx:16-21`: no Planting service, so the guided path cannot reserve planting capacity at all. - still open
  - `observation.ts:572-575`: the `plant` quote and its `nextAvailableWeek` are silently dropped even though the engine computes them. - still open
  - `crop-desk.tsx:186-251`: the Plant button opens the form with a crop prefill but no booking link, no seed lot choice and no soil-temperature gate. - still open
  - `action-catalog.ts:44-52`: `contractor_booking_id` is accepted by `plant_field` (`input-schema-fallbacks.ts:1391-1410`) but is not a visible input - it survives only in the Expert JSON editor (`action-dialog.tsx:200-210`). - still open
  - `field-stand-card.tsx:156-266`: the stand card reports emergence after the fact; there is no immediate population-vs-target or seed-used report from the planting turn. - still open
  - `plan-tray.tsx:35-118`: "book crew" and "plant field" are unrelated entries; no checklist shows seed on hand, soil temperature, plant field. - still open
  - `suggestions.ts:97-341`: the only planting suggestion is "Plant a crop" for an empty field (`:127-140`); nothing mentions the crew, the window or the soil gate. - still open
  - `glossary.ts:27-41`: `Stand` and `Emergence` exist, but the seed-unit and booking-versus-planting split is never taught. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
