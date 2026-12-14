# Seasonal-hiring farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/87-seasonal-hiring-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk has a crew roster, a hierarchy card, coverage gaps and an hourly payroll board, and `get_hire_market` exists on the server, but there is no hire market, season strip, ramp card with a completion date, morale or resignation reasons, payroll deadline, emergency-cover card or crew comparison in the recap.

## What the prompt asks for

- Read the labour market before spending: pool depth, candidate skill, reliability and wage ask, surge pricing, crew slots, fatigue, morale and payroll due state.
- Hire into depth, not panic: hire ahead of a peak, see the onboarding ramp as days remaining with a completion date and first productive day, and compare a cheap low-skill hire against a pricier ready-now one.
- Keep the crew: fatigue, hours, pay lateness, housing and injuries feeding a morale band and a resignation-risk band, each with a plain reason.
- Pay on time: wages and covered-hand comp premiums as separate lines, partial payment with its remainder, nothing charged twice.
- Cover the emergency honestly: on-call reserve with a bond, what it covers, what an uncovered night loses, and what the bond costs.
- Learn the shape of the season: a recap that compares a thin crew with a timely crew and says what timing was worth.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire market with pool depth, candidate stats, surge and crew state before hiring | partial | partial | no | `get_hire_market` publishes candidates and `isPeak` (`labor.ts:896-950`); the only hire entry is `action-catalog.ts:425-431` ("Hire a worker") opening the generic `action-dialog.tsx:23`; nothing renders the pool |
| Ramp card with days remaining, completion date, first productive day and a planner link | partial | no | no | `crew-plan.ts:20` hard-codes a 14-day ramp and `crew-plan.ts:224-264` returns only "ramping up for N more days"; `people-desk.tsx:558-561` injects that note as text; the engine's `rampDaysRemaining` (`observe.ts:1557`) is dropped because `readiness.crew` is only merged into training progress (`people-desk.tsx:545-572`) |
| Morale and resignation-risk bands with contributing reasons | partial | no | no | `coverageGaps` only flags morale below 40 and fatigue above 70 (`crew-plan.ts:518-552`) and `people-desk.tsx:640` lists them; `WorkerCard` shows raw morale (`people-desk.tsx:218-222`); no band, reason list or resignation risk, though the engine has `moraleBand`/`resignationRisk` (`crew-morale.ts:6-13`) |
| Payroll card with amount owed, cash, days to deadline, comp premium separated, partial payment | partial | partial | no | `PayrollBoardCard` shows hourly rates only, by design (`people-desk.tsx:371-434`, `crew-plan.ts:572-576`); `pay_payroll` (`labor-payroll.ts:19-30`) is not in `action-catalog.ts`; `payAccruedCents` and `payrollOverdueDays` are published (`observe.ts:1492`, `1552`) but unread |
| Emergency cover card with bond, covered versus uncovered loss | no | no | no | `set_labour_reserve` (`labor.ts:1537`) and `resolve_night_emergency` (`labor.ts:1604`) exist; neither has a catalog entry or any UI |
| Season strip with peak bands, today marker and headcount against demand | no | no | no | `SeasonJourney` is a generic four-season ribbon (`season-journey.tsx:12-44`); no peak or labour-demand projection exists in the frontend |
| Schedule or rest a worker | partial | partial | no | `set_worker_schedule` (`labor.ts:959`) and `rest_worker` (`labor.ts:830`) are not in the catalog; duty rows get at most two matched verbs (`people-desk.tsx:133-143`, `595`) |
| Foreman and crew structure | partial | no | no | `CrewHierarchyCard` sorts workers by role words (`people-desk.tsx:284-340`, `crew-plan.ts:417-465`), not supervisor links; `get_org_chart` (`delegation.ts:120`) is not surfaced |
| Resignation notice with reason and accrued wages still payable | no | no | no | No notice card; `payAccruedCents` is available in readiness (`observe.ts:1491`) but no UI reads it |
| Season recap comparing a thin crew with a timely crew | partial | no | no | `season-recap.tsx:50-165` is a generic money/score/decisions recap with no crew, payroll or timing comparison |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- No hire-market surface. `get_hire_market` (`labor.ts:896-950`) already returns candidate skill, reliability, wage ask and `isPeak`, but the People desk offers only a "Hire a worker" button (`action-catalog.ts:425-431`).
- No season strip and no labour-demand line. `SeasonJourney` (`season-journey.tsx:12-44`) shows the calendar season, not the planting/harvest peak bands the prompt needs.
- The ramp is a note, not a card: `onboardingNote` (`crew-plan.ts:224-264`) cannot say "fully capable on Mar 22" or link to the task planner, and it re-derives the 14-day constant instead of reading `rampDaysRemaining` (`observe.ts:1557`).
- `PayrollBoardCard` explicitly refuses to project hours or weekly cost (`crew-plan.ts:572-576`), so the player cannot see the obligation or its deadline; `pay_payroll` is reachable only through the tool index.
- Morale is a raw number in a badge (`people-desk.tsx:218-222`); there is no band word, no top-reason list and no resignation-risk estimate, even though the engine computes both (`crew-morale.ts:6-13`).
- No payroll deadline ring, no comp-premium line, no partial-payment field; the comp premium is computed at settlement (`labor-payroll.ts:45-90`) and never shown before it.
- No emergency-cover card: the bond, the covered/uncovered split and the loss ranges are invisible; `set_labour_reserve` and `resolve_night_emergency` have no frontend entry.
- No `Season strip` peak markers, so surge pricing in `get_hire_market` has no visual context.
- `readiness.crew` carries `payrollOverdueDays`, `rampDaysRemaining`, `hoursUsedToday`, `shiftHours`, `housing`-adjacent injury state and `withheldPayCents` (`observe.ts:1474-1560`); the desk consumes only certification/exam fields (`people-desk.tsx:545-572`).
- The workforce panel (`workforce-panel.tsx:36-147`) repeats a simpler crew list with raw tool-name buttons (`hire_worker`, `manage_workforce`), which is jargon where the prompt wants labels.
- `suggestions.ts` has one crew suggestion - rest a worker above fatigue 70 (`suggestions.ts:290-298`) - and nothing about payroll due, a peak starting, or a resignation risk.
- No housing, hours or pay-status columns in the roster table (`people-desk.tsx:650-730`), which are exactly the inputs the prompt says feed morale.

