# Machine-operator specialty — FarmBench individual-entity audit

Audited entity: the `machine_operator` production specialty ("Field and harvest machinery") as **working capacity only**. Home life, housing, family and off-duty time are out of scope by the prompt's guardrails.

## Persona / evidence envelope

| Item | Record |
|---|---|
| Seed | Fixed seed **1** (source-only; no dispatcher probe executed) |
| Ruleset | `standard` (default; `realism_v1` seams are called out only where they matter) |
| Opening scenario | `CANONICAL_OPENING` / `buildOpeningState` — solo owner, no `labour` seam, no hired hands at open (`engine/scenario.ts`, `engine/state/opening-scenarios.ts` contain no `labour` seed) |
| Horizon | 365 crop days, 4 phases/day, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`) |
| Runtime | **Not re-probed.** Dispatcher probes are not authorized. No `bun test`, no full check chain, no live provider. |
| Evidence classes | `source-verified` = read from current `src/` on 2026-11-25; `committed-artifact` = dated repo artifact (reference baseline); `historical` = prior audit used only for ID/probe hints; `runtime-probed` = **none** |

Because this is a source-only audit, no claim of runtime success is made. Source arithmetic can prove a gate is absent or unreachable; it cannot prove a dispatcher call succeeds.

## Verdicts

- **Overall: Partially functional.** The role exists as a distinct specialty and the core field-work loop (hire → specialty → work order → bind → engine/tick → ledger → observation) is wired, but several advertised gates are not enforced where the work actually runs.
- **Technical support: Partially functional.** Stages 1–3, 5–7 and 13 are largely supported; stages 4, 9–12 have material gaps in gate enforcement at execution (see `findings-and-fixes.md`).
- **Economic viability: Not verifiable.** No runtime probe was authorized, the published reference is a scripted whole-farm result that is not role-attributable, and caller-controlled skill/rate paths prevent source-only attribution of profit to this worker role.

## Findings summary

Critical **0**, High **4**, Medium **7**, Low **2**. Top findings: `F-01` (specialty/0.6 floor optional at binding), `F-02` (grounded machine keeps working), `F-03` (contractor bypasses crop/setting gates), `F-04` (caller-declared contractor rate cash sink), `F-05` (`W-owner` identity collision).

## Stage documents

Each stage document carries the seven-gate assessment, an evidence matrix, and the full source trace (public tool/action + schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact `file:line` symbols, evidence class).

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, role, reachability | `stage-01-identity-reachability.md` | Specialty constant correct; hire/assign split and role-name mismatch are agent friction |
| 2 Working conditions and assignment | `stage-02-conditions-assignment.md` | Condition/weather gates exist at bind; grounded active orders not re-gated |
| 3 Skill, qualification, training | `stage-03-skill-qualification.md` | 0.6 floor and specialty are optional at execution; training/certs real |
| 4 Scheduling, capacity, fatigue | `stage-04-scheduling-capacity-fatigue.md` | Duty/Night/payroll wired; standing duty is care-task-only |
| 5 Task assignment, review, delegation | `stage-05-task-review-delegation.md` | Work orders bind machine+operator; task-kind premise is drift |
| 6 Payroll, morale, retention | `stage-06-payroll-retention.md` | Wages post once; caller-controlled hire skill and ID collision gaps |
| 7 Safety, PPE, health | `stage-07-safety-ppe-health.md` | Filings/heat real; PPE never consumed by a work order |
| 8 Performance, coaching, autonomy | `stage-08-performance-autonomy.md` | Scores/coaching real; harvest value not fatigue-modulated |
| 9 Engine hours, service, condition | `stage-09-engine-hours-service.md` | Hours/service/repair wired; mid-order grounding not enforced |
| 10 Cold start, lay-up, fuel, trafficability | `stage-10-cold-layup-fuel-traffic.md` | Gates are post-hoc; no de-lay-up tool |
| 11 Combine setup, header, harvest loss | `stage-11-combine-header-loss.md` | Combine loss persisted; header loss path unreachable; bounds unenforced |
| 12 Contractor fallback | `stage-12-contractor-fallback.md` | Market/cost/capacity real; no scheduler auto-route; gate bypass + caller rate |
| 13 Failure modes, economics, invariants | `stage-13-failures-economics-repeat.md` | Invariants/ledger/scoring wired; role profitability not verifiable |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fix symbols, positive/negative regression scenarios.
- `verification.md` — what was read, what was traced, what was deliberately not executed, and how each claim is labelled.

No source, tests, catalogs, configuration or `lat.md/` files were modified by this audit.
