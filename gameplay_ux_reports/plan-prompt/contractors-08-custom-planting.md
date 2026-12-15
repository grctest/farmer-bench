# Custom planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-08-custom-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already separates capacity from the crop - an immediate planting hire is rejected and redirected to `plant_field`, a future window can be booked, and the plant form, soil-temperature gauge and stand card exist - but the dashboard never presents them as one hand-off, so a student can book a crew and never learn that the crop still needs a separate plant action.

## What the prompt asks for

- A field card shows the planting window, soil temperature and "No planter - hire or own".
- A field panel shows seed inventory, soil temperature, frost risk and the optimum window.
- The Contractor Board carries a "Custom planting" card with promise, price range, next week and capacity pill.
- A three-step wizard (Field -> Week -> Review) reserves crew-days and shows a "What happens next" checklist: seed on hand, soil temperature, plant field.
- A persistent planting hand-off card carries a big "Plant field" button, a seed picker and a soil thermometer.
- The plant form: field prefilled, seed picker by crop and variety with bags on hand and price, acres bounded, depth and population under "More options" with schema bounds.
- The hand-off shows the deal before Confirm (seed bags x price, acres, population target, soil temperature against the gate) as one block.
- "Plant field" is disabled only with a visible reason (no seed, too cold), and the booking stays recoverable.
- Immediate use is rejected: "The crew is booked, but planting happens on the field. Use Plant field."
- The stand report shows population vs target, emergence forecast, seed used and a scouting link; two ledger lines (crew and seed) reconcile in the journal.
- Booking and planting get separate in-dialog receipts that stay until dismissed.
- Cancelling previews the 25% penalty and -3 standing and leaves seed untouched.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card with planting window, soil temp, "hire or own" | partial | partial | no | The season plan shows a soil-temperature gauge and gate warning (`season-plan.ts:134-148,214-219`) and the field card shows soil temp (`field-stand-card.tsx:316-380`); no "No planter - hire or own" line. |
| Field panel with seed, frost risk and optimum window | partial | partial | no | The season plan lists optimum window and varieties (`season-plan.ts:120-160`); seed inventory is the shop/Holdings, and frost risk is not grouped with it. |
| Planting crew card with promise, price, capacity pill | partial | no | no | "Planting" is one shared service row (`contractor-desk.tsx:46,55`); no promise, price range or per-service capacity pill, and the row's Book binding is textual. |
| Wizard with "What happens next" checklist | partial | partial | no | The wizard has Field -> Service -> Week steps (`contractor-booking-wizard.tsx:95-146`); no seed, soil-temperature or plant-field checklist appears on Review. |
| Hand-off card with "Plant field", seed picker, thermometer | no | no | no | No such card exists; after booking the wizard closes to the generic action dialog (`contractor-booking-wizard.tsx:91-92`). |
| Plant form with bounded seed/acres and advanced options | partial | partial | no | `plant_field` is a curated action (`action-catalog.ts:159`) with variety, seed lot, population factor and depth fields (`action-fields.ts:519-540`); the form does not show bags on hand against the need. |
| Deal block before Confirm | partial | partial | no | The contractor estimate is acres, week, rate, capacity and crew cost (`contractor-plan.ts:54-68`); the plant form's own preview is separate and never beside the crew cost. |
| Disabled action with a visible reason | partial | partial | no | The generic action dialog disables invalid actions with a reason (`action-catalog.ts:2620-2650`); the hand-off does not exist, so seed or cold-soil reasons are not stated at the point of decision. |
| Immediate-use rejection naming Plant field | partial | partial | partial | The engine rejects immediate plant with `ENABLING_TOOL_REQUIRED` and `enablingTool: plant_field` (`hire-contractor.ts:257-279`), and the booking projection carries `enablingTool: plant_field` (`observe-views.ts:5461-5468`); the language map shows a generic contractor line (`language.ts:144-147`) and the cockpit trace only records the tool call. |
| Stand report with population, emergence and seed used | partial | partial | no | The stand card shows population vs target and the replant trigger (`field-stand-card.tsx:505-570`); it is not linked from a crew booking and does not report seed used against the two costs. |
| Two ledger lines and journal reconciliation | partial | partial | no | Planting posts seed and crew expenses separately in the engine; the journal lists entries (`journal-panel.tsx`), but no receipt pairs them. |
| Separate booking and planting receipts | partial | partial | no | The generic action dialog has a receipt stage (`action-dialog.tsx:86,443-449`); the contractor wizard has no receipt stage and exits to the form. |
| Cancellation with penalty/standing preview, seed untouched | no | no | no | `cancel_contractor_booking` exists in the engine (`machinery.ts:2006`) but not in the Astro catalog; no preview or receipt exists. |

