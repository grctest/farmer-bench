# Flower seasonal-labor farmer (peak cutting crew and delivery commitments) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already carries a crew hierarchy, coverage gaps, an hourly payroll board, certifications, training progress, a roster and a guided task wizard, and the Finance desk shows flower margin and cut counts, but there is no peak calendar, hire market, PPE/payroll/filing card, delivery-readiness panel or cost per cut.

## What the prompt asks for

- Read the crew before the peak: candidate depth, wage asks, current skill, exposure and the next enabling tool.
- Hire into the peak with seasonal premium, skill bands, candidate identity and a clean rejection rollback.
- Schedule cuts only to qualified hands, through standing duties and delegated work orders, with a binder that checks qualification rather than a caller label.
- Develop the crew: training, coaching and promotion that actually change cutting quality or speed, with morale and resignation risk explained.
- Protect the crew: fatigue and rest, PPE stock and inspection, safety evaluation, and injuries that honestly change capacity or cost.
- Pay and file on time: payroll with deposit and penalties, workers' comp, labour-compliance filings and deadline alerts.
- Know the cost per cut, joined to hiring cost, wage bands, onboarding hours and delivery commitments.
- Repeat the whole cycle next season across a year boundary.
- Guided Farm surfaces: a People desk with Peak calendar, Hire market, Crew board, Delivery commitments and Payroll & filings, plus suggestion cards, journal and inbox.
- Manual: the labour, training, performance, safety and compliance tool groups as schema-driven forms with worker pickers.
- AI cockpit: a labour job view of hires, schedules, training, PPE and payroll calls with state deltas and rejected codes.
- Accessibility: a full keyboard path, icon-plus-word status, units and tabular figures, a compact crew table and a text peak summary, reduced motion, and 8th-grade copy with ramp, peak premium, PPE, workers' comp and cost per cut explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peak calendar: bloom band, delivery flags, headcount against need | no | no | no | `DeskViews` has no people or flower-phase slice (`protocol.ts:931-962`); the Finance flower panel shows money and cuts only (`finance-desk.tsx:727-765`) |
| Hire market with candidate cards, premium tag and first-week cost | partial | yes | partial | `hire-worker` action (`action-catalog.ts:425-430`); `get_hire_market` engine tool (`labor.ts:896-940`); the People desk renders only employed crew (`people-desk.tsx:536`, `observation.ts:1049-1075`) |
| Crew board per cutter: skill, fatigue, hours, PPE, morale, risk, assigned cut | partial | partial | no | Worker cards and roster (`people-desk.tsx:187-266,648-726`); fatigue and morale chips but no PPE, resignation risk or cut tag; thresholds at `crew-plan.ts:467-470` |
| Qualified cut binding and standing duties | partial | yes | partial | `assign-task` (`action-catalog.ts:461-465`); `worker-task-wizard.tsx:140-231` picks any worker and hours with no qualification gate; chores are hard-coded (`worker-task-wizard.tsx:11-27`) |
| Delegation and task queue | partial | yes | partial | Duties card (`people-desk.tsx:783-805`); task queue (`people-desk.tsx:887-955`); delegation tools unlock after the first hire (`delegation.ts:36`) |
| Training, coaching, promotion with a visible effect | partial | yes | no | `manage-workforce` and `train-worker` (`action-catalog.ts:432-445`); certifications and exam retries (`people-desk.tsx:996-1041`, `crew-plan.ts:655-695`); no coaching or promotion control |
| Morale and resignation risk | partial | partial | no | Morale chip (`people-desk.tsx:227-231`); low-morale gap (`crew-plan.ts:543-549`); `resignationRisk` exists (`crew-morale.ts:13`) but is neither projected nor shown |
| Fatigue and rest | partial | yes | no | Fatigue chip (`people-desk.tsx:224-226`); `rest_worker` (`registry/labor.ts:830`); crew-rest suggestion (`suggestions.ts:276-289`); no per-row Rest action |
| PPE stock, inspection and safety | no | partial | no | `buy_ppe` (`compliance.ts:955-1010`); flower-cut PPE gate (`labour-compliance.ts:222`); nothing renders PPE stock or the hazard factor |
| Payroll with deposit, comp premium, deadline and penalty | partial | yes | no | Payroll deadline alert (`observe-alerts.ts:834-842`); the board is hourly-only (`crew-plan.ts:572-605`, `people-desk.tsx:382-390`); comp premium is split at `labor-payroll.ts:19-120` |
| Labour-compliance filings | partial | yes | no | Filing alerts (`observe-alerts.ts:815-833`); `file_labour_compliance` (`compliance.ts:924-954`); no People desk card |
| Delivery commitments with readiness and a shortfall action | no | partial | no | Recurring florist programme with slots and shortfall charge (`specialty-contracts.ts:1004-1029`); settle action (`action-catalog.ts:887-893`); the Settlement desk lists contracts generically (`settlement-desk.tsx:206-239`) |
| Cost per cut with a breakdown | partial | partial | no | The flower budget carries labour cost and cut count (`flower-enterprise.ts:170-201`), but the view drops labour (`protocol.ts:1106-1125`, `observation.ts:715-741`); Finance shows margin and cuts only (`finance-desk.tsx:755-765`) |
| Season recap on crew, cuts and deliveries | no | no | no | `season-recap.ts` has no crew, cut or delivery rows |
| Warnings and journal rejections | partial | partial | partial | Generic alert and deadline suggestions (`suggestions.ts:290-326`); no peak, PPE, payroll-short or delivery-window card |
| Empty state | yes | n/a | n/a | "No workers are employed yet" (`people-desk.tsx:655`), not the prompt's peak-oriented copy |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no peak calendar anywhere: bloom peak, florist delivery flags and cutters-needed are not projected, even though seasonal crew demand exists in the engine (`labour-management.ts:105-112`) and peak phases extend the onboarding ramp (`labour-ramp.ts:22-40`).
- The hire market has no card, no wage comparison and no premium tag; the People desk only shows people already employed (`people-desk.tsx:536`).
- `context.workers` drops most of what the engine publishes: `crewReadiness` includes manager, performance, duties, span, injury and wage details (`observe-views.ts:4055-4125`), while the wire projection keeps only name, role, skill, wage, fatigue, morale, certifications and injury flags (`observation.ts:1049-1075`).
- There is no PPE state, payroll amount owed, payroll due date, penalty, workers' comp premium or filing status in the People desk; only an hourly-rate table (`people-desk.tsx:371-434`).
- The guided task wizard cannot refuse an unqualified cutter and does not show the ramp's reduced output; it prices hours times wage only (`worker-plan.ts:48-68`).
- Resignation risk, no-show probability and performance are engine concepts with no surface (`observe-views.ts:4059-4108`, `crew-morale.ts:13`).
- The flower enterprise panel reports margin and cuts but not labour cost, cull share, headroom or delivery readiness (`finance-desk.tsx:727-765`); the protocol view omits `labourCents` and `costStack` that the engine computes (`flower-enterprise.ts:170-201`).
- Deliveries are visible only as generic contract records; there is no "crew can cut 90% by the window" readout and no shortfall action in bunches.
- Season recap has no crew-over-time, cost-per-cut or deliveries-met lines, so the second-season plan has no memory to build on (`season-recap.ts`).
- Every cut, hire and payroll rejection is only in the generic journal; there is no People-specific inbox grouping or next-action link.

