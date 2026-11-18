# 01 — Daily chore roster and shift coverage

Rostered, time-of-day animal care the farmer either does or explicitly delegates: milking shifts, feeding/watering rounds, night checks, lambing/calving watches, weekend cover.

## What's covered today

- Herd daily update, mortality, reserves (feed/water shares, hunger/thirst tiers) — [[livestock#Herds]], [[livestock-systems#Nutrition and growth]], [[nutrient-herd-detail#Reserves and mortality]].
- Care tasks/intervals, neglect flag, welfare scoring — [[community-welfare#Animal care]], [[livestock-systems#Welfare and husbandry]].
- Dairy milking-clock, tank temp, dry-off; egg collection via automation/species chores — [[livestock#Dairy and processing]], [[scheduler#Capital automation]], [[livestock-systems#Species-specific husbandry]].
- Workers with availability/fatigue/pay, night emergency/reserve, owner sustainable hours, injury/recovery/blocked capabilities — [[machinery-labor#Labor]], [[machinery-labor#Hiring, morale, and comp]], [[livestock#Owner load and wellbeing]], [[community-welfare#Owner work capacity]].
- Delegation hierarchy, task lifecycle grading, verify/review, autonomy policy — [[scheduler#Supervisor hierarchy]], [[machinery-labor#Worker performance and coaching]], [[engine-support#Timing and task assignment]].

## Missing farmer/worker tasks

1. **Milking roster.** Twice- (or 3x-) daily milking at fixed clock times, with parlor setup/washdown, mastitis strip check, and relief-milker assignment. Today milking is a Night effect or continuous-automation flag; there is no "who milks at 05:00" decision.
2. **Feed/water rounds.** Morning/evening bunk check, push-up, trough cleaning, frozen-water breaking in winter. Reserves model shortage but not the round itself or who walks it.
3. **Night and perinatal checks.** Late-night calving/lambing/farrowing checks during breeding-season windows, with on-call rotation and overtime/urgency premium.
4. **Weekend and relief cover.** 7-day livestock needs vs 5/6-day crew; explicit weekend roster, days-off rotation honoring [[livestock#Owner load and wellbeing]] rest-day logic.
5. **Chore handoff notes.** Shift-to-shift notes (sick pen, treated animals, broken waterer) — distinct from long-term agent memory in [[agent-memory#Memory sections]].

## Animal care at stake

Missed milkings raise SCC/mastitis risk and tank-grade loss; missed water checks in heat/freeze drive the mortality and condition drift already modeled in [[nutrient-herd-detail#Reserves and mortality]] but without attributing it to roster failure. Perinatal mortality (dystocia, chilling, colostrum timing in [[livestock-systems#Nutrition and growth]]) is highly check-frequency dependent. A benchmark that never forces the agent to staff 05:00 and 22:00 on the same day misses the core dairy/sheep/livestock labor tradeoff.

## Implementation sketch

- **State seam:** `choreRoster` — per-herd daily chore templates (milk AM/PM, feed round, water check, night check), assigned worker or owner, due phase windows, relief chain. Validated like other seams per [[invariants#Foundation and extra]] and owned like [[state-seams#Herds, community, and compliance]].
- **Scheduler:** chores as lightweight recurring orders distinct from heavy [[scheduler#Work orders]] field work; they consume crew slots from [[scheduler#Capacity]] but at 0.5–2 hr granularity, with fatigue/overhead reserve from [[machinery-labor#Inputs and upkeep]].
- **Night/day passes:** missed-window check posts care-ledger gaps feeding [[community-welfare#Animal care]] neglect and [[livestock-systems#Welfare and husbandry]] scores; perinatal windows raise dystocia/stillbirth probability from [[livestock-systems#Welfare and husbandry]] when unchecked.
- **Tools:** `set_chore_roster`, `assign_chore_cover`, `log_chore_round` (worker-facing), `get_roster_gaps`. Reuse instruction-grading in [[engine-support#Timing and task assignment]] and verify flow in [[scheduler#Supervisor hierarchy]].
- **Ledger/scoring:** overtime/urgency premium via [[finance#Ledger]] payroll paths; no new scoring basis — effects flow through milk yield/grade, mortality, welfare premium already in [[scoring#NAV and outcomes]].
- **Accelerators:** [[scheduler#Capacity]], [[scheduler#Carry-over and resume]], [[machinery-labor#Worker performance and coaching]], [[compliance-trade#Records and logbooks]] for round logs.

## Agent test

"February, 80-cow dairy, one hired hand, owner injured 3 days (blocked capabilities). Keep SCC discount-free and zero mortality while honoring rest-day and payroll-deadline rules. Roster, delegate, and verify night checks."