## Gaps

- The two-step nature is only in engine error text: the UI never says "booked crew, next plant field" on the contract card, because `enablingTool` is filtered out of the visible hints (`contractor-desk.tsx:24-25`; `observe-views.ts:5461-5468`).
- The wizard's field list carries crop and acres but not soil temperature, seed on hand or trafficability, even though `fieldChoices` already collects soilTemperatureC and trafficable (`contractor-booking-wizard.tsx:146-172`; `entity-choices.ts:44-70`).
- No hand-off card keeps the plant action visible after booking; the player must remember to find `plant_field` again.
- The plant form has no "bags on hand vs bags needed" state and no Shop deep link for a shortfall (`action-fields.ts:519-540`).
- The stand card is not tied to the booking, so the two cost lines (crew and seed) are never reconciled together.
- Bookings stay `status: 'locked'` (`observe-views.ts:5475`) and cannot be cancelled or retried from the UI.

## Proposed UX

- **Field card planting line:** "Window open · soil 12 °C · seed 0 bags · no planter" with "Book crew" and "Plant field" as two distinct verbs, so the split is visible before any booking.
- **Planting board card:** planter glyph, "Custom planting", "Reserves a planting crew - you still plant the field", "$32-$80/acre by demand" (base $32, 2.5x ceiling), next week and a capacity pill.
- **Planting drawer:** base rate, peak week 6, the 8-week strip, "What this does / does not do" (reserves crew-days; does not plant, does not supply seed), and the standing meter.
- **Wizard Review:** "What happens next" checklist - seed on hand (bags), soil temperature against the 10 °C gate, plant field - plus acres x rate = total, crew-days, cash after and the 25% penalty.
- **Confirm receipt:** week, crew-days, cost, "planting not done", with "Plant field" and "Done"; it stays until dismissed.
- **Hand-off card (persistent):** field name, a seed picker (crop, variety, bags on hand, price, "not enough seed" inline with a Shop link), a soil thermometer ("12 °C of 10 °C - gate open"), acres prefilled and bounded, depth and population under "More options", and one big "Plant field" button disabled only with a written reason.
- **Deal block:** seed bags x price, acres, population target, soil temperature against the gate - shown before Confirm so both costs are seen before either posts.
- **Planting receipt:** stand established, seed used, crew cost and seed cost as two lines, with "Plant another field".
- **Stand report:** population vs target bars, emergence forecast, seed used, and a scouting link; it opens from the receipt, not only from the Crop desk.
- **Immediate-use rejection:** if the player tries to use the hire as the planting, the dialog says "The crew is booked, but planting happens on the field. Use Plant field." and focuses the hand-off.

## Data and server needs

- Surface `enablingTool`/`nextEnablingTool` and `recordedOnly` from `ContractorBookingView` (`protocol.ts:1520-1545`) on the contract card, and stop hard-coding `status: 'locked'` (`observe-views.ts:5475`).
- Expose the engine's immediate-use rejection (`hire-contractor.ts:257-279`) as structured `enablingTool` data the UI can turn into a redirect, not only an error string.
- Project seed bags on hand and price per variety into the field/hand-off view (Shop and inventory already publish lots), plus the soil-temperature gate (`season-plan.ts:134-148,214-219`).
- Add a booking-linked stand projection (population vs target, emergence, seed used) from the plant settlement, reusing the stand card (`field-stand-card.tsx:505-570`).
- Expose `cancel_contractor_booking` (`machinery.ts:2006`) with a penalty preview, and keep the seed untouched in its receipt.

