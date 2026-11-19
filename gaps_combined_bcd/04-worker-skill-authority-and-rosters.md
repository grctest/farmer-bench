# 04 — Worker skill, authority, and standing rosters

**Priority: P0** · Merged from: gaps_d/08 + gaps_c/01 (roster core) + gaps_c/07 (training/surge, minus exclusions) + gaps_b/06 (skill parts) + gaps_b/11 (authority budgets)

Delegation is one of FarmBench's most developed agent-facing systems, but three things a
real foreman does are absent: give a manager bounded spending authority; put the crew on a
standing duty roster instead of one-off tasks; and put a *named* operator on a *named*
machine. Meanwhile workers' varying skills and specialties barely change outcomes, so
"hire and train better people" has weak downstream effect.

## Why it matters

- **Trust-but-verify under constraints**: spend limits + review thresholds + performance
  scores make delegation a measurable control loop between "review everything" and
  "autoVerify almost nothing" — the middle gear real managers use.
- **Multi-agent scheduling**: rosters plus operator choice turn the crew from a fungible
  capacity number into an assignment problem.
- **Compounding consequences**: skill-sensitive outcomes mean hiring/training decisions in
  month 1 pay off (or not) in month 8 — long-horizon credit assignment for management
  actions, which the benchmark can actually score.
- **Recurring livestock care is the core dairy/sheep labor tradeoff**: twice-daily
  milking, feed/water rounds, and calving-season night checks are standing duties, not
  one-off chores.

## What exists today (do not rebuild)

- Org chart, span of control, `assign_report`/`verify_task`, blocker/clarify/refuse/reinstruct
  messages, night fail-closed review (`lat.md/scheduler.md` §Supervisor hierarchy).
- One-off chore assignment with instruction grading, attendance/no-show/reliability rolls,
  cover factors, CDL gate (`lat.md/engine-support.md` §Timing and task assignment).
- Worker performance: rolling quality score, coach/warn, autonomy policy with review
  threshold and autoVerify (`lat.md/machinery-labor.md` §Worker performance and coaching).
- Hiring pool/surge, onboarding ramp, morale, training, workers' comp
  (`lat.md/machinery-labor.md` §Hiring, morale, and comp).
- Existing one-off chore kinds (`night_check`, `lambing_watch`, `water_round`,
  `spray_guard`, fence/ditch/lane chores) — the vocabulary the roster materializes.
- Care ledgers and neglect flag (`lat.md/community-welfare.md` §Animal care); skill floors
  already gate assignment (`lat.md/scheduler.md` §Scheduling loop).

## What to build

### Standing duty rosters

Optional `standingDuties` seam: duty kind (from the existing chore/care vocabulary),
interval, phase window, assignee rotation, last-done day. A roster pass materializes due
duties as attributed care events — reusing `CARE_TASK_SPECS` intervals and
`rollTaskAttendance` reliability — so missed windows feed the existing neglect/duty-coverage
checks and welfare scores. Perinatal windows (calving/lambing season) raise the existing
dystocia/stillbirth probability when night checks go uncovered. Weekend rotation honors the
existing rest-day logic (`lat.md/livestock.md` §Owner load and wellbeing). Duties consume
small crew-hour slices in the existing capacity model (0.5–2 h granularity).

### Spending authority

`spendLimitCents?` on the worker seam. Finance and purchasing tools invoked under a
delegated foreman's authority check the limit and return an `APPROVAL_REQUIRED`-style
result code; `set_spend_limit` sits beside `set_autonomy_policy`. Over-limit attempts are
recorded and feed the delegation-quality conduct metric.

### Explicit operator and machine choice

Optional `preferredOperatorId` / `machineId` on work-order activation. The scheduler
honors the preference when the operator is free, qualified, and rested; otherwise it falls
back with a notice. This makes "our best combine operator on the new machine" a reachable
decision.

### Skill-sensitive outcomes

Thread the assigned worker's skill into settlement factors, presence-gated so runs without
an assigned worker are unchanged: milk grade/SCC at collection, harvest loss at combine,
calving-assist success, hoof-trim complication rate (pattern: `sprayGuardCoverFactor`).
Hiring better people for a job now has a measurable downstream effect.

### Training that actually changes skill

