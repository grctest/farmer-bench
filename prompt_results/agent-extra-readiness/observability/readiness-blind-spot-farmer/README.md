# The readiness-blind-spot farmer

Audit prompt: `prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md`.
Re-derived from the current source tree on 2026-12-29, with fixed-seed (`seed = "1"`) dispatcher probes stored under `probes/`.

## Updated verdict (2026-12-31)

**Ready — the readiness blind spot is closed.**

All nine findings are enforced in the current tree:

- readiness reasons are accepted directly by `husbandry_task` (and advertised as schema aliases) —
  `probe-03` passes all five reasons;
- every due chore carries its own due day and task (`HerdCareObservation.reasons`) — `probe-02`;
- `blockedCapabilities` / `alternatives` are populated before the call — `probe-06`;
- reserve readiness is proactive (`feed_reserve_low` / `water_reserve_low`) and the feed credit tops
  the reserve to the cold-adjusted daily need — `probe-05` / `probe-08`;
- duplicate reasons for one chore are de-duplicated per resolved task — `probe-04` day 9;
- crew rows publish `qualifiedCareTasks` — `probe-07`;
- care alerts name `husbandry_task` — test F7;
- the `task` schema is an enum and the description lists every id — test F8;
- reason-less rows state `presentBecause` — test F9.

Regression coverage: `tests/unit/engine/readiness-blind-spot-farmer.test.ts` (9 passing tests).

The original audit findings below are preserved as history; see the "Implementation status" section
of `findings-and-fixes.md` for per-finding evidence and `verification.md` for the commands run.

## Verdict (original audit, 2026-12-29)

**Not ready — readiness is live but not actionable.**

The readiness channel itself is real: `careStatus` is state-derived, reaches `Observation.readiness.herdCare` through the live `get_observation` tool, names `husbandry_task` as the enabling tool, clears once the chore is performed, and the chore settles state (care ledger, reserve credit, health, cost). That part is runtime-verified (`probes/probe-01..05`).

What fails the lens is the payload the agent has to act on:

- the `due` reason codes are not `CARE_TASKS` ids (`pen_cleaning_due`, `inspection`, `feed_reserve_empty`, `water_reserve_empty` are rejected as `task` values — `probe-03`);
- every reason collapses into one `dueDay` / `lastDone` / `overdueDays` triple, so per-chore due dates are lost (`probe-02`);
- `blockedCapabilities` and `alternatives` exist on the readiness row but are never populated anywhere (`probe-06`, `rg` shows declarations only);
- the signal is reactive (`reserve <= 0`), so a readiness-driven loop still starves a herd between the "fed OK" row and the next alarm (`probe-05`, `probe-04`).

## Report contents

- [verification.md](verification.md) — evidence classes, probe inventory, limitations
- [01-tool-exposure.md](01-tool-exposure.md)
- [02-care-status-source.md](02-care-status-source.md)
- [03-readiness-in-observation.md](03-readiness-in-observation.md)
- [04-alternative-paths.md](04-alternative-paths.md)
- [05-crew-readiness.md](05-crew-readiness.md)
- [06-action.md](06-action.md)
- [07-feedback.md](07-feedback.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Design contract being audited

- `lat.md/tools.md#Observations` — "A compact `readiness` view reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons, so delegation and daily chores do not need hidden-state lookups".
- `lat.md/community-welfare.md#Animal care` — `CARE_TASK_SPECS`/`CARE_TASKS`, `careStatus` aging, `careTaskClaimedThisTick`, and `careDutyCoverage`.
- `lat.md/tools.md#Observations` — observations are the only agent perception path; `husbandry_task` is the only livestock care writer.

## Method summary

| Probe | What it exercised | Result |
|---|---|---|
| `probe-01-tool-exposure` | registry / schema / dispatcher for `get_observation`, `husbandry_task`, `get_herd_status`, `manage_herd_work` | all exposed, admitted, callable |
| `probe-02-care-status-and-observation` | `careStatus` vs readiness row for a multi-debt herd | reasons reach the row; due days collapse |
| `probe-03-reason-to-task` | each due reason fed back as `husbandry_task.task`; canonical chore ids after | two reasons rejected `VALIDATION_ERROR`; mapped chores succeed and clear the row |
| `probe-04-short-season-loop` | 10 fixed-seed days, readiness-driven chores via `end_phase` + `end_day` | 16 chore attempts, 15 OK; herd health collapses |
| `probe-05-readiness-says-fed-but-starving` | feed once via readiness, then one night | health 100 → 82 with a silent, already-"fed" herd |
| `probe-06-blocked-capability` | remove the `water_system` structure; observe then call water | no alternative surfaced pre-call; error names `repair_infrastructure_asset` |
| `probe-07-crew-readiness` | hire one hand, compare `readiness.crew` to `readiness.herdCare` | crew is worker-centric; no herd linkage |

Evidence classes: `runtime-probed` (probe outputs in `probes/*.out`) and `source-verified` (file + symbol + line).