## Proposed UX

- **People desk, top to bottom:** the Season strip, then a "Needs you this week" row (payroll due, peak starting, high resignation risk), then the Hire market drawer, Crew morale panel, Payroll card and Emergency cover card - one desk, five earned panels, not fifteen.
- **Season strip:** four phase bands with planting and harvest peaks marked, a today marker, a headcount line against expected demand, and a small payroll ring at the end; hovering or focusing a band names the weeks and the demand range it covers.
- **Hire market drawer:** candidate cards with name, role, skill as a labelled band plus number, reliability band, "$38/day", certifications, shift, and a surge tag ("1.2x peak - ends in 5 days") when `isPeak`; two comparison slots so a cheap low-skill hire and a ready-now hire sit side by side.
- **Ramp card per new hire:** "Onboarding - 8 of 14 days. Works at reduced capacity until Mar 22. First full day: Mar 23." with a progress bar and a link into the task planner row that is using the ramp.
- **Crew morale panel:** one row per worker with fatigue hours, this week's hours, pay status, housing, injury, a morale band chip and a resignation-risk chip; expanding the row lists the reasons ("pay late 2 days", "fatigue 82", "no housing").
- **Payroll card:** amount owed, cash on hand, days to deadline, wages and comp premium as separate lines, a partial-payment field with the remainder, and one primary Pay button; a receipt after settlement reconciles each line.
- **Emergency cover card:** on-call head count, bond balance, the published emergency kinds with hours and wage, and covered versus uncovered loss ranges; setting the reserve previews the bond cost and what it does not cover.
- **Hire preview:** wage per day, surge multiplier and expiry, first-week estimate, ramp length, first productive day and cash afterwards, with a "wait until off-peak" comparison in the same dialog.
- **Resignation notice:** an amber card naming the worker, the reason and the wages still payable, with a link to the payroll card.
- **Season recap crew section:** crew size over time, hires and quits, payroll and premiums paid, penalties avoided or paid, and a plain thin-versus-timely comparison.

## Data and server needs

