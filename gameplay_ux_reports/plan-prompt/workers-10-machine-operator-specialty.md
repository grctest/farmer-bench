# Machine operator specialty - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-10-machine-operator-specialty.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the machine detail already carries condition, service hours, fuel, power, header/setting rows and field-condition warnings, the work-order board flags an unqualified operator or a service-due machine, the contractor desk compares quotes, and a machine-care wizard routes to existing care actions; but there is still no staged work-order builder that connects header fit, combine settings and a live loss number to a bind decision, and the operator card still lacks today's assignment and reliability. A machine-care wizard and a cold-watch card exist, but neither reaches the order form.

## What the prompt asks for

- A staged, checkable work order: operation, field, machine, implement, operator, settings.
- Care taught in place: engine hours, service intervals, condition bands, grounding, lay-up and warm-up.
- Setup that matters: header fit for the standing crop and combine settings inside their windows, with harvest loss shown.
- Honest limits: fuel reserve, cold starts, mud, and one operator on one machine.
- A priced contractor fallback when the farm's own capacity is short.
- A machine card with a condition ring and band word, engine hours, hours to service, a fuel gauge with a reserve line, and cold/laid-up/leased/out-of-service badges.
- An operator card with specialty, skill, fatigue, today's assignment and reliability.
- A work-order builder with operation and field pickers, a compatible machine/implement/operator trio, a harvest settings panel and a running summary.
- A combine setup panel with three sliders, green target windows, a "why" line each and a live loss estimate.
- A header picker that enables what covers the crop and says "Doesn't fit this crop" on the rest.
- A contractor card with price, availability and crew days.
- Before commitment: required hours, fuel versus reserve, wear added, expected loss, wage or contractor cost and completion window.
- Warnings that name the exact gate, and blocked binds that name the gate plus the next valid action.
- After commitment: a journal line, updated hours and condition, field progress, and a loss or delay line.
- An in-dialog receipt with settled hours, fuel, wear, loss and cost, plus "Do another order".
- Progression from the first tractor to winter lay-up, cold starts, peak contractor fallback and multi-machine coordination.
- Accessibility: keyboard builder, typed slider values, meters in numbers and words, loss in percent and bushels/dollars, settings units, reduced motion, a table view of compatibility, 360 px stacking, 44 px targets and accessible names that match visible labels.
- The operator chip on the worker card, work order and machine binding; no invented spray certification.
- Standing duties, foreman dispatch with owner approval for high-cost orders, and an AI machine-day view of the bind, settings, gates and financial outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Operator specialty and qualifications | partial | partial | partial | Specialty text `people-desk.tsx:327-329`; qualified operations `people-desk.tsx:370-372`; readiness `people-desk.tsx:341-412` |
| Machine condition and grounding | partial | yes | partial | Condition gauge `equipment-desk.tsx:279-286`; tone only `equipment-desk.tsx:119-125`; plan warning `machine-plan.ts:79-112` |
| Engine hours and service due | partial | yes | partial | Service marker `machine-dossier.ts:1365-1401`; rendered `equipment-desk.tsx:1429-1433`; order flag `work-orders-desk.tsx:144-146` |
| Fuel gauge with reserve | partial | yes | partial | Yard fuel card `equipment-desk.tsx:855-890`; per-machine fuel `machine-dossier.ts:15-17, 239-241`; refuel action `equipment-desk.tsx:1025-1058` |
| Header fit for the crop | no | no | no | Read-only `Header & loss` `equipment-desk.tsx:1527-1531`; `headerLoss` `machine-dossier.ts:1204-1251` |
| Combine settings window and live loss | no | no | no | Settings rows `machine-dossier.ts:1227-1238`; tool schema `field-work.ts:651-678`; no green window and no loss response |
| Staged work-order builder | partial | partial | partial | Catalog verbs `action-catalog.ts:263-272`; generic form and stages `action-dialog.tsx:115, 477-500`; board `work-orders-desk.tsx:110-150` |
| Operator availability ("already on a job") | partial | partial | no | Disabled options carry detail `action-inputs.tsx:383-450`; busy copy `language.ts:297`; readiness `people-desk.tsx:341-412` |
| Contractor fallback with quote and crew days | partial | yes | no | Contractor data `contractor-desk.tsx:354-356`; quote comparison `contractor-desk.tsx:499-560`; `crew-plan.ts:99-154`; booking wizard `contractor-desk.tsx:393`; no link from the order flow |
| Capacity shortfall surfaced | partial | partial | partial | Capacity board `work-orders-desk.tsx:152-220`; no priced alternative |
| Pre-commit deal summary | partial | partial | no | Tailored previews only for six verbs `action-summary.ts:440-485` |
| In-dialog receipt | yes | partial | partial | Receipt stage `action-dialog.tsx:969-1134` |
| Empty state | partial | n/a | n/a | Generic board text `work-orders-desk.tsx:274-277`; no "pick a field or machine" |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

