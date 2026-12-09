# The seasonal-hiring farmer

## Verdict
**Playable with manual fallback** - the hiring market, payroll, scheduling, reserve, and emergency tools exist, but Guided's people chores are fieldless shells and there is no crew, morale, or payroll dashboard.

## Player loop
- Orient: hire-market depth, candidate skill/reliability/wage, crew slots, fatigue, morale, payroll due state.
- Hire ahead of planting/harvest peaks, respecting the onboarding ramp, and cover after-hours emergencies.
- Watch morale, hours, pay lateness, housing, and injuries; retention changes capacity.
- Pay payroll inside the seven-day deadline, keep a reserve bond, and recover from a missed peak.
- Compare thin versus timely crews under the same seed and repeat the peak.

## Required actions
- Reads/orientation: `get_hire_market`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`, `get_observation`.
- Hiring: `hire_worker` (role, candidate index, season phase, skill, wage, shift, reliability).
- Crew management: `set_worker_schedule`, `pay_payroll`, `set_labour_reserve`, `resolve_night_emergency`, `assign_task`, `delegate_work_order`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Hire market read | No | Yes (inbox prose) | Partial | No candidate table |
| Hire a worker | Yes (empty form) | Yes (generated fields) | Partial | Guided dialog has no role/index/skill/wage |
| Set schedule | No | Yes | Partial | Worker picker exists in Manual |
| Pay payroll | No | Yes | Partial | No wages-due prefill or deadline card |
| Set labour reserve | No | Yes (`onCallHead`, `bondCents`) | Partial | No bond/on-call view |
| Resolve emergency | No | Yes (`kind`, hours, wage) | Partial | No trigger or status display |
| Worker performance/morale | No | Yes | Partial | No morale/ramp/fatigue card |
| Assign/delegate work | No | Yes | Partial | Guided has no task actions |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt, take over the current session, or show per-turn hiring decisions; logs and transcripts are the only evidence.

## Critical gaps
1. **Guided hire is a shell.** `hire_worker` is schema-less with no required arguments, and the action definition has no `extraInputs`, so the dialog renders no fields. The player cannot choose role, candidate index, skill, wage, or shift.
2. **Guided crew management is a shell.** `manage_workforce` and `train_worker` are also schema-less with no required args, so their dialogs are empty and submit default calls.
3. **No crew/morale panel.** Ramp days, fatigue, hours, morale band, resignation risk, housing, injury, and pay-lateness are readable only by running `get_worker_performance` and reading the inbox.
4. **No payroll card.** Wages payable, the seven-day deadline, workers-comp premium, partial payments, and penalties are only in `get_upcoming_obligations`/ledger text. `pay_payroll` has no prefilled amount.
5. **No reserve/emergency surface.** `set_labour_reserve` and `resolve_night_emergency` are Manual-only, with no display of on-call head, bond, emergency kind, hours, wage, or loss.
6. **Candidate ids are numbers in prose.** The hire market output must be read, then the candidate `index` typed into the hire form; there is no "hire this candidate" row.
7. **Deadlines lose their link in Guided.** The Deadline tab shows kind/days/amount but not the enabling tool, so payroll and filings are dead ends.

## Recommended UX
- Add a **Crew card** to Guided: headcount/slots, ramp days remaining, fatigue, morale band, resignation risk, payroll due, reserve bond. Actions: Hire, Schedule, Pay payroll, Set reserve, Resolve emergency.
- Make `hire_worker` a real form in Guided with role, candidate index (or skill/wage), shift, and season phase; add `extraInputs` or required groups.
- Render `get_hire_market` as a candidate table with Hire buttons that prefill the form.
- Prefill payroll from the deadline amount and show the premium split.
- Show reserve bond and on-call head with the emergency kinds and published wage/loss.
- Make deadline rows actionable in Guided.

## Priority
**P1** - hiring timing is the persona's whole edge, yet Guided cannot express a single hire decision. The Crew card plus a working hire form is the minimum slice.

## Acceptance script
1. Start Guided Farm; open "Hire a worker" and confirm the dialog has no fields; open "Manage the crew" and confirm the same.
2. Open Manual mode; run `get_hire_market` and read the candidate list in the inbox.
3. Run `hire_worker` with `index=0`, `role=foreman`; run `get_worker_performance`.
4. Run `set_worker_schedule`, `pay_payroll`, `set_labour_reserve`, and `resolve_night_emergency`.
5. Advance a day; check whether ramp, morale, payroll, and reserve changes are visible anywhere except the inbox.
6. Open `/ai` and launch a run; confirm no persona prompt or hiring-specific cockpit exists.

## Core dependencies (out of scope)
- No core tool is missing: the hire market, hire, schedule, payroll, reserve, emergency, task, and performance tools all exist in `src/farmbench`.
- Known core issues from the scenario notes (not frontend fixes): H-01 `resolveNightEmergency` has no Night caller; H-02 declared reliability/no-show are caller-authored without a market ceiling.
