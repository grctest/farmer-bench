# The crew-development farmer

## Verdict
Playable with manual fallback. The Manual tool browser exposes the full workforce record, but all three Guided people buttons ("Hire a worker", "Manage the crew", "Train a worker") open essentially empty forms, and there is no worker-detail or roster screen.

## Player loop
- Read the hire market, worker performance, skills, certifications, spend limits, duties and roster gaps.
- Assign production specialties with skill floors; pay for exams and training.
- Set delegated-spend authority and standing duty rosters, then run rounds and review completed work.
- Coach or warn workers, track rolling quality, reliability and review discipline, and reconcile wages, withholding and output against NAV.

## Required actions
Reads: `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps`.
Worker records: `manage_workforce action=specialty|certify|spend_limit|roster|run_round`, `train_worker`.
Delegation and review: `delegate_work_order`, `verify_task`, `set_autonomy_policy`.
Performance: `coach_worker`, `warn_worker`.
Clock: `end_phase`, `advance_one_day` (Night labour/delegation passes).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Hire (`hire_worker`) | Button "Hire a worker": no inputs rendered (no required groups) | Yes: role, skill, wage, candidate fields in union form | Partial: model only, no brief | Guided button cannot specify role/skill/wage |
| Manage workforce (`manage_workforce`) | Button "Manage the crew": no inputs rendered | Yes: action is free text; worker picker; specialty text | Partial | No action picker, no subforms, no duty/roster view |
| Assign specialty (`action=specialty`) | No (inside the empty manage dialog) | Yes: `specialty` is free text, `workerId` picker | Partial | Specialty catalog is not offered as options |
| Certify (`action=certify`) | No | Yes: certification text field | Partial | No list of available certificates or exam cost |
| Train (`train_worker`) | Button "Train a worker": no inputs rendered | Yes: worker picker | Partial | Guided cannot choose a worker |
| Spend limit (`action=spend_limit`) | No | Yes: `limitCents` number | Partial | No context showing current limit or what it gates |
| Roster (`action=roster`, `run_round`) | No | Yes: task/duty, assignees, interval | Partial | No roster calendar or overdue duty list |
| Gaps (`action=gaps`) | No | Yes: Inbox text | Partial | No actionable gap cards |
| Performance (`get_worker_performance`) | No | Yes: Inbox text | Partial | No scores/trends view |
| Coach/warn (`coach_worker`, `warn_worker`) | No | Yes | Partial | No Guided action |
| Verify task (`verify_task`) | No | Yes: work-order picker | Partial | No review queue |
| Delegate (`delegate_work_order`) | No | Yes: work-order picker | Partial | No approval-inbox flow |

## Critical gaps
- **Guided people actions are dead ends.** `deriveInputs` shows only required arguments; `hire_worker`, `train_worker` and `manage_workforce` have no required top-level groups, so the dialogs render no fields and submit `{}`.
- **No worker detail screen.** Specialty, certifications, spend authority, duties, quality, reliability and review discipline are only visible by running read tools into the Inbox.
- **No action picker for `manage_workforce`.** The action string must be typed; each action's own fields are not grouped.
- **No roster/duty calendar.** Standing duties, attendance and overdue alerts are not visualized.
- **No approval inbox.** `APPROVAL_REQUIRED` delegations have no queue or recovery surface beyond the raw rejection.
- **AI cockpit cannot be briefed** with the crew-development strategy.

## Recommended UX
- Add a **Crew** card: worker rows with role, skill, specialty, certs, spend limit, quality/reliability/review badges, and an action menu (train, certify, specialty, coach, warn, verify).
- Add a worker detail drawer fed by `get_worker_performance`, with history and a "what changed" section.
- Replace the bare `manage_workforce` dialog with an action selector plus per-action subforms; offer specialties and certifications as closed pickers.
- Add a roster view (duty, assignees, interval, next due, attendance, overdue) and an approval queue for spend-limited delegations.
- Show `get_hire_market` candidates as comparable cards (wage, skill, role) before hiring.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: make the three Guided people actions usable and add a worker detail card. P1: action-specific workforce forms and roster view. P2: performance trends, approval queue and AI brief.

## Acceptance script
1. Start a Guided farm. Click "Hire a worker" and confirm the dialog shows no role, skill or wage field.
2. Click "Manage the crew" and confirm no action selector appears.
3. Switch to Manual, search `hire_worker`, fill role/skill/wage, stage and submit; confirm the worker appears in Holdings.
4. Search `manage_workforce`, type action `specialty`, enter the worker id and a specialty, submit; confirm the worker record updates.
5. Run `get_worker_performance` and confirm the Inbox shows the scores.
6. Set a spend limit, delegate an order above it, and confirm the rejection names the authority that blocked it and offers no approval tool.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- The prompt notes there is no public approval tool for spend-limited delegations; that is core-side.
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