- The guided harvest entry binds only a machine and an operator (`action-catalog.ts:263-272`), even though the engine tool accepts a header, concave, fan, ground speed, rotor speed and sieve (`field-work.ts:651-678`).
- Header and combine settings are read-only rows (`equipment-desk.tsx:1527-1531`; `machine-dossier.ts:1227-1238`): no crop fit, no green window, no "why" line and no live loss.
- Loss is a header-loss percentage at best (`machine-dossier.ts:1216`); it is never shown as bushels or dollars, so the setting trade-off stays abstract.
- Condition is a bare gauge with a tone (`equipment-desk.tsx:279-286`); there is no band word or ring, and grounding is only a plan warning (`machine-plan.ts:79-112`), not a blocked bind.
- Cold-start risk is computed and shown on the Equipment desk (`equipment-desk.tsx:379-403, 1121-1140`), and mud/trafficability live in field conditions (`machine-dossier.ts:1262-1272`), neither in the order.
- The operator card is the generic worker card: today's assignment and reliability are missing (`people-desk.tsx:341-412`), and "busy" still surfaces as a disabled option or a post-commit error (`action-inputs.tsx:409-430`; `language.ts:297`).
- Contractor quotes are a separate desk (`contractor-desk.tsx:354-356, 499-560`); a capacity-short week on the work-order board (`work-orders-desk.tsx:152-220`) never offers a priced crew.
- The board is a status board, not an editor: there is no operation/field picker feeding it and no way to stage a draft order (`work-orders-desk.tsx:110-150`).
- The receipt is a generic money-line receipt (`action-dialog.tsx:969-1134`); hours, fuel, wear and loss appear only if the engine returns them as cents fields.
- **(new) The board's flags have no fix.** `operator not qualified` and `machine service due` are plain warning words with no link to the failing worker or machine action (`work-orders-desk.tsx:140-146`).
- **(new) The machine-care wizard is a router, not a care plan.** It previews condition, repair time, warnings and a next step and then forwards to an existing action (`machine-care-wizard.tsx:14-166`; `machine-plan.ts:43-112`), but it carries no hours-to-service or cost line and no harvest settings.

## Proposed UX

- **Work order builder** opened from a field card or the operations board: four steps, Operation → Field → Machine, implement & operator → Review, with the running summary pinned on the right and one primary verb.
- **Operation picker:** grouped cards for tillage, planting, harvest and hauling, each with a one-line purpose and its season window from `work-window.ts`; out-of-window operations stay visible, disabled, with the next open day.
- **Trio picker:** machine, implement and operator columns with a tick or a short reason per row. Incompatible rows say why ("26 ft header on a 180 hp tractor", "operator not qualified") instead of disappearing.
- **Harvest setup:** header picker that enables only headers covering the standing crop and says "Doesn't fit this corn"; three settings (concave, fan, ground speed) as sliders with typed values, green target windows, a "why" line each, and a loss readout in percent plus estimated bushels and dollars.
- **Gate list on Review:** grounded machine, fuel below reserve, header mismatch, settings outside the window, operator busy, capacity short - each row shows the exact number that failed and one fix button.
- **Contractor fallback card** inside Review when capacity is short: "No operator free. Custom combine: $X, available in 3 days, 2 crew days left", beside `Adjust plan`, never a silent drop.
- **Machine card upgrade:** condition ring with the band word (good / worn / poor / grounded), hours, hours to service, fuel gauge with a reserve line, and badges for cold start, laid up, leased and out of service, each with a consequence sentence.
- **Operator card:** specialty chip, skill, fatigue band, hours today, today's assignment and a reliability read, with busy and off-shift reasons kept visible.
- **Confirm and result:** the preview restates hours, fuel burn versus reserve, wear, expected loss, wage or contractor cost and the completion window; the receipt settles each line and offers "Do another order".
- **Manual:** keep the dense board and the schema form, but add typed settings, unit suffixes, the same gate rows as inline validation and a header column on the queue.
- **AI cockpit:** one machine-day strip per turn - the bind decision, settings chosen, gate results, hours, loss and cost - quiet, with no celebration, and rejected binds explained in plain words.
- **Empty state:** "No work orders. Pick a field or a machine to begin." with two entry buttons.

## Data and server needs

- Project header compatibility per crop and machine, not only width and loss rows (`machine-dossier.ts:1204-1251`).
- Project each combine setting with its legal range, green window, effect direction and a loss response the UI can evaluate before commit (`field-work.ts:651-678`).
- Project loss as percent, estimated bushels and estimated dollars from the engine's loss math.
- Project a condition band word and a grounded flag that blocks binding, not only a warning (`machine-plan.ts:79-112`).
- Project cold-start risk, trafficability, lay-up and lease state into the bind gates (`equipment-desk.tsx:379-403`; `machine-dossier.ts:1262-1272`).
- Project operator availability (busy order, shift, fatigue, reliability) into the trio picker (`people-desk.tsx:341-412`).
- Project contractor quotes with availability and crew days into the builder's fallback card; the quote table already exists (`crew-plan.ts:99-154`; `contractor-desk.tsx:499-560`).
- Keep `harvest_field`'s input schema as the source of bounds and defaults; no hand-copied ranges in the UI (`field-work.ts:651-678`).

