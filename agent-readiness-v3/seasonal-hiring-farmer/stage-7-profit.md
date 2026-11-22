# Stage 7 — Profit (is hiring timing rewarded over 365 days?)

## Intended behavior

A staffed, well-timed crew should win through capacity (more work orders bound at peaks), quality (fewer task errors) and controlled payroll cost, while late or thin crews lose through idle capacity, penalties and comp claims. `lat.md/scheduler.md#Capacity` and `#Crew capacity caveat` state that hiring raises binding capacity; `lat.md/finance.md` states wages, premiums and penalties post to the ledger; `lat.md/scoring.md#NAV and outcomes` reads those balances.

## What works now

- Hiring raises real capacity: `capacityResourcesForState` sets `crew = 1 + employed` and the session context, scheduler and `get_action_capacity` all use it (`src/farmbench/engine/scheduler/capacity.ts:55-78`; `src/farmbench/tools/registry/scheduler.ts:149,224`). Probe: crew hours went 6 -> 12 and `crew` 1 -> 2 after one hire; the large-crew v3 audit probed 4 hires -> `crew 5 / schedulable 4`.
- Task quality and cost are real: onboarding/vague/late modifiers change effective hours, pay and `workQuality` (`src/farmbench/engine/task-assignments.ts:711-765`), and training/reliability feed `dailyTaskErrorProb`/`expectedSeasonErrors` (`src/farmbench/engine/labour-management.ts:309-343`). Crew NAV-relevant costs post through wages, comp premium, claims and late penalties as described in stages 3 and 5.

## What is broken or missing now

- **SH-5 (Medium): the first hire does not raise schedulable work-order slots.** `schedulableCrewSlots(effectiveCrew, reserve)` returns `max(1, effectiveCrew - 1)` whenever the overhead reserve is positive (`src/farmbench/engine/scheduler/capacity.ts:213-226`), and work-order activation refuses a second binding once `boundOperatorIds(...).length >= schedulableCrew` (`src/farmbench/tools/registry-work-order-activation.ts:663-672`). Probe: `get_action_capacity` reported `crew: 1, schedulableCrew: 1` before hiring and `crew: 2, schedulableCrew: 1` after one hire — crew *hours* doubled but concurrent order slots did not. A peak-season manager must hire at least two hands before a second order can bind in the same window; this dulls the payoff of hiring a single extra hand "into depth".
- **SH-9 (Info, still-open; cf. large-crew CF-11): no profitable fixed-seed staffed year and uncalibrated economics.** A full seed-1 365-day probe with two skilled hires, comp cover, a labour reserve, periodic chores and weekly `pay_payroll` ended at `navCents 17,456,636` from `26,575,904` — a loss of ~$91k — with `cashCents: 0` and `wagesPayableCents: 96,000` unpaid at day 365. `README.md:3-7` states the shipped driver is not reliably profitable and the published baseline is evidence, not a profitability claim; `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` lists fixed-cost/yield calibration as still requiring external economic data. Hiring mechanics settle correctly; the strategy cannot be shown to pay for itself.
- Compounding late penalties are real but, combined with SH-3, an agent cannot see the bill it is failing to pay, so "punish late crews" is enforced on the books yet invisible in the decision loop.

## Exact fixes

- SH-5: decide the intended slot floor explicitly. If one hired hand should add a binding slot, change `schedulableCrewSlots` (`src/farmbench/engine/scheduler/capacity.ts:213-226`) to release the reserve from crew hours rather than a whole slot (e.g. subtract `reservePhaseShareHours` from `crewHours` and return `effectiveCrew`), or lower the reserve to a fractional-slot hold. Otherwise document the two-hire threshold in `lat.md/scheduler.md#Crew capacity caveat` and `get_action_capacity`'s output. Add a regression asserting a one-hire farm can bind two orders in one window if that is the intended design.
- SH-9: after economics calibration, publish a seed-1 365-day staffed-crew reference with NAV, `get_action_capacity` actuals, onboarding completion and payroll outcomes as evidence. This is a benchmark/calibration gap, not a hiring-handler defect.
