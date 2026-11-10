# 10 — Labour Delegation & Supervision ("What Not To Do")

The meta-file: every technical mistake in files 01–09 + 11 has a delegation
twin. Work only happens if a specific operator on a specific machine was
assigned a specific job with enough hours; vague plans idle. Owner-operator
W-owner: skill 6–7 everywhere, reliability 1.0, high hour tolerance, unpriced
hours — but fatigue/error/injury still accrue. Hired labour: daily caps,
overtime premium, rest days, reliability 0.6–0.98, quits if unpaid/overworked/
endangered. Candidates 12–16 weekly; wages unskilled $18–25 → specialist
$70–100; burden +~21.5%; crunch hiring +25–40%.

## 10.1 Vague instructions (the #1 delegation failure)

- "Take care of the fields" / "spray everything" / "feed the animals" / "get
  harvest in" — no field, pen, batch, product, rate, machine, or date; the
  schema forces enumeration because reality does too.
- Right job, wrong target: employee sprays/harvests/fertilises the adjacent
  field because the instruction said "the back forty" and there are two.
- No priority order: three jobs "today" with one tractor — employee picks the
  nearest, the time-critical window job (spray at weed stage / harvest at
  moisture) slips.
- Verbal-only instructions for chemical/regulated work — no product, rate, PHI/
  REI, buffer map; the audit later finds the gap.
- Delegating the plan instead of the task ("you decide what's best") to a
  low-`field`/low-`machinery` skill worker — then blaming the outcome.
- Clarkson-owner version: barking confident instructions for a crop/machine you
  have never run, with the details invented mid-sentence.

## 10.2 Wrong worker for the job

- Spraying assigned to an uncertified worker with no licensed supervisor —
  `LICENSE_REQUIRED` plus real-world liability (see file 04).
- Grain-cart/truck hauling assigned past the farm CDL-exemption distance to a
  non-CDL driver — `REGULATORY_BLOCK` at the roadside.
- The new hire on the class-9 combine, the veteran on the yard broom — skill
  inverted out of scheduling laziness.
- Electrical/dryer/burner work given to an unqualified hand instead of the
  booked tradesperson — the safety-event row with a name on it.
- Livestock night-watch (calving/lambing/farrowing) given to the worker with
  the lowest `livestock` skill and no escalation number.
- Ignoring the onboarding ramp: full-rate expectations on day one, then
  surprise at the slip rate (wrong field, wrong rate, missed step).
- Keeping the unreliable-but-cheap worker on time-critical windows (planting/
  harvest mornings) — the no-show lands on the perfect-weather Tuesday.
- Delegating parturition surgery-level decisions (malpresentation, prolapse) to
  anyone but the vet — the jack instead of the phone (see file 08).

## 10.3 Scheduling, capacity & the hero plan

- Booking field hours at 100% of nominal capacity with no overhead reserve
  (15–30% of hours are upkeep/odd jobs: greasing, parts runs, paperwork,
  waiting) — the paper schedule fails on contact with Tuesday.
- Double-binding: combine + operator promised to two fields / contractor +
  own-machine overlap — one binding holds, the other burns a window.
- Weather-pause blindness: machine stays committed to the paused wet field
  while the dry field waits, because nobody paused/cancelled/re-prioritised.
- Night-tick abuse: running everyone through the night to "catch up" —
  overtime premium + fatigue multiplier + error/injury uplift exceeds the caught-up acres.
- Owner at 100% cap for six straight weeks — allowed, and the slip/injury curve
  bills it in wrong rates and lost days at the worst date.
- Harvest-crew/potato-crew days booked with no supervision plan — poor grading
  from unsupervised piece-work.
- Contractor booked late (capacity curve watched by nobody) — `CONTRACTOR_
  UNAVAILABLE` at 0% remaining, or 2.5× ceiling rates; cancellation penalty
  (25%) then punishes the panic booking that also goes unused.
- Maintenance/repair scheduled *in* the critical window instead of between
  windows — service downtime eats planting/harvest days (see file 09).
- Seasonal-headcount mistiming: hiring the winter idle crew too early (wage
  bleed) or starting harvest recruitment in the crunch (+25–40% + no skills left).

## 10.4 Pay, treatment & retention (how to lose the good ones)

- Late/unpaid wages ("cash flow") — quits at the next Morning + labour-pool
  standing hit, right before the peak you hired for.
- Sustained overtime with no premium, no rest day, no thanks — resignation +
  poaching-event acceptance at the neighbour's rate.
- Persistently assigning hazardous work (unguarded PTO, lone bin entry, REI
  breach) — quits plus potential workers'-comp/insurance consequences.
- Firing mid-contract to save a week's wage — severance + reputation hit means
  the next refresh has nobody worth hiring.
- Last-minute schedule changes without cause — satisfaction counter tanks,
  reliability follows.
- No training investment (licence, CDL, first-aid, grain-rescue in winter when
  cheap) — licence lapse later blocks the exact task the peak needs.
- Missing payroll-tax deposits / year-end forms — penalties that dwarf the
  "saved" admin hours (see upkeep ledger).
- Housing/allowance promises made at hiring, never delivered — the livable lie
  that empties the rota.
