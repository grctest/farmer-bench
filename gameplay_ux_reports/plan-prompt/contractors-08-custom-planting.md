# Custom planting - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-08-custom-planting.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the engine still separates capacity from the crop - an immediate planting hire is rejected and redirected to `plant_field`, a future week can be booked, and the plant form, soil-temperature gauge and stand card exist - and this run the contractor desk grew a real per-week quote table (rate, booked share, pool, crew-days left, cheapest/peak badges, next week with capacity), an honest standing panel and a capacity calendar, while the booking projection now publishes `enablingTool`/`nextEnablingTool`/`recordedOnly`/`cancellationPenaltyCents` and the engine emits a plant-booking notice naming `plant_field` with the booking id. What has not moved: the booking card never says "Next: plant field", the wizard's Review still has no seed/soil/plant checklist, there is no planting hand-off card, the plant form still shows no bags on hand against the need, the stand report is not tied to the booking, and cancellation is still not a UI action with a standing preview and receipt.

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
| Field card with planting window, soil temp, "hire or own" | partial | partial | no | The season plan shows the soil-temperature line with a 10 °C tone (`season-plan.ts:84-88`), planting/optimum windows (`:114-148`) and a gate warning (`:215-220`); no "No planter - hire or own" line exists anywhere in the frontend. |
| Field panel with seed, frost risk and optimum window | partial | partial | no | Optimum window is in the season plan (`season-plan.ts:114-125`); seed inventory lives in the Shop/Holdings, and frost risk is not grouped with it (only a generic frost message, `language.ts:609`). |
| Planting crew card with promise, price, capacity pill | partial | no | no | "Planting" is one service row with a blurb and a Book button (`contractor-desk.tsx:45-55,359-372,409-436`); the quote table now shows rate/pool/left per week (`:505-620`) but no promise, price range or per-service capacity pill. The engine already publishes service names and base rates (`contractor-capacity.ts:40-52,80-89`). |
| Wizard with "What happens next" checklist | partial | partial | no | The wizard is Field -> Service -> Week with a ticket preview (`contractor-booking-wizard.tsx:96-146`); Review has no seed, soil-temperature or plant-field checklist. The field list shows only id, crop and acres (`:148-174`) even though `fieldChoices` already collects soil temperature and trafficability (`entity-choices.ts:39-81`). |
| Hand-off card with "Plant field", seed picker, thermometer | no | no | no | No such card exists; after Confirm the wizard closes into the generic action dialog (`contractor-booking-wizard.tsx:74-94`). The generic plan tray can batch chores but carries no booking context (`plan-tray.tsx:41-119`; `GameScreen.tsx:636-690`). |
| Plant form with bounded seed/acres and advanced options | partial | partial | no | `plant_field` is a curated action (`action-catalog.ts:157-167`); the form has `seed_units` (min 0), variety, seed lot, population factor 0.5-1.5 and planter depth 0-12 in (`action-fields.ts:540-564`), with no bags-on-hand versus need and no Shop link. |
| Deal block before Confirm | partial | partial | no | The wizard preview is acres, week, rate, capacity and crew cost (`contractor-plan.ts:49-71`); seed cost and the soil gate are never beside it. |
| Disabled action with a visible reason | partial | partial | no | Generic actions disable with a stated reason (`action-catalog.ts:2639-2691`) and the dialog shows it; the hand-off does not exist, so seed or cold-soil reasons are not at the point of decision. |
| Immediate-use rejection naming Plant field | partial | partial | partial | The engine rejects immediate plant/drill with `ENABLING_TOOL_REQUIRED` and `enablingTool: plant_field` (`hire-contractor.ts:262-280`); the booking projection now carries `enablingTool`/`nextEnablingTool` (`observe-views.ts:5439-5453`), and the engine emits a plant-booking notice "use plant_field with the booking id" (`observe-alerts.ts:2943-2975`) that the notices feed can render as an action chip (`journal-panel.tsx:958-971`). The player-facing language for `ENABLING_TOOL_REQUIRED` is still generic ("Follow the named enabling tool", `language.ts:576-577`), and the contractor desk never renders the booking's `nextEnablingTool`. |
| Stand report with population, emergence and seed used | partial | partial | no | The stand card shows population vs target, the engine replant verdict and the outlook (`field-stand-card.tsx:426-622`, numbers at `:504-541`, outlook at `:572-573`); it is not linked from a crew booking and does not report seed used against the two costs. |
| Two ledger lines and journal reconciliation | partial | partial | no | The booking posts its locked contractor cost (`hire-contractor.ts:613-646`) and planting consumes the booking plus seed through the planting order (`registry-work-order-planting.ts:244-336,769-775`); the journal lists postings (`journal-panel.tsx`) but no receipt pairs the crew and seed lines. |
| Separate booking and planting receipts | partial | partial | no | The generic action dialog has a receipt stage (`action-dialog.tsx:115,476-499,1043-1090`); the contractor wizard has no receipt stage and exits to the form (`contractor-booking-wizard.tsx:74-94`). |
| Cancellation with penalty/standing preview, seed untouched | partial | partial | no | `cancel_contractor_booking` exists in the engine (`machinery.ts:1986-2035`) and the 25% penalty plus -3 standing settle once (`coop-system.ts:740-807`); the wizard shows the 25% penalty estimate (`contractor-booking-wizard.tsx:131-134`) and a selected booking can show `cancellationPenaltyCents` (`contractor-desk.tsx:184-189`; `observe-views.ts:5493-5495`), but there is no frontend cancel action, no standing preview and no receipt. |