## Proposed UX

- Keep the People desk as the peak workspace but lead with a **Peak strip**: bloom peak band (e.g. "Cutting peak Apr 12-26"), florist delivery flags, "cutters 2 of 6" with the shortfall in expected bunches, and a payroll countdown ring. A "Text summary" toggle prints the same facts as two sentences.
- Below it, a **Hire market drawer** with candidate cards: skill band, wage ask, peak-premium tag, reliability, certifications, and a "wait until off-peak" comparison. Hires preview cost, ramp length and first-week wage before commit; a rejection keeps the candidate selected.
- Make the **Crew board** the heart: one row per cutter with icon-plus-word chips for skill band, fatigue hours, PPE state, morale band, resignation risk and the cut they are bound to. Expanding a row shows the reasons and three verbs: Train, Rest, Coach.
- Bind cuts through a **Cut preview** that names the cutter, zone, hours, expected stems and a cost breakdown (base wage, ramp factor, comp premium), and refuses an unqualified cutter with the enabling action (train, certify or choose another zone).
- Turn the **Delivery commitments** card into a per-order list: grade, bunches, window, readiness ("90% by Apr 20"), and one shortfall action (book a slot, settle early, cull with cost). Readiness is shown in bunches first, percent second.
- Replace the hourly table with a **Payroll & filings card**: wages accrued, comp premium separated, cash, days to deadline, deposit, PPE stock with its hazard factor, and open filings with due dates. One Pay action opens a ticket preview that reconciles wages plus premium.
- Show **cost per cut** on the flower panel: total cost divided by cuts, with a breakdown drawer that attributes hiring, wages, ramp and comp, each linking to its ledger line.
- Add a **Season recap** crew block: cuts, cost per cut, deliveries met and missed, quits and injuries, and a plain comparison of a short crew against a staffed one.
- Use progressive disclosure: peak strip and crew board always visible; hire market, payroll card and season recap are one layer down; raw tool forms stay in Manual.
- Empty state: "No crew yet. Hire your first cutter before the bloom peak; the ramp starts on day one."
- Every result leaves a journal line, an inbox entry linked to the worker or delivery, and updates the peak strip in place.
- One panel open at a time; the desk never shows more than the peak strip, the crew board and one drawer.