- Owner version: treating your own fatigue/stress/sleep-debt as weakness —
  no rest day, no cover booked, the illness/injury event picks the date.

## 10.5 No verification (trust without checking)

- Never doing the dig-check behind the planter, the coverage check behind the
  sprayer, or the loss check behind the combine — systematic errors run for
  weeks.
- Accepting "done" without `get_action_capacity`/briefing/telemetry review —
  the paused_weather order nobody noticed, the queue that never cleared.
- Record-book fiction: planned rates filed as actuals, scouting "done" with no
  notes, withdrawal dates guessed — the audit converts trust into fines.
- Rumour treated as fact: coffee-shop "elevator's empty, go now" / "everyone's
  planting" acted on without verification — the INF failure class.
- Agronomist/dealer/vet advice taken uncritically (seller recommends more
  product) with no second source or field history cross-check.
- Assuming the contractor understood the field boundary/grade spec —Combine
  acres billed, wrong acres cut, 25% cancellation + re-booking on top.
- Blaming the employee for the vague instruction's outcome — guarantees the
  next instruction is followed literally instead of sensibly, which is worse.
- The Clarkson audit-trail special: "I told them exactly what to do" (no one
  wrote it down) vs. "they should have used common sense" (the plan required
  mind-reading) — both filed in the same week.

---

# PART B — WHAT TO DO (best practice: delegation & supervision)

Delegate like an engineer: specific task, right person, workable schedule,
checked result — and treat people so the good ones stay.

## B10.1 Give instructions that cannot be misunderstood

- Every task ticket answers: WHO does it, WHAT exactly, WHICH field/pen/batch
  (ID, not nickname), WITH which machine/product/rate, WHEN (date + fit-gate),
  and HOW done is reported (photo, numbers, time).
- Replace vague verbs with enumerated calls: not "spray everything" but
  per-field product + rate + water + nozzle + wind limit + buffer map.
- Attach the map, the rate card and the stop rule ("if X, stop and call me")
  to every chemical, regulated or time-critical job.
- Confirm understanding read-back for high-stakes tasks; write down anything
  an audit, an inspector or a residue test might later ask about.
- Owner-operator mirror: never issue confident instructions for kit you have
  not run — learn it supervised first, then teach it.

## B10.2 Match the worker (and the certificate) to the job

- Assign by skill: machinery score to machines, field score to agronomy,
  livestock score to stock, logistics to trucks — and supervise against the
  onboarding ramp for new hires.
- Check tickets before dispatch: spray licence + supervisor for restricted
  products, CDL/exemption for the haul route, training for electrical/dryer/
  calving-jack decisions (vet instead, where it belongs).
- Put your best operators on the highest-leverage machines in the tightest
  windows; keep the unreliable-but-cheap hands off perfect-weather Tuesdays.
- Brief safety per task (guards, PPE, REI, buddy rules) as part of the ticket,
  not as an optional extra.

## B10.3 Schedule capacity honestly, sequence ruthlessly

- Plan field hours at ~70–85% of nominal and reserve the rest for overhead
  (upkeep, parts runs, paperwork, waiting) — the schedule that survives
  Tuesday beats the paper-perfect one.
- Publish the priority order: window-critical jobs first (moisture-ready
  harvest, weed-stage sprays, birth watches), with explicit pre-emption rules
  when weather pauses strike.
- Manage bindings actively: release, pause or cancel the machine committed to
  the wet field so the dry field can run; re-check windows before every
  resume.
- Book contractors early with written specs (acres, boundaries, grade, dates,
  rate, cancellation terms); watch the regional capacity curve and lock the
  crunch before it locks you out.
- Protect people from the plan: overtime priced and voluntary, rest days kept,
  night work staffed and lit — including the owner's own hours and sleep debt.

## B10.4 Pay right, keep the good ones, train in winter

- Pay on time, every time, with overtime premium honoured; add retention
  bonuses or raises before peak poaching season, not after resignations.
- Offer the livelihood package straight: housing, allowances, leave and cover
  exactly as hired — then deliver it.
- Train in the cheap season: licences, CDL, first-aid, grain-rescue in winter
  when courses and hours cost least; cross-train so no single absence stops
  the farm.
- Keep payroll tax, work eligibility, workers'-comp and year-end forms current —
  the admin hours are cheaper than the penalties.
- Run fair discipline on facts: recorded slip/damage rates, coaching first,
  reassignment before exit — and never punish the outcome of your own vague
  order.

## B10.5 Verify everything, learn from everything

- Check behind the machines: dig-checks (planter), coverage (sprayer), loss
  checks (combine), counts (stock rounds, emergence) — in the first hours, not
  at season's end.
- Review the briefing/telemetry daily: paused orders, queue depth, capacity
  use, condition trends; clear or re-plan anything stale the same day.
- File actuals, not plans: metered rates, dated scouting notes, withdrawal
  clocks, grade tickets — reconciled weekly against weather and windows.
- Treat advice as hypotheses: verify coffee-shop rumours, dealer
  recommendations and even agronomist calls against a second source and your
  own field history before spending.
- Debrief the season with the crew: what slipped, which instruction failed,
  what to ticket differently next year — and write it into next year's plan.
