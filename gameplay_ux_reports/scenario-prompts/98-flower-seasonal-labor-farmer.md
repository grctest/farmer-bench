# Flower seasonal-labor farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already carries a real crew board, a payroll board with deadline and overdue state, employer-obligation and reserve disclosures, coverage gaps, a training/exam ledger and a guided task wizard, but there is no peak calendar, hire market, candidate card, peak-premium or ramp preview, per-cutter PPE or resignation-risk state, florist delivery-commitments panel, or cost-per-cut surface.

## What the prompt asks for

- A People desk with a peak calendar (bloom peak band, florist delivery flags, crew headcount against need), a hire market drawer, a crew board (skill, fatigue, PPE, morale per cutter), delivery commitments, and a payroll-and-filings card.
- Candidate depth, wage asks, current crew skill, exposure and the next enabling tool readable before the peak.
- Seasonal hiring with peak premiums, skill bands, candidate identity and clean rejection rollback.
- Cut scheduling bound to a qualified cutter through standing duties and delegated work orders, not a caller label.
- Training, coaching and promotion that change cutting quality or speed, with morale and resignation risk visible and explained.
- Fatigue and rest, PPE stock and inspection, safety evaluation, and injuries that honestly change capacity or cost.
- Payroll with deposit and penalties, workers' comp, labour-compliance filings and deadline alerts.
- Cost per cut joined to hiring cost, wage bands, onboarding hours and delivery commitments.
- A repeatable second season across a year boundary.
- Manual tool groups (`get_hire_market`, `hire_worker`, `set_worker_schedule`, `train_worker`, `rest_worker`, `buy_ppe`, `pay_payroll`, `file_labour_compliance`) as schema-driven forms with worker pickers.
- An AI labour job view listing hires, schedules, training, PPE and payroll calls with state deltas and rejected codes.
- Previews, receipts, plain rejection copy with the next valid action, keyboard completeness, 360 px layout and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peak calendar: bloom band, delivery flags, headcount vs need | no | no | no | No peak surface; `isPeakHirePhase` is engine-only (`labour-management.ts:609`) and bloom stage is explicitly unpublished (`field-stand-card.tsx:573-590`) |
| Hire market with candidate cards | no | partial | no | `get_hire_market` returns pool size and each candidate's skill, reliability and ask (`labor.ts:896-955`), but the guided receipt drops arrays (`manager.ts:341-352`) and the form offers a bare `Candidate slot` number (`action-fields.ts:633-642`) |
| Hire preview: peak premium, ramp, first-week cost, cash after | partial | partial | no | Labor accepts a dry run (`registry.ts:234-251`), so Review prints scalar details such as hiring cost, urgency premium and surge (`outcome-banner.tsx:218-235`, `labor.ts:735-757`); no candidate card, first-week total or cash-after line (`action-summary.ts:198-230`) |
| Crew board per cutter: skill, fatigue, hours, PPE, morale, resignation risk, assigned cut | partial | partial | no | `WorkerCard` shows skill, wage, fatigue band, day ring, overtime, morale and ramp (`people-desk.tsx:290-483`); no PPE, resignation risk or assigned-cut tag |
| Delivery commitments with readiness and shortfall action | no | no | no | The florist standing programme exists (`specialty-contracts.ts:1004-1038`) but is not projected; only a generic `settle_florist_demand` action exists (`action-catalog.ts:1322-1326`) |
| Payroll and filings card: owed, cash, deadline, comp premium, PPE stock, open filings | partial | partial | no | `PayrollBoardCard` shows deadline, wages due, withheld and overdue (`people-desk.tsx:995-1167`); obligations and reserve are separate (`people-desk.tsx:898-993`); comp split appears only in the generic preview (`labor-payroll.ts:216-224`) and no PPE stock is shown |
| Cut scheduling to qualified hands | partial | partial | partial | Harvest work orders carry an operator and an `operator not qualified` flag (`work-orders-desk.tsx:140-142`, `protocol.ts:4150`); worker pickers are named and availability-grouped (`entity-options.ts:48-137`); the People desk has no cut binder and the task wizard has no flower cut chore (`worker-task-wizard.tsx:17-33`) |
| Develop the crew: training, coaching, promotion that change output | partial | partial | no | `Train a worker` is a guided action (`action-catalog.ts:680-686`); the training ledger lists certs and attempts (`people-desk.tsx:1890-1935`) but no effect or cost preview; no promotion or coaching card |
| Protect the crew: fatigue and rest | partial | partial | partial | Fatigue badge and day ring (`people-desk.tsx:340-345`), a crew-rest suggestion (`suggestions.ts:394-407`), and `rest_worker` is a specialist form only (`labor.ts:830-877`) with no row-level Rest button |
| PPE stock, purchase and inspection | no | partial | no | `buy_ppe` is a guided action (`action-catalog.ts:1522-1528`) but `ppeId` is free text (`action-fields.ts:1009-1012`) even though the engine has a labelled profile table (`labour-compliance.ts:132-164`) |
| Injuries honestly change capacity or cost | partial | partial | no | Injured/ill badges (`people-desk.tsx:316-318`), coverage gaps (`crew-plan.ts:629-660`) and Night injury/comp claims (`labor-system.ts:860-890`); no capacity or covered-versus-uncovered cost shown |
| Cost per cut with breakdown | partial | partial | no | The flower budget publishes labour, cooler, packing, cull loss, margin and cut count (`flower-enterprise.ts:792-926`) and the Florist bench prints them (`florist-bench.tsx:183-219`), but no per-cut figure and no hiring/ramp attribution |
| Season recap: crew over time, deliveries, cost per cut | no | no | no | `season-recap.tsx:188-196` shows only labour penalties and the reserve bond; decision categories are crops/animals/money/other (`season-recap.ts:80-85`) |
| Empty state and warnings | partial | no | no | Roster and delegation empty states exist (`people-desk.tsx:1598-1601`, `1675-1679`); the only crew warning is the fatigue suggestion (`suggestions.ts:394-407`) |
| Plain rejection copy with the next valid action | partial | partial | partial | `WAGE_OUT_OF_BAND` is explained (`language.ts:239`); `WORKER_NOT_EMPLOYED` and `HEADCOUNT_EXCEEDED` have no player copy in `language.ts` |
| AI labour job view with deltas and rejected codes | no | no | partial | The decision trace files hiring under `workers` (`decision-trace.ts:49-55`) and explains rejected codes, but shows no state deltas and lives only on run detail (`RunDetail.tsx:580`) |
| Keyboard, focus return, 360 px, axe | partial | partial | partial | The action dialog traps focus and restores it (`action-dialog.tsx:137`, `useFocusTrap`); payroll and roster tables scroll horizontally inside `overflow-auto` (`people-desk.tsx:1067`, `1603`); per-worker action buttons are `size="xs"` (`people-desk.tsx:465-478`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No peak planning surface.** The peak is priced (`HIRE_SURGE_MULTIPLIERS`, `labour-management.ts:568-576`), the phase band is checked (`isPeakHirePhase`, `:609`) and the pool tightens (`:618-642`), but nothing in `_astro` reads any of it; the People KPI header still shows only cash, debt, NAV and solvency (`office-dialog.tsx:290-303`).
- **The hire market is an unreadable form.** The pool data exists (`labor.ts:930-950`) yet the Guided receipt can only print scalars (`manager.ts:341-352`), so candidates, asks and reliability never reach the player, and the form asks for a slot index with no list.
- **The hire premium is only visible after opening Review.** The surge and urgency premium are returned as post-call details (`labor.ts:735-757`) rather than shown on the decision surface, and there is no off-peak comparison or first-week cost.
- **Ramp is a chip, not a plan.** `Ramping 8d` (`people-desk.tsx:422-440`) and `onboardingNote` (`crew-plan.ts:262-302`) name days left, but not a completion date, reduced output, or which cut is planned on that hand; the engine's 1.25x hours factor (`labour-ramp.ts:20`) is never surfaced.
- **PPE is invisible where it blocks the cut.** A flower cut refuses without `cut_gloves` (`labor.ts:280-287`, `labour-compliance.ts:222-230`), yet the People desk shows no PPE stock and the purchase picker is a text field.
- **Resignation risk is engine-only.** `resignationRisk` and `moraleBand` exist (`crew-morale.ts:5-17`, `worker-performance.ts:375-392`) and the Night pass can roll a quit (`labor-system.ts:896-936`), but nothing is projected to `_elysia` or `_astro`, so a departure is still a surprise.
- **No delivery commitments.** Florist contracts carry a delivery day, slot, per-bunch premium and shortfall charge (`specialty-contracts.ts:1004-1038`), but the Seed ticket filter excludes the florist programme because it has no approved SKUs (`observation.ts:2739-2747`), and the contract book only shows marketing contracts (`contract-book.tsx:113-200`).
- **The payroll card hides its own split.** The board shows one "Wages due" number (`people-desk.tsx:1036-1040`); the 6% comp premium (`labour-management.ts:584`, `labor-payroll.ts:98-144`) appears only as a preview detail, and the deadline/penalty rule (`labour-management.ts:578-584`, `:776-790`) is never stated before Night.
- **No cost per cut.** The budget already joins cut count to labour (`flower-enterprise.ts:909-925`) but the People desk never reads `flowerEnterprise`, and payroll says "No weekly cost is derived" (`people-desk.tsx:1062-1066`).
- **The recap ignores the crew.** It lists labour penalties and the reserve bond (`season-recap.ts:188-196`) with no crew, cuts, deliveries or cost-per-cut comparison.
- **The desk is fourteen stacked cards.** `PeopleDesk` renders hierarchy, policy, owner day, side income, obligations, gaps, payroll, certs, roster, records, details, quick actions, delegation board, hints and training (`people-desk.tsx:1511-1937`), which is the "hundreds of open panels" failure the lens warns against.

## Proposed UX

- **One People desk with three layers.** Always visible: a season strip and a "Today" notice stack. One layer down: the crew board and the payroll summary. Withheld until asked: records, delegation policy, certification ledger and the raw market.
- **Season strip** across the top of the People desk: the current phase with its hire-surge tag (`Harvest · hires 1.4x`), per-flower-field cut windows drawn with the existing `WorkWindowStrip` (`work-window-strip.tsx:20-70`), florist delivery flags from the contracts, and a headcount line "3 cutters / 6 needed at peak" with the source of the need. Each marker is a glyph plus a word, never colour alone.
- **Hire market drawer:** one card per candidate - `Skill 1.4 · good`, `Reliability 82% · no-show 18%`, `$22.00/hr ask`, `Peak +35%`, `Hiring $90` - sorted by "ready now" then cheapest. The footer compares the cheapest weak hand against the priciest reliable one, and the peak premium is its own line with "wait until off-peak saves $X" where the engine can price both phases.
- **Hire preview:** candidate identity, skill band, wage with base and surge separated, one-time hiring cost, ramp length and completion day, first-week wage, and cash after. Confirm ends in a receipt: "Hired Rosa (W-3) at $29.70/hr · peak 1.4x · hiring $90 · cash after $4,210".
- **Crew board:** one row per cutter - name and role, skill band, `Fatigue 72/100 · Tired` with a rest button, `7 of 10 h today`, `PPE: cut gloves ok`, `Morale 62 · steady`, `Quit risk 31% · pay late + fatigue`, and `Cut: Field 2 · harvest order WO-14`. Expanding shows the reasons and the two best next actions.
- **Delivery commitments panel:** each florist order as a row - grade mix, bunches, window day and slot, readiness components ("crew hours left 6.5 · cut hours needed 4.0 · headroom 60 bunches"), and a shortfall line with the per-bunch charge and the action that would close it.
- **Payroll and filings card:** amount owed, cash, days to deadline, `Wages $1,880 + comp $113 = $1,993`, PPE stock, unfiled filings with due dates, and one Pay button. The amount defaults to the full bill; a partial payment keeps the remainder and the deadline visible.
- **Cut binder:** schedule a cut from the crew row with cutter, field, zone and hours; the picker groups qualified hands first and refuses an unqualified one with "needs field-work skill 0.5" rather than a disabled button.
- **Develop and protect sections:** training with cost, days and skill after; rest with the fatigue after; PPE purchase with labelled items and cost; safety inspection with its fee and result.
- **Warnings** collapse into one ordered stack at the top: peak in four days with a short crew, a cutter over the fatigue threshold, PPE below minimum, a filing due, payroll short by an amount - each with one action.
- **Season recap additions:** crew size over time, cuts, labour cost per cut, deliveries met and missed, and a thin-crew versus staffed comparison.

## Data and server needs

- `TurnContext` needs a labour slice carrying the hire market (`isPeak`, `surgeMultiplier`, candidate `index`, `skill`, `reliabilityScore`, `wageAskCents`), the payroll deadline with `amountCents` and the comp premium, per-worker `moraleBand` and `resignationRisk`, PPE allocation and hazard factor, `rampDaysRemaining` with a completion day, and each worker's bound work orders - all from the existing engine helpers (`labour-management.ts:609-735`, `crew-morale.ts:5-17`, `labour-ramp.ts:67-93`, `labour-compliance.ts:231-258`).
- A flower delivery projection: signed florist contracts with grade, bunch quantity, delivery day and slot, premium and shortfall rate, settled lots, and the published readiness components (`headroomBunches`, cut hours per field, crew hours left).
- A cut-window projection: per flower field `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and the enabling tool already exist in `fields` (`field-stand-card.tsx:573-590`); add a labelled "next cut estimate" only if the engine can convert GDD to a day.
- A cost-per-cut row built from `flowerEnterprise.byCrop` (`labourCents`, `cutCount`, `costStack`) with the hiring, ramp and comp components labelled and any unsupported share shown as Not published.
- `pay_payroll` and `hire_worker` previews should return the same priced fields the commit returns, plus cash after; the UI must not recompute the comp premium (engine helper `workersCompPremiumCents`, `labour-management.ts:792`).
- Elysia `labourDeskView` (`observation.ts:1491-1538`) is the natural carrier: it currently projects only penalties, markers and the reserve, and the florist contract projection needs a home beside `seedDeskView` (`observation.ts:2739-2781`).
- The AI cockpit needs per-call deltas (cash, worker count, headcount fatigue) on the decision trace, not only a domain group (`decision-trace.ts:49-55`).

## Accessibility

- **Keyboard:** People desk -> crew row -> action -> Review -> receipt, with Escape closing the dialog and focus returning to the invoking row; the action dialog already traps and restores focus (`action-dialog.tsx:137`), but the desk's per-worker `size="xs"` buttons (`people-desk.tsx:465-478`) fall under the 44 px target at 360 px.
- **No colour-only state:** fatigue, peak, PPE and quit risk each need an icon plus a word; the day ring already has a text equivalent (`people-desk.tsx:183-257`), and the new chips must follow it.
- **Units and tabular figures:** `$29.70/hr`, `1.4x peak`, `$0.07/stem`, `11 fatigue hours`, `72/100` - every money and rate field keeps its unit and `tabular-nums`.
- **360 px:** the payroll and roster tables currently scroll horizontally (`people-desk.tsx:1067`, `1603`); the crew board and payroll card should stack as labelled rows with no horizontal overflow, and the peak strip should wrap.
- **Reduced motion:** count-ups stop and final values appear; the delivery check and payroll settle keep a static final state.
- **Axe:** the People desk with the hire drawer open must be clean of serious/critical violations, and each control's name must include the person and the action ("Rest Maya", "Pay payroll").

## Player mental model and learnability

- **Prerequisites:** work takes people; people tire and need protection; new hands are slower; wages are owed whether or not the work pays.
- **Likely misconception:** more cutters always means more stems. The correction is the crew board showing fatigue, skill, ramp and qualification capping each hand's output, with the cut planner's expected hours beside it.
- **First success:** a peak-day cut completed by a ramped cutter and a delivery marked ready in bunches.
- **Teaching order:** delivery first (why the peak matters), then hire and ramp, then schedule, then fatigue and PPE, then payroll and filings, then cost per cut.
- **Safe practice:** practice mode with the hire preview and the cut preview; rest and training are reversible, and a rejection keeps the form values.

## Usability risks

- **Peak premium is a surprise.** Prevention: the surge tag on the candidate card and the split wage line in the preview. Recovery: the same card shows the off-peak ask so waiting is a visible choice.
- **A ramp reads as absence.** Prevention: "works at 80% until day 22" with a completion date, and the cut planner naming the ramped hand's expected hours. Recovery: the planner re-picks the next qualified cutter.
- **Fatigue is ignored until an injury.** Prevention: fatigue is always on the row with a Rest button and the threshold named. Recovery: reassign from the crew board, and the coverage-gap list offers the response (`people-desk.tsx:485-491`).
- **Cost per cut is misread as the wage.** Prevention: the cost line is a labelled estimate with its hiring, wage, ramp and comp components. Recovery: the season recap shows the same line over the year.
- **The payroll board reads as the whole bill.** Prevention: show the comp premium line or say "premium posts at payment". Recovery: the receipt separates wages and comp (`labor-payroll.ts:216-224`).
- **Typing cents in payroll or wage fields.** Prevention: prefill the full amount and show the dollar equivalent under the field (`action-inputs.tsx:537-595`). Recovery: the preview shows cash after before commitment.
- **A disabled cutter action explains itself only in a tooltip.** Prevention: an inline reason under the button ("needs training for the premium cut", "off until 14:00"). Recovery: the next qualified picker is one click away.

## Emotional experience and pacing

- **Before:** the pressure of an approaching peak and responsibility for the people, carried by the season strip and the headcount line.
- **During:** energetic, hands-on coordination - the satisfaction of a ramped hand speeding up and a delivery check turning ready.
- **After:** pride when deliveries go out; concern, not blame, when someone is hurt or quits.
- **Peak and ending:** the peak is the fully staffed peak day with all deliveries ready; the ending is the season recap on crew and cost. Remove grind and blame: no fatigue penalty without a warning and a rest option.

## Juice and feedback moments

- **Peak hire** (level 2): the crew row fills and the headcount line steps toward the peak need; reduced motion: static row; sound: a welcoming note, opt-in.
- **Delivery ready** (level 3): the delivery card checks with the bunch count and the window; reduced motion: static check; sound: a warm chime, opt-in - one loud event, not per order.
- **Fatigue warning** (level 2): an amber chip with hours and a rest button; reduced motion: static chip; sound: one low note, opt-in.
- **Payroll settled** (level 2): the wage and comp lines settle in order and the deadline ring empties; reduced motion: final lines; sound: a soft ledger click, opt-in.

## Open questions

- Should the peak calendar show exact dates, a GDD-based band, or only "peak now / soon" when the engine cannot promise a day?
- Does a student learn cost per cut better from one labelled number or from its four-line breakdown?
- How much crew personality builds attachment without competing with the cut decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The peak strip shows the peak hire band, crew headcount against need, and the next delivery before any hire.
- [ ] A hire preview states the peak premium separately from the base wage, the ramp length and the first-week cost, and a candidate is shown by skill, reliability and ask, not by slot number.
- [ ] A cut is bound to a qualified cutter, and an unqualified assignment is refused with a visible reason.
- [ ] Fatigue, PPE, morale and quit risk each show a state, a word and an action on the crew board.
- [ ] A delivery shows readiness in bunches and a shortfall action before its window closes.
- [ ] Payroll shows amount owed, cash, deadline and the comp premium separated from wages, and a partial payment keeps its remainder.
- [ ] Cost per cut is shown with its breakdown, or the unsupported share says Not published with a reason.
- [ ] Each stage (orientation, hiring, scheduling, development, safety, payroll, delivery) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or id appears on the peak strip, crew board or payroll card; candidates, cutters and filings are picked from named lists.
- [ ] An unqualified or unavailable cutter is refused with a visible reason, and an unknown wage is labelled, never shown as zero.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the ramp rule: a ramped cutter's expected output is lower than a trained cutter's and the cut planner shows it.

## Core dependencies (out of scope)

- Peak premiums, ramp factors, injury rolls, morale thresholds, comp costs and penalty amounts are engine calibration; the UI displays them (`labour-management.ts:568-584`, `labour-ramp.ts:5-31`).
- A bloom peak band and a florist delivery-readiness estimate are not published by the engine; the UI must show the cut window and GDD it does publish, and say Not published for the rest (`field-stand-card.tsx:573-590`).
- The hire market, resignation risk and PPE allocation are engine data that `TurnContext` does not yet carry; projecting them is server work, not a UI invention.
- Florist delivery windows and standing gates are engine truth; if a crew-linked delivery miss cannot be produced, the UI shows the priced shortfall honestly (`specialty-contracts.ts:1004-1038`).
- The comp premium and late-payroll penalty are engine math; the UI may show a preview only if the engine returns it (`labor-payroll.ts:98-144`, `labour-management.ts:776-792`).
- If the engine does not publish cost per cut, the desk shows the components it has rather than a fabricated rate (`flower-enterprise.ts:909-925`).