## Data and server needs

- Add a typed `people` slice to `DeskViews` (`protocol.ts:931-962`) sourced from the existing `crewReadiness` observation (`observe-views.ts:4055-4125`) plus `readiness.crew` (`observe-views.ts:4229`).
- Project payroll state: `payrollDueDay`, `wagesPayableCents`, overdue days, assessed penalty, withheld pay and comp premium from `crewPayRampProjection` and `labourComplianceObservation` (`observe-alerts.ts:3736-3781`).
- Project PPE stock, allocation and hazard factor from `get_labour_compliance_status` (`compliance.ts:955-1010`) and `ppeStatus` (`labour-compliance.ts:231`).
- Project hire-market candidates from `get_hire_market` (`labor.ts:896-940`) with skill, reliability, wage ask and index so the drawer can compare without opening the tool.
- Extend `FlowerEnterpriseView` (`protocol.ts:1106-1125`) with `labourCents`, the cost stack and per-crop headroom so cost per cut is not re-derived in the client; `flowerEnterpriseView` currently drops them (`observation.ts:715-741`).
- Project delivery commitments from signed specialty contracts: programme, unit, delivery day, slot, committed quantity and shortfall charge (`specialty-contracts.ts:1004-1029`).
- Keep `redactSeeds` in force; wages, performance and morale must survive redaction, and the peak band should not leak the demand seed.
- Add an entity reference to `InboxEntryView` (`protocol.ts:1179-1189`) so a rejection links to the worker, cut or delivery.

## Accessibility

- Keyboard path: People tab -> Peak strip summary -> crew row -> action -> dialog -> confirm; `office-dialog.tsx` and `action-dialog.tsx` already use `useFocusTrap`, and focus must return to the row.
- Never colour-only: peak, fatigue, PPE, morale and risk each carry an icon and a word, matching the prompt's requirement.
- Units and tabular figures everywhere: "$38/day", "1.3x peak", "0.07/stem", "11 fatigue hours"; right-aligned numeric columns in the crew and payroll tables.
- The crew board keeps a compact table mode and the peak calendar a text summary; both are the same data, not a separate view.
- Reduced motion stops the peak strip and count-ups; the final values appear, and no meaning depends on the ring animation.
- 8th-grade copy with glossary chips on first use for ramp, peak premium, PPE, workers' comp and cost per cut; the glossary today has only fatigue and crew day (`glossary.ts:380-392`).

## Player mental model and learnability

- **Prerequisites:** work takes people; people tire and need protection; new hands are slower; wages are owed whether or not the crew cuts.
- **Likely misconception:** more cutters always means more stems. The crew board must show skill, fatigue, PPE and qualification capping each cutter before the hire button encourages another body.
- **First success:** a ramped cutter completes a peak-day cut and the delivery card turns ready with the bunch count.
- **Teaching order:** delivery first (why the peak matters), then hire and ramp, then schedule, then fatigue and PPE, then payroll and filings, then cost per cut.
- **Safe practice:** practice mode; hires are previewed; rest and training are reversible; a rejected cut keeps its inputs.

## Usability risks

- **Peak premium is a surprise** - prevention: the tag on the candidate card and in the hire preview; recovery: a wait-until-off-peak comparison with the saved wage.
- **A ramp is read as absence** - prevention: "works at reduced capacity until Mar 22" on the row; recovery: the cut planner's expected output uses the ramp factor.
- **Fatigue is ignored until injury** - prevention: fatigue is always visible with a Rest action; recovery: reassign the cut from the crew board.
- **Cost per cut is misread as the wage** - prevention: the cost line names hiring, wages, ramp and comp, with a breakdown; recovery: the season recap reconciles to ledger lines.
- **Payroll premium is read as a fee** - prevention: the pay ticket separates wages from comp premium and shows the deposit; recovery: the receipt matches the card.