## Accessibility

- The builder is keyboard-navigable in one tab order; sliders accept typed values, arrow keys and Home/End.
- Condition, fuel and loss meters always carry a number and a word, never colour alone; the green window is also described in text.
- Harvest loss shows percent and estimated bushels or dollars, and units follow Settings (acres/hectares, litres/gallons, mph/km/h) with exact values kept internally.
- Compatibility lists can be read as a captioned table, not only as chips or ticks.
- Reduced motion stops the field-progress animation; the progress text and settled values remain.
- At 360 px the builder stacks to one column with no horizontal overflow, Bind and Review keep 44 px targets, and each control's accessible name matches its visible label ("Concave", "Fan", "Ground speed") rather than the engine argument name.

## Player mental model and learnability

- **Prerequisites:** the student knows a field operation needs a machine and an operator, and can read a condition or fuel number.
- **Likely misconception:** any header and any settings will harvest fine. The header must match the crop, and concave, fan and speed outside the green window raise harvest loss.
- **First success:** run a tillage order with the owner, then a harvest order with a matched header and a low loss estimate.
- **Teaching order:** the work-order builder, then the header picker, the combine settings, service and fuel, and finally the contractor fallback.
- **Safe practice:** the first tractor work needs no specialty, and the loss panel is live before confirm so tuning is free.

## Usability risks

- **Binding with a mismatched header** - prevention: incompatible headers say "Doesn't fit this crop" and are disabled; recovery: `Choose a compatible header` keeps field and operator.
- **Ignoring a grounded machine** - prevention: the condition ring shows the band and the bind is blocked below the floor with the repair cost quoted; recovery: `Repair`.
- **Skipping service** - prevention: "Service due in 6 h" on the card and a breakdown-risk line in Review; recovery: `Service now` or `Go anyway` with the risk shown.
- **Assuming the contractor fallback is the same economy** - prevention: the fallback card prices the custom crew separately with availability; recovery: the summary compares both side by side.
- **Reading harvest loss as settled** - prevention: loss is labelled an estimate with its basis beside the number; recovery: the post-run result line shows actual loss and the difference.
- **A combine setting left outside its window** - prevention: the slider is bounded, the green window is marked and the loss warning is inline; recovery: the value clamps on blur with the reason and Review stays blocked until it is inside.
- **A board flag with no next step** - prevention: each flag links to the failing worker or machine action; recovery: the link opens the fix with the id prefilled.

## Emotional experience and pacing

- **Before:** the anticipation of harvest with a machine that is finally ready.
- **During:** tinkering with settings while watching the loss number move - the tinkering is the fun.
- **After:** pride in a clean run; a clear lesson from a breakdown.
- **Peak and ending:** the harvest running at low loss is the peak; the field progress bar is the ending. Remove the feeling that settings are cosmetic.

## Juice and feedback moments

- **Settings inside the window** (level 1): each slider's target band turns green and the loss estimate falls to the new value; reduced motion: same; sound: none.
- **Harvest completes** (level 3 at the first harvest milestone, level 2 after): the field progress fills and the harvest total settles exactly on the engine value; reduced motion: final values with a highlight; sound: combine rumble, opt-in.
- **Breakdown** (level 2): the machine card shows the grounded band and the repair action; reduced motion: static card; sound: none.

## Open questions

- Is a three-slider combine setup teachable in one harvest, or does it need a guided preset first?
- Do students trust the loss estimate enough to tune settings, or does an estimate invite ignoring the panel?
- Should the contractor quote appear before or after the player sees their own capacity shortfall?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can create, preview and run a harvest order without reading JSON.
- [ ] A machine that is grounded, laid up, cold, or out of fuel is blocked with a specific reason and a fix.
- [ ] Header fit is enforced and explained before the order can start.
- [ ] Combine settings show their effect on loss inside the setup panel.
- [ ] Capacity shortfall offers a priced contractor fallback instead of silently dropping work.
- [ ] Engine hours, condition and service due dates are visible on the machine card at all times.
- [ ] Rejected orders consume no fuel or engine hours and mint no crop work.
- [ ] No raw tool name, argument name, JSON or id appears on the builder; headers and operators are named, not keyed.
- [ ] Every combine setting is bounded with a unit, a default and the green window marked; the loss figure is labelled an estimate.
- [ ] The summary shows current machine state (hours, condition, fuel) beside each choice, and the whole deal is visible before Review.
- [ ] The completed order ends in an in-dialog receipt with hours, fuel, wear, loss and cost, and a "Do another order" action.
- [ ] At 360 px the builder has no horizontal overflow, axe reports no serious/critical violations, and a test fails if the header gate stops explaining itself.

## Core dependencies (out of scope)

- Wear curves, breakdown rolls, service intervals, loss math, cold-start penalties, trafficability and contractor pool sizing are engine rules; the UX surfaces them.
- The machine catalog's power, capacity and header scope are catalog data; the UX reads them.
- The green setting windows and their loss response are engine calibration; the UI explains them but must not invent them.
- Off-duty life is not simulated; no housing or family screens for operators.
