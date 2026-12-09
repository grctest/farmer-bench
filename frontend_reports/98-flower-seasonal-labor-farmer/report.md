# The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

## Verdict
Playable with manual fallback: hiring, scheduling, training, PPE, payroll, and compliance are all available as Manual tool forms with worker pickers, but Guided Farm covers only hire/manage/train, and no screen ties crew cost to cuts or delivery commitments.

## Player loop
Read the hire market, hire seasonal cutters at peak, ramp and train them, schedule standing cutting duties, enforce PPE and rest, pay payroll and workers' comp, track each cutter's cost per cut, and meet florist delivery windows. The whole edge is people, so a hired, ramped, fatigued, and certified cutter must visibly change cutting capacity, per-cut cost, quality, and delivery outcomes.

## Required actions
- Orient: `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation`.
- Hire: `hire_worker`.
- Schedule: `set_worker_schedule`, `set_standing_duty`, `delegate_work_order`.
- Develop: `train_worker`, `coach_worker`, `promote_worker`.
- Safety: `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluateWorkSafety` (engine path).
- Pay and comply: `pay_payroll`, `file_labour_compliance`, `set_workers_comp`.
- Cut and deliver: `harvest_field`, `get_market_standing`, `settle_florist_demand`, `sell_direct`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Hire market | Partial — "Hire a worker" form | Yes — `get_hire_market` + `hire_worker` | Job only | No candidate table with wage ask, skill band, onboarding factor, or seasonal surge; Shop people tab is unreachable |
| Schedule cuts | None | Yes — `set_worker_schedule`, `set_standing_duty` with worker picker | Job only | No roster calendar or standing-duty editor tied to a cut |
| Train / develop | Yes — "Train a worker", "Manage the crew" | Yes — coach, promote, performance read | Job only | No morale, performance, or resignation-risk display |
| Fatigue / PPE / safety | None | Yes — rest, buy PPE, safety inspection, exposure read | Job only | No exposure dashboard, PPE stock, or injury availability card |
| Payroll | None | Yes — `pay_payroll` | Job only | No payroll calendar, penalty preview, or cash projection |
| Labour compliance | None | Yes — `file_labour_compliance`, `set_workers_comp` | Job only | Deadlines only appear in the generic journal/deadline tabs |
| Per-cut cost | None | Partial — harvest result text | Job only | No cost-per-cut calculation linking wages, onboarding, and skill to a cut |
| Delivery commitments | None | Yes — `settle_florist_demand` | Job only | No delivery board or standing/window display; a short crew produces no visible miss |
| Worker roster | Partial — selected worker summary | Holdings → Workers + `get_worker_performance` | Job only | Roster is a five-row summary with no skill/morale/fatigue columns |

## Critical gaps
1. **Only three people actions are Guided.** `hire-worker`, `manage-workforce`, and `train-worker` are in the catalog (`action-catalog.ts:289-308`); scheduling, rest, PPE, safety, payroll, compliance, workers' comp, and delivery are not.
2. **No crew board.** Worker state is scattered across Holdings (skill/injury/illness only), read-only tools, and the Inbox; morale, fatigue, exposure, wage, and cost per cut are never shown together.
3. **The hire market is a form, not a market.** A player cannot compare candidates, wage asks, or peak premiums before hiring.
4. **No per-cut cost feedback.** The harvest result may mention labour, but no screen attributes crew cost to the cut or shows the margin.
5. **Delivery commitments are invisible.** `settle_florist_demand`, standing, and delivery windows are Manual-only and have no board; the crew-to-delivery miss link is also incomplete in core (SL-05).
6. **Payroll and compliance are deadline-blind** in Guided: the journal lists a deadline but offers no action.
7. **The Shop's people tab cannot be opened** because `ShopDialog` has no trigger (`GameScreen.tsx:112`, `:760`).

## Recommended UX
- Add a **Crew board** card: roster rows with role, skill, wage, morale band, fatigue/exposure, PPE status, injury/illness, performance, and cost per cut; row actions for schedule, rest, train, coach, promote, and pay.
- Add a **Hiring market** table from `get_hire_market`: candidate, wage ask, skill band, onboarding hours factor, seasonal surge, and hire button.
- Add a **Schedule** editor for standing duties and worker assignments, including cut duties and delivery obligations.
- Add a **Safety & PPE** card with exposure, PPE stock, hazard factor, inspection due, and buy/rest actions.
- Add a **Payroll & compliance** card with next payroll, penalty risk, workers' comp, and filing deadlines linked to their tools.
- Add a **Delivery commitments** board showing florist windows, standing, lots committed, and a settle action; alert when the crew cannot meet a window.
- Extend Guided with the existing tools: Set schedule, Rest a worker, Buy PPE, Safety inspection, Pay payroll, File compliance, Settle florist demand.

## Priority
- **P1:** crew board and hiring market; the persona is unmanageable without a single roster view.
- **P1:** payroll/compliance and delivery commitment cards.
- **P2:** per-cut cost attribution and morale/fatigue trend.

## Acceptance script
1. Start a 365-day farm. Confirm Guided Farm offers only Hire a worker, Manage the crew, and Train a worker for people.
2. Hire a worker through Guided. Confirm no wage, skill band, or peak-premium comparison was shown.
3. In Manual mode, run `get_hire_market`. Confirm the candidate table exists only as an Inbox result.
4. Run `set_worker_schedule` and `set_standing_duty`. Confirm the worker picker works but there is no calendar or duty view.
5. Run `rest_worker`, `buy_ppe`, and `complete_safety_inspection`. Confirm no exposure or PPE card exists.
6. Run `pay_payroll` and `file_labour_compliance`. Confirm only tool envelopes return, with no payroll calendar.
7. Harvest a flower field. Confirm no per-cut labour cost or margin is displayed.
8. Run `settle_florist_demand`. Confirm no delivery board or standing/window context exists.
9. Confirm the Shop people tab cannot be opened.

## Core dependencies (out of scope)
- **SL-05 (half resolved):** florist delivery slots and priced shortfall exist, but `setStandingDuty` accepts only generic care/spray duties, so no crew-linked delivery miss is possible. Needs core work in `src/farmbench/engine/workforce.ts`.
- **AUD-02:** no flower heat branch; cut quality and peak timing are only generically weighted.
- Any missing per-stem/per-bunch labour rate or flower cutting task at the core owner is a core dependency.
