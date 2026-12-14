# Custom trucking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-06-custom-trucking.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the real grain-moving chain (schedule delivery -> haul -> settle) exists in the Settlement desk and the elevator queue is visible, but the trucking crew is a recorded-only cost with no quote, the split between "book a crew" and "make a delivery" is never stated, and driver/axle rules are invisible until the engine refuses.

## What the prompt asks for

- A Contractor Board "Custom trucking" service with a promise that the crew books hauling capacity and the delivery is separate, plus a price range, next week and capacity.
- A booking wizard whose review repeats "This is a crew reservation, not a delivery" and shows total and penalty.
- A delivery planner with buyer, bin, tonnes, distance, a driver-rule badge (CDL vs farm exemption), an axle-limit warning, expected freight and the receiving window.
- A "Who moves it?" segment: hired crew / owned truck / elevator.
- A contract card that says "Crew booked for Week 31 - 4 crew-days - $X. Grain not moved yet. Next: schedule delivery."
- A freight reconciliation table: crew hire cost, actual freight, elevator fees, receivables and a net line for the season.
- A driver-rules explainer written for students, with the current load's status.
- A blocked delivery names the rule and the fix while the crew booking stays visible.
- A cancelled crew leaves no receivable, and a failed delivery never pays.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trucking crew on the board | partial | partial | partial | `contractor-desk.tsx:43` names the row, but Book is disabled because the shared hire action is claimed elsewhere (`contractor-desk.tsx:246-259`); `trucking` is valid for `hire_contractor` (`hire-contractor.ts:222-232`). |
| Trucking quote strip | no | partial | no | No trucking quote in the desk projection (`observation.ts:572-575`, `protocol.ts:914-919`); the raw market read has it (`machinery.ts:1957-1987`). |
| Crew booking is cost only | partial | partial | partial | The tool description and result say recorded-only and "nextEnablingTool: haul_load" (`hire-contractor.ts:60-64`, `620-643`, `686`), but the UI renders no such banner; the journal keeps only the code and message (`GameScreen.tsx:484-496`). |
| Real delivery path | partial | partial | partial | `HaulSettleWizard` books a delivery, hauls and settles (`haul-settle-wizard.tsx:13-244`; `settlement-desk.tsx:306-320`); the tools are `schedule_delivery` (`logistics.ts:1306`), `haul_load` (`logistics.ts:955`) and `settle_elevator`. |
| Bin card "Move grain" verb | no | no | no | Storage lots are read in `storage-desk.tsx`; the only haul entry is the Settlement desk wizard (`settlement-desk.tsx:315-317`). |
| Delivery planner with driver badge | no | no | no | The wizard picks lot, quantity and booking only (`haul-settle-wizard.tsx:131-241`); no CDL or exemption badge exists anywhere in the frontend. |
| Axle-limit warning | no | no | no | The engine enforces GVW/axle at activation (`scheduler/index.ts:403-486`; `crop-haul.ts:386-448`), but no component shows a limit or a per-axle load. |
| Receiving window / buyer | partial | partial | no | The elevator queue is shown as days and booked units (`haul-settle-wizard.tsx:121-126`); the receiving slot is only explained after a refusal (`logistics.ts:1310-1340`). |
| Freight reconciliation | no | no | no | Freight posts to the ledger on haul (`logistics.ts:1241-1251`), but there is no season table joining crew cost, freight and receivable. |
| Contract card with next step | partial | partial | partial | The plan tray holds generic entries (`plan-tray.tsx:35-118`); no contract card says "Grain not moved yet". |
| Cancellation preview | partial | partial | no | `cancellationPenaltyCents` is projected (`protocol.ts:908`) but unrendered; cancel is the raw tool (`machinery.ts:1992-2055`). |
| Blocked delivery keeps the crew booking | partial | partial | partial | The engine returns the rule in details (`logistics.ts`, `scheduler/index.ts:432-486`); the UI shows a code banner (`outcome-banner.tsx:179-236`) but no linked booking. |
| No phantom delivery | yes | yes | partial | Grain leaves a bin only in `haul_load` (`logistics.ts:955-1290`); the crew booking has `effectKind: recorded_only` (`hire-contractor.ts:643`), but the UI never states it. |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-desk.tsx:246-259`: the trucking row cannot book, and the shared hire form never prefills `service: trucking`.
- `haul-settle-wizard.tsx:79-129`: the wizard is titled "Haul & settle" and jumps straight to a lot; nothing separates the crew reservation from the delivery, so the double spend is unexplained.
- `haul-settle-wizard.tsx:171-240`: no buyer choice, receiving window, distance, driver badge or axle estimate - the form cannot warn before the engine refuses.
- `settlement-desk.tsx:306-320`: the delivery entry is buried in Settlement; a grain bin card offers no "Move grain" verb.
- `logistics.ts:1241-1251`: freight posts, but no UI reconciles it with the trucking crew cost or the elevator settlement.
- `protocol.ts:908`: the penalty field is dead data; the cancel dialog does not exist.
- `suggestions.ts:97-341`: no suggestion ever says a bin is filling or a buyer window opens.
- `glossary.ts`: no freight, crew, CDL, axle or receivable term is defined.

## Proposed UX

- **Trucking board card.** "Custom trucking - books a hauling crew; the delivery is separate", $9-$22.50/acre range, next week and a crew-day pill. The drawer has the 8-week quote strip and a two-column "This books" / "This does not" (moves no grain, waives no driver rule, raises no axle limit).
- **Booking wizard.** Field -> Week -> Review. Review repeats the split sentence and shows crew-days, total, penalty, and a "Next: schedule delivery" button that deep-links to the planner.
- **Contract card.** "Crew booked for Week 31 - 4 crew-days - $X. Grain not moved yet." Status chips (booked / delivery scheduled / delivered / cancelled) and a cancel action with the penalty preview.
- **Delivery planner.** Buyer and bin pickers, tonnes with the lot's remaining bushels, distance, a "Who moves it?" segment (Hired crew / Owned truck / Elevator), a receiving-window line, and a driver-rule badge with an axle estimate before submit. The badge is a word ("Farm exemption - 32 km of 50 km" or "CDL driver required") plus an icon.
- **Driver-rules explainer.** A small card: what a CDL is, what the farm exemption covers, what an axle limit is, and the current load's status in one sentence.
- **Freight reconciliation.** A season table: crew hire cost, actual freight, elevator fees, receivables and a net line, with each row linking to its journal entry.
- **Blocked delivery panel.** The error names the rule, the current value and the fix (split the load, use the elevator, hire a qualified driver) and keeps the crew contract card beside it.

## Data and server needs

- Add `trucking` to `ContractorDeskView.quotes` or a shared contractor-market projection (`protocol.ts:914-919`; `machinery.ts:459-509`).
- Surface the activation-time driver-rule and axle data the scheduler already computes (`scheduler/index.ts:279-304`, `432-486`; `crop-haul.ts:386-448`) in a pre-submit estimate, labelled as an estimate.
- Project the CDL exemption distance seam (`scheduler/work-orders.ts:307`) and the monthly axle limit into `TurnContext` for the planner.
- A freight reconciliation projection joining ledger lines (`logistics.ts:1241-1251`), crew bookings and elevator settlements; the UI should not re-derive it.
- Keep the quote, axle and freight estimates labelled; the settled receivable and ledger postings are the sacred values.

## Accessibility

- The hired/owned/elevator split uses text labels plus icons, never colour alone.
- Driver and axle warnings appear inline beside the field and are summarised at the top of the form; both have text, not just a red border.
- The freight table has a caption, keyboard sorting and a text summary per row.
- Money is dollars with cents; tonnes and bushels carry units; distance is km.
- Reduced motion stops any truck animation; the delivery log carries the same information.
- The next-step chip is keyboard reachable and focus returns to the contract card after the planner closes.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and has seen the elevator delivery path, or can learn it from the planner; `Elevator` is in the glossary (`glossary.ts:347-353`).
- **Likely misconception:** "a trucking crew delivers my grain." The crew is a reservation for capacity and cost; the delivery planner is what moves grain, and the wizard must repeat this at booking and on the contract card.
- **First success:** book a crew for a week, then complete one elevator delivery end to end and see the bin drop and freight post.
- **Teaching order:** the delivery path first, the crew as capacity second, driver rules third, then reconciling the two costs.
- **Safe practice:** the plan tray can chain "book crew -> schedule delivery -> reconcile" with a preview of each step before anything commits.

## Usability risks

- **Confusing the crew hire with a delivery** - prevention: the review repeats "This is a crew reservation, not a delivery" and the contract card says "Grain not moved yet"; recovery: a next-step chip opens the planner.
- **Ignoring driver and axle rules** - prevention: the planner shows the CDL/exemption badge and axle estimate inline; recovery: a blocked delivery names the rule and offers split load, elevator or a qualified driver.
- **Expecting a receivable from the crew booking** - prevention: the booking has no delivery status and the journal line says no grain moved; recovery: the freight table matches crew cost with actual freight and revenue.
- **Losing a crew booking when a delivery fails** - prevention: the booking stays visible beside the error; recovery: retry the delivery or cancel the crew with the penalty preview.

## Emotional experience and pacing

- **Before:** pressure from a bin nearing capacity and freight prices that move with the season.
- **During:** planning focus while choosing between an owned truck, the elevator path and a hired crew, with the driver rules visible rather than guessed.
- **After:** clarity at reconciliation - the double spend is understandable, not mysterious.
- **Peak and ending:** the loaded truck leaving the bin is the peak; the season freight table is the ending. Remove the illusion that paying a crew equals a delivery.

## Juice and feedback moments

- **Split banner at booking** (Guided Farm 1 / Manual 1 / AI 0): the confirm area repeats the crew-not-delivery sentence; reduced motion: same; sound: none.
- **Crew booked** (Guided Farm 2 / Manual 1 / AI 0): the contract card appears with week, crew-days and the next-step chip; reduced motion: static card; sound: none.
- **Delivery** (Guided Farm 2 / Manual 1 / AI 0): the bin level falls and the truck or log line moves the load while the receivable appears; reduced motion: text log only; sound: diesel rumble, opt-in.
- **Freight reconciliation** (Guided Farm 1 / Manual 1 / AI 0): rows settle for hire cost, freight and net; reduced motion: same; sound: none.

## Open questions

- Is a crew hire that only records cost ever worth it to a student, or does the capacity need a visible effect first?
- Do students read the driver-rule badge before submitting, or only after a block?
- Should the delivery planner open automatically after a crew booking, or wait for the next-step chip?

## Acceptance criteria

- [ ] A student can book a trucking crew and then complete a delivery without confusing the two.
- [ ] The UI states before booking that the crew does not move grain or waive driver rules.
- [ ] A delivery changes bin stock and posts freight/receivable exactly once.
- [ ] A blocked delivery explains the driver/axle rule and offers a valid next action.
- [ ] The journal links the crew cost to the later freight so the double spend is understandable.
- [ ] Cancelling shows penalty and standing, then leaves no phantom delivery.
- [ ] The trucking crew is visibly distinct from the elevator delivery path and from other hauling services.
- [ ] The receiving window and buyer are visible before a delivery is booked.

## Core dependencies (out of scope)

- Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned (`scheduler/index.ts`, `crop-haul.ts`); this prompt requires their outcomes to be surfaced, not reimplemented.
- Whether a trucking crew should ever unlock owned-truck dispatch is a core design choice; here the crew is only capacity and cost.
- The catalog has no named trucking company identity; a named provider with a portrait would be content/catalog work.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `contractor-desk.tsx:246-259`: the trucking row cannot book, and the shared hire form never prefills `service: trucking`. - still open
  - `haul-settle-wizard.tsx:79-129`: the wizard is titled "Haul & settle" and jumps straight to a lot; nothing separates the crew reservation from the delivery, so the double spend is unexplained. - still open
  - `haul-settle-wizard.tsx:171-240`: no buyer choice, receiving window, distance, driver badge or axle estimate - the form cannot warn before the engine refuses. - still open
  - `settlement-desk.tsx:306-320`: the delivery entry is buried in Settlement; a grain bin card offers no "Move grain" verb. - still open
  - `logistics.ts:1241-1251`: freight posts, but no UI reconciles it with the trucking crew cost or the elevator settlement. - still open
  - `protocol.ts:908`: the penalty field is dead data; the cancel dialog does not exist. - still open
  - `suggestions.ts:97-341`: no suggestion ever says a bin is filling or a buyer window opens. - still open
  - `glossary.ts`: no freight, crew, CDL, axle or receivable term is defined. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