## Accessibility

- Soil temperature has a numeric value, a unit and a labelled band, never colour alone; the thermometer's accessible name is "Soil 12 C - in the window".
- The hand-off card is reachable from the plan queue and the field card, and focus moves to "Plant field" after booking.
- Confirmation announces crew cost and seed cost separately in a live region.
- Money is in dollars, seed in bags, population in plants/acre with units.
- Reduced motion removes sprout animations; the stand numbers carry the result.
- Required fields come first and advanced depth/population controls collapse under "More options".
- At 360 px the hand-off and seed picker stack with no horizontal overflow, and "Plant field" stays a full-width 44 px target.
- Axe is clean for serious/critical, and seed options are named by variety, never by lot id.

## Player mental model and learnability

- **Prerequisites:** the student has a field in its planting window, seed or a shop, and knows a planter is a machine.
- **Likely misconception:** "booking the planting crew plants the field." The booking card must say "Next: plant field" and the hand-off must carry the actual action.
- **First success:** book a week, buy seed, plant one field, then read the stand report with population and emergence outlook.
- **Teaching order:** window and soil temperature, booking capacity, seed choice, then the plant action and stand report.
- **Safe practice:** the Review checklist shows seed, soil temperature and plant field before paying, and the hand-off previews the stand.

## Usability risks

- **Assuming the booking planted the crop** - prevention: the hand-off card with a big "Plant field" button stays visible until planted; recovery: an immediate-use attempt is rejected with the redirect.
- **Planting with no seed** - prevention: the seed picker shows "not enough seed" before Confirm; recovery: the inline Shop link keeps the booking and the field intact.
- **Planting into cold soil** - prevention: the thermometer shows the value against the gate; recovery: the booking stays and the player can wait or choose a warned planting if the engine allows.
- **Losing costs in the ledger** - prevention: the journal keeps crew and seed as two lines; recovery: the stand report reconciles seed used with the cost.
- **A seed shortage as a silent disabled button** - prevention: bags on hand, bags needed and the shortfall are stated before Confirm; recovery: the inline Shop link keeps the booking.
- **A booked week read as a guaranteed planting date** - prevention: the card calls the week capacity, not a date the crop will be in; recovery: the hand-off stays until the stand exists.

## Emotional experience and pacing

- **Before:** time pressure - the window is open and every delayed day costs yield.
- **During:** focused logistics - capacity, seed and soil temperature in one flow.
- **After:** satisfaction at a stand report with population near target.
- **Peak and ending:** the planting confirmation with the stand established is the peak; the stand report is the ending. Remove the feeling that the crew alone made the crop.

## Juice and feedback moments

- **Booking confirmed** (level 2): the plan-queue card shows "Crew booked - Next: plant field" and focus moves to the hand-off; reduced motion: instant focus, no slide; sound: none.
- **Planting** (level 3): seed rows draw across the field and the population counter settles; reduced motion: final stand numbers; sound: seed drum rattle, opt-in.
- **Cold-soil gate** (level 1): the thermometer turns amber with the day the window opens; reduced motion: same; sound: none.
- **Stand report** (level 2): population-versus-target bars fill with a plain-language verdict; reduced motion: final bars; sound: none.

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
- [ ] The hand-off shows the deal before Confirm and booking and planting each end in their own in-dialog receipt.
- [ ] Seed is a picker named by crop and variety with bags on hand; acres are bounded and prefilled; depth and population collapse under "More options" with schema bounds.
- [ ] A disabled "Plant field" always states its reason in text, and no seed or cold soil leaves the booking recoverable.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the path from booking to hand-off to receipt is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical, no lot id or tool name appears on the hand-off, and a test names the rejection-and-redirect.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned; the UX shows their outcome, it does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.