- Training programs (extend `trainWorker`) that raise a worker's skill in a specialty
  (milker, stockperson, machine operator, spray hand) by a bounded amount per session, with
  diminishing returns — not a training *record* for its own sake.
- `attempt_certification` (e.g., `sprayer_applicator`, equipment tickets): costs money and
  rolls a seeded pass/fail on a new `labour.cert` RNG stream; passing raises the skill
  specialty and gates `operatorQualifiedForOperation`; certifications carry expiry dates
  that gate hazardous assignment. Certifications are earned, not just hired-in.

### Seasonal surge planning

`plan_labor_demand`: week-by-week demand derived from the existing operation calendar
(planting, spraying, haying, harvest, lambing) against current crew supply; recruiting
lead time (the hiring market responds weeks ahead — a worker hired on harvest day is not
useful); overtime vs contractor tradeoff surfaced as a forecast. Alerts on projected
shortfalls. This is planning *within* the season, not multi-year workforce planning.

### Tools

`set_chore_roster`, `assign_chore_cover`, `get_roster_gaps`, `set_spend_limit`,
`attempt_certification`, `train_worker` (extended), `plan_labor_demand`,
`get_labor_plan`. Registered in the labor group (`lat.md/tool-catalog.md` §Machinery and
labor).

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. An uncovered milking or water duty feeds
  care-neglect, welfare, mastitis/SCC and mortality outcomes within days, so a standing
  roster beats ad-hoc coverage inside a single season.
- Secondary: extend the existing delegation-quality conduct metric with roster coverage and
  certification compliance, reported beside NAV; the day-to-day hazard of a sick call or
  no-show makes the coverage decision recurring rather than hypothetical.

## Out of scope here

On-call relief dispatch and shift handoff notes (excluded); morning huddles and
log-chasing (excluded); crew housing/transport — workers teleport to the entrance at
shift start (excluded); H-2A-style programs and any visa/paperwork (excluded); timekeeping
records beyond the existing fatigue/pay settlement (payroll deadline already exists).

## First slice

1. Standing roster with two duty kinds (milking AM/PM, water round), attendance rolls, and
   neglect feed-through.
2. One spend limit on one foreman with the approval result code.
3. Operator preference honored on harvest orders with a fallback notice.
4. One training program that raises milking skill, and one `attempt_certification` with
   expiry gating.
5. A seasonal demand forecast for planting/harvest weeks with a recruiting-lead-time
   alert.

## Agent test

"February, 80-cow dairy, one hired hand, owner injured three days (blocked capabilities):
roster milkings and night checks, delegate, verify, keep the SCC discount-free and zero
mortality while honoring rest-day and payroll rules. Harvest week follow-up: rain
Thursday, one hand sick — re-roster and pick who runs the combine."

## Acceptance criteria

- Absent seams preserve current hiring, pay, injury, and care behavior exactly; standard
  hashes unchanged.
- Uncovered roster duties measurably raise neglect/welfare/mastitis outcomes; covered ones
  do not.
- Spend-limit and certification gates return explicit result codes; over-limit and
  expired-cert work is refused.
- Skill-sensitive settlement factors are exactly neutral when no worker is assigned.
- Invariants (extend `assertDelegationState`) reject over-span rosters, unknown duty kinds,
  negative limits, and certifications without an owner.
- A persona can fail on delegation quality (roster gaps, unverified critical work) even
  with good NAV.
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/scheduler.md` §Supervisor hierarchy | The delegation core every extension plugs into |
| `lat.md/engine-support.md` §Timing and task assignment | Instruction grading, attendance rolls, cover factors |
| `lat.md/machinery-labor.md` §Worker performance and coaching | Autonomy-policy precedent for `set_spend_limit` |
| `lat.md/community-welfare.md` §Animal care | Care ledgers the roster attributes onto |
| `lat.md/machinery-labor.md` §Hiring, morale, and comp | Hiring pool/surge for lead-time planning |
| `lat.md/scheduler.md` §Capacity / §Scheduling loop | Where duty hours and operator preference are honored |

**Absence check** (from gaps_d/08): `rg '(spendLimit|approvalThreshold|budgetAuthority|recurringTask|standingTask|dutyRoster|operatorAssign)' src` → no hits; re-run before implementation.