## Gaps

- (partly fixed) The two-step nature is now in the data and in the notices feed - `nextEnablingTool` is projected (`observe-views.ts:5451-5453`) and the plant-booking alert names `plant_field` with the booking id (`observe-alerts.ts:2968-2972`) - but the contract card still never says "Next: plant field" because the contractor desk does not read those fields (`contractor-desk.tsx:171-223`).
- The wizard's field list still carries only id, crop and acres, not soil temperature, seed on hand or trafficability (`contractor-booking-wizard.tsx:148-174`; `entity-choices.ts:39-81`).
- No hand-off card keeps the plant action visible after booking; the player must remember to find `plant_field` again.
- The plant form has no "bags on hand vs bags needed" state and no Shop deep link for a shortfall (`action-fields.ts:540-564`).
- The stand card is not tied to the booking, so the two cost lines (crew and seed) are never reconciled together.
- Bookings still carry `status: 'locked'` unconditionally (`observe-views.ts:5477`) and cannot be cancelled or retried from the UI even though the engine tool exists (`machinery.ts:1986-2035`).
- (new) The quote table has dash fallbacks for pool/left, but the protocol still coerces an unpublished `remainingCapacityPct` and `quotedRateCents` to 0 (`observation.ts:1515-1516`), so an unpublished week can read "0% left" and "$0.00/ac" instead of "not published" (`contractor-desk.tsx:584-601`).
- (new) A selected booking now exposes the cancellation penalty as a raw hint row, but the standing loss is only described in the standing panel's prose ("reports its forfeited penalty and standing loss in the notices feed", `contractor-desk.tsx:650-654`), not previewed at the moment of cancelling.
- The service row's Book binding is textual (matches the tool label/description, `contractor-desk.tsx:359-372,425-434`), so a service with no matching action silently disables rather than naming the missing tool.

## Proposed UX

- **Field card planting line:** "Window open · soil 12 °C · seed 0 bags · no planter" with "Book crew" and "Plant field" as two distinct verbs, so the split is visible before any booking.
- **Planting board card:** planter glyph, "Custom planting", "Reserves a planting crew - you still plant the field", "$32-$80/acre by demand" (base $32, 2.5x ceiling), next week and a capacity pill.
- **Planting drawer:** base rate, peak week, the 8-week strip, "What this does / does not do" (reserves crew-days; does not plant, does not supply seed), and the standing meter with its allocation factor.
- **Wizard Review:** "What happens next" checklist - seed on hand (bags), soil temperature against the 10 °C gate, plant field - plus acres x rate = total, crew-days, cash after and the 25% penalty.
- **Confirm receipt:** week, crew-days, cost, "planting not done", with "Plant field" and "Done"; it stays until dismissed.
- **Hand-off card (persistent):** field name, a seed picker (crop, variety, bags on hand, price, "not enough seed" inline with a Shop link), a soil thermometer ("12 °C of 10 °C - gate open"), acres prefilled and bounded, depth and population under "More options", and one big "Plant field" button disabled only with a written reason.
- **Deal block:** seed bags x price, acres, population target, soil temperature against the gate - shown before Confirm so both costs are seen before either posts.
- **Planting receipt:** stand established, seed used, crew cost and seed cost as two lines, with "Plant another field".
- **Stand report:** population vs target bars, emergence forecast, seed used, and a scouting link; it opens from the receipt, not only from the Crop desk.
- **Cancel booking:** a contract-card action with "25% penalty $X · standing -3 · crew-days released" before Confirm, then a receipt that leaves seed untouched.
- **Immediate-use rejection:** if the player tries to use the hire as the planting, the dialog says "The crew is booked, but planting happens on the field. Use Plant field." and focuses the hand-off.