- Add a `LabourDeskView` to `protocol.ts`/`DeskViews`: hire market (candidates, surge multiplier, expiry, pool size), crew rows (ramp days remaining, completion day, hours this week, pay status, housing, morale band, resignation band and reasons), payroll (owed, cash, deadline day, wages, comp premium, penalty rule), reserve (on-call head, bond, covered/uncovered ranges) and season demand bands.
- Project the existing `readiness.crew` fields (`observe.ts:1474-1560`) instead of re-deriving them in `crew-plan.ts`, and drop the hard-coded `ONBOARDING_RAMP_DAYS` constant.
- Expose `get_hire_market`, `pay_payroll`, `set_labour_reserve`, `resolve_night_emergency`, `set_worker_schedule` and `rest_worker` as structured desk data, and add them to the curated catalog.
- Publish payroll obligations and the comp premium before settlement; the engine already prices the premium inside `pay_payroll` (`labor-payroll.ts:45-90`).
- Return a resignation cause and the accrued amount from the Night pass so the notice is not reconstructed from raw fields.
- If the engine does not publish a first productive day, show "no date estimate" rather than inventing one from the 14-day constant.

## Accessibility

- Full keyboard path: People desk -> Season strip -> Hire market -> candidate card -> preview dialog -> confirm; focus is trapped in dialogs and restored on close.
- No colour-only status: peak, surge, fatigue, morale and resignation risk each carry an icon and a word.
- Units and tabular figures everywhere: "$38/day", "8 of 14 ramp days", "$2,410 due in 3 days", "fatigue 82 of 100".
- The Season strip has a text summary and a table toggle; the morale panel is a real table with row headers.
- Reduced motion stops the strip and count-up animation; settled numbers appear immediately.
- Eighth-grade copy; "ramp", "surge", "premium", "bond" and "resignation risk" are explained on first use through the glossary (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** work takes people and time; workers are paid whether or not the work is finished; a new worker is not instantly as productive as an experienced one.
- **Likely misconception:** that a hire is productive on day one and that more workers always means more output. The ramp card and the capacity line must show "hired" and "ready" as different states, and the crew row must show why capacity is capped by fatigue or skill.
- **First success:** hire one worker before a small peak and watch the ramp complete into a scheduled shift that the queue actually uses.
- **Teaching order:** payroll as a weekly fact, then hiring and the ramp, then scheduling and rest, then morale and resignation reasons, then the emergency reserve, then year-over-year planning.
- **Safe practice:** practice mode with a forgiving payroll; hiring has a full preview and can be cancelled; the reserve can be unset before an emergency night.

## Usability risks

- **Peak surge pricing is discovered after hiring** - prevention: surge multiplier and expiry on the candidate card and in the preview; recovery: a "wait until off-peak" comparison in the same dialog.
- **The ramp is read as sick leave** - prevention: "works at reduced capacity until Mar 22", never "unavailable"; recovery: the task planner shows the reduced output it planned with.
- **A payroll penalty appears without a cause** - prevention: the payroll card shows the deadline, the shortfall and the penalty rule before the night runs; recovery: a receipt that separates wages, premium and penalty.
- **A wage estimate is trusted as the settled payroll** - prevention: estimates are visually distinct and labelled "estimate", with the settled total only on the receipt; recovery: the receipt reconciles to the ledger line.
- **More crew is assumed better** - prevention: headcount is always shown against demand and hours, not alone; recovery: the morale and fatigue reasons explain a capacity cap.

## Emotional experience and pacing

- **Before:** responsible ownership - these are people and the season is about to get busy.
- **During:** watchful attention with anticipation as the peak band approaches and the crew fills.
- **After:** relief when payroll posts clean and the peak is covered; a small sting when someone resigns, softened by a clear reason.
- **Peak and ending:** the peak is the first fully staffed peak day that clears its queue; the ending is the recap that shows what good timing was worth. Remove grind and guilt: no unchanging chore repeated past what it teaches, and no penalty without a warning and a reason.

## Juice and feedback moments

- **Hire confirmed** (level 2): the candidate card folds into the crew row and a ramp chip appears with its first day count; reduced motion: row updates with a static chip; sound: a short welcoming note, opt-in.
- **Payroll settled** (level 3 at a milestone, level 2 otherwise): each pay line settles in order and the deadline ring empties to a calm check; reduced motion: final lines and a static check; sound: a soft ledger click, opt-in.
- **Peak covered** (level 3): the peak band fills with crew chips and the coverage bar settles full; reduced motion: final bar and count; sound: a warm short chime, opt-in.
- **Resignation notice** (level 2): an amber card holds the worker, the reason and the wages still owed; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students read an onboarding ramp as reduced output rather than absence, or does it need a different metaphor (a trainee shadowing, a slower line)?
- Is peak surge pricing a fair lesson in market timing, or does it teach waiting as the always-correct move?
- Should the seven-day payroll deadline be visible as a countdown from the first day of the obligation, or only when it gets close?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Season strip shows the next peak and crew headcount against demand before any hire.
- [ ] A hire preview states wage, surge multiplier when active, ramp length, first productive day and cash afterwards.
- [ ] A ramp shows days remaining and a completion date, and the task planner visibly uses it.
- [ ] The payroll card shows amount owed, cash on hand, days to deadline and the consequence of paying late.
- [ ] Wages and comp premiums are separate lines on the payroll preview and receipt.
- [ ] A resignation names the reason and the accrued wages that remain payable.
- [ ] The emergency card separates covered from uncovered loss and shows the bond.
- [ ] Morale and resignation risk each show a band, a text label and the contributing reasons.
- [ ] Each stage (market, hire, onboarding, retention, payroll, emergency) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Surge multipliers, ramp length, morale thresholds, resignation rolls, comp premium math and penalty amounts are engine calibration; the UI displays the engine's numbers and never recomputes them.
- Whether a public Night caller triggers the emergency resolver is an engine question; the UX shows the published outcome and an honest "no live trigger" note if it cannot.
- If the engine does not publish a projected resignation date, the card shows the band and "no date estimate" rather than inventing one.
- Payroll obligations, bond accounting and the seven-day deadline are engine authority; the UI shows their state, not its own arithmetic.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No hire-market surface. `get_hire_market` (`labor.ts:896-950`) already returns candidate skill, reliability, wage ask and `isPeak`, but the People desk offers only a "Hire a worker" button (`action-catalog.ts:425-431`).
  - No season strip and no labour-demand line. `SeasonJourney` (`season-journey.tsx:12-44`) shows the calendar season, not the planting/harvest peak bands the prompt needs.
  - The ramp is a note, not a card: `onboardingNote` (`crew-plan.ts:224-264`) cannot say "fully capable on Mar 22" or link to the task planner, and it re-derives the 14-day constant instead of reading `rampDaysRemaining` (`observe.ts:1557`).
  - `PayrollBoardCard` explicitly refuses to project hours or weekly cost (`crew-plan.ts:572-576`), so the player cannot see the obligation or its deadline; `pay_payroll` is reachable only through the tool index.
  - Morale is a raw number in a badge (`people-desk.tsx:218-222`); there is no band word, no top-reason list and no resignation-risk estimate, even though the engine computes both (`crew-morale.ts:6-13`).
  - No payroll deadline ring, no comp-premium line, no partial-payment field; the comp premium is computed at settlement (`labor-payroll.ts:45-90`) and never shown before it.
  - No emergency-cover card: the bond, the covered/uncovered split and the loss ranges are invisible; `set_labour_reserve` and `resolve_night_emergency` have no frontend entry.
  - No `Season strip` peak markers, so surge pricing in `get_hire_market` has no visual context.
  - `readiness.crew` carries `payrollOverdueDays`, `rampDaysRemaining`, `hoursUsedToday`, `shiftHours`, `housing`-adjacent injury state and `withheldPayCents` (`observe.ts:1474-1560`); the desk consumes only certification/exam fields (`people-desk.tsx:545-572`).
  - The workforce panel (`workforce-panel.tsx:36-147`) repeats a simpler crew list with raw tool-name buttons (`hire_worker`, `manage_workforce`), which is jargon where the prompt wants labels.
  - `suggestions.ts` has one crew suggestion - rest a worker above fatigue 70 (`suggestions.ts:290-298`) - and nothing about payroll due, a peak starting, or a resignation risk.
  - No housing, hours or pay-status columns in the roster table (`people-desk.tsx:650-730`), which are exactly the inputs the prompt says feed morale.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