## Emotional experience and pacing

- **Before:** pressure from the approaching peak and responsibility for the people.
- **During:** energetic, hands-on coordination, with small victories as ramped cutters speed up.
- **After:** pride when deliveries go out; concern when someone is hurt or quits.
- **Peak and ending:** the peak is the fully staffed day with all deliveries ready; the ending is the season recap on crew and cost. Remove grind and blame: no fatigue penalty without a warning and a rest option.

## Juice and feedback moments

- **Peak hire** (level 2): the crew row fills and the headcount line steps toward the need; reduced motion: static row; sound: one welcoming note, opt-in.
- **Delivery ready** (level 3, milestone): the delivery card checks green with the bunch count and the window; reduced motion: static check; sound: a warm chime, opt-in.
- **Fatigue warning** (level 2): an amber chip with hours and a Rest button; reduced motion: static chip; sound: one low note, opt-in.
- **Payroll settled** (level 2): wage lines settle in order and the deadline ring empties; reduced motion: final lines; sound: a soft ledger click, opt-in.

## Open questions

- Should the peak calendar show exact dates or a probability band, and does the band change what a student plans?
- Does a student learn cost per cut better from one headline number or from the four-line breakdown first?
- How much crew personality builds attachment without distracting from the cut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The peak strip shows the bloom peak and crew headcount against need before any hire.
- [ ] A hire preview states the peak premium, ramp length and first-week cost.
- [ ] A cut binds to a qualified cutter, and an unqualified assignment is refused with a reason and an enabling action.
- [ ] Fatigue, PPE and morale each show a state, a word and an action.
- [ ] A delivery shows readiness in bunches and a shortfall action before its window closes.
- [ ] Payroll shows amount owed, cash, deadline and the premium separated from wages.
- [ ] Cost per cut is shown with its hiring, wage, ramp and comp breakdown.
- [ ] Each stage - orientation, hiring, scheduling, development, safety, payroll, delivery - has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Peak premiums, ramp factors, injury rolls, morale thresholds, comp costs and penalty amounts are engine calibration; the UI can only display them.
- Whether a flower cutting task and a per-cut labour rate exist is catalog/engine truth; a generic labour path is not proof of a flower loop.
- Florist delivery windows and standing gates are engine truth; if a crew-linked delivery miss cannot be produced, the UI must show the priced shortfall honestly.
- If the engine does not publish cost per cut, the desk shows the components it has rather than a fabricated rate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no peak calendar anywhere: bloom peak, florist delivery flags and cutters-needed are not projected, even though seasonal crew demand exists in the engine (`labour-management.ts:105-112`) and peak phases extend the onboarding ramp (`labour-ramp.ts:22-40`).
  - The hire market has no card, no wage comparison and no premium tag; the People desk only shows people already employed (`people-desk.tsx:536`).
  - `context.workers` drops most of what the engine publishes: `crewReadiness` includes manager, performance, duties, span, injury and wage details (`observe-views.ts:4055-4125`), while the wire projection keeps only name, role, skill, wage, fatigue, morale, certifications and injury flags (`observation.ts:1049-1075`).
  - There is no PPE state, payroll amount owed, payroll due date, penalty, workers' comp premium or filing status in the People desk; only an hourly-rate table (`people-desk.tsx:371-434`).
  - The guided task wizard cannot refuse an unqualified cutter and does not show the ramp's reduced output; it prices hours times wage only (`worker-plan.ts:48-68`).
  - Resignation risk, no-show probability and performance are engine concepts with no surface (`observe-views.ts:4059-4108`, `crew-morale.ts:13`).
  - The flower enterprise panel reports margin and cuts but not labour cost, cull share, headroom or delivery readiness (`finance-desk.tsx:727-765`); the protocol view omits `labourCents` and `costStack` that the engine computes (`flower-enterprise.ts:170-201`).
  - Deliveries are visible only as generic contract records; there is no "crew can cut 90% by the window" readout and no shortfall action in bunches.
  - Season recap has no crew-over-time, cost-per-cut or deliveries-met lines, so the second-season plan has no memory to build on (`season-recap.ts`).
  - Every cut, hire and payroll rejection is only in the generic journal; there is no People-specific inbox grouping or next-action link.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