## Data and server needs

- Surface `nextEnablingTool`, `recordedOnly`, `cancellationPenaltyCents` and `enablingApplied` (already in `ContractorBookingView`, `observation.ts:1480-1501`) on the contract card, and stop hard-coding `status: 'locked'` (`observe-views.ts:5477`).
- Give the immediate-use rejection a specific player message instead of the generic `ENABLING_TOOL_REQUIRED` line (`language.ts:576-577`), using the structured `enablingTool` the engine already returns (`hire-contractor.ts:262-280`).
- Project seed bags on hand and price per variety into the field/hand-off view, plus the soil-temperature gate (`season-plan.ts:84-88,114-148,215-220`).
- Add a booking-linked stand projection (population vs target, emergence, seed used) from the plant settlement, reusing the stand card (`field-stand-card.tsx:426-622`).
- Expose `cancel_contractor_booking` (`machinery.ts:1986-2035`) with a penalty and standing preview, and keep the seed untouched in its receipt.
- Stop defaulting unpublished quote fields to 0 at the protocol boundary (`observation.ts:1515-1516`) so the table can say "not published".

## Accessibility

- Soil temperature has a numeric value, a unit and a labelled band, never colour alone; the thermometer's accessible name is "Soil 12 C - in the window".
- The hand-off card is reachable from the plan tray and the field card, and focus moves to "Plant field" after booking.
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

- **Assuming the booking planted the crop** - prevention: the hand-off card with a big "Plant field" button stays visible until planted; recovery: an immediate-use attempt is rejected with the redirect (`hire-contractor.ts:262-280`).
- **Planting with no seed** - prevention: the seed picker shows "not enough seed" before Confirm; recovery: the inline Shop link keeps the booking and the field intact.
- **Planting into cold soil** - prevention: the thermometer shows the value against the gate (`season-plan.ts:136-148`); recovery: the booking stays and the player can wait or choose a warned planting if the engine allows.
- **Losing costs in the ledger** - prevention: the journal keeps crew and seed as two lines; recovery: the stand report reconciles seed used with the cost.
- **A seed shortage as a silent disabled button** - prevention: bags on hand, bags needed and the shortfall are stated before Confirm; recovery: the inline Shop link keeps the booking.
- **A booked week read as a guaranteed planting date** - prevention: the card calls the week capacity, not a date the crop will be in; recovery: the hand-off stays until the stand exists.
- **Trust risk: an unpublished week read as full at $0.00** - prevention: "not published" survives the protocol boundary (`observation.ts:1515-1516`); recovery: the next week with a published count is shown (`contractor-desk.tsx:610-617`).

## Emotional experience and pacing

- **Before:** time pressure - the window is open and every delayed day costs yield.
- **During:** focused logistics - capacity, seed and soil temperature in one flow.
- **After:** satisfaction at a stand report with population near target.
- **Peak and ending:** the planting confirmation with the stand established is the peak; the stand report is the ending. Remove the feeling that the crew alone made the crop.

## Juice and feedback moments

- **Booking confirmed** (level 2): the plan-tray entry shows "Crew booked - Next: plant field" and focus moves to the hand-off; reduced motion: instant focus, no slide; sound: none.
- **Planting** (level 3): seed rows draw across the field and the population counter settles; reduced motion: final stand numbers; sound: seed drum rattle, opt-in.
- **Cold-soil gate** (level 1): the thermometer shows the day the window opens; reduced motion: same; sound: none.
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
- [ ] An unpublished crew-day or rate value reads "not published", never 0 or "$0.00".
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the path from booking to hand-off to receipt is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical, no lot id or tool name appears on the hand-off, and a test names the rejection-and-redirect.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned; the UX shows their outcome, it does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.
