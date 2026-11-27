# FarmBench individual-entity audit — `flower_cutting_crew` ("Hired/owner flower cutting crew")

Standalone, source-first audit of `plan-prompt/workers-23-flower-cutting-crew.md`. The audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are confined to this folder. No `entity-readiness/README.md` index was touched. Workers are treated strictly as working capacity; home life, family, housing and off-duty time are out of scope.

## Persona and evidence scope

- Fixed seed: **1** (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default `createRun` farm (owner plus generic hireable roles; **no flower-cutting specialty and no flower-cut work order**); horizon: one 365-day / 1460-tick season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified** — current `src/farmbench/**` read for this audit; **committed-artifact** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed** — none; **historical** — prior audit families not consulted for status.
- `lat search` returned no results (no embedding key); direct reads were used. `bun test`, the full `check` chain and live providers were not run. Runtime behavior is **not re-probed**.
- Persona intent (from the prompt, not from source): a hireable cutting specialty qualified for `cut_flowers`/`sunflower_flowers`, booked on per-cut hours from acreage/cut rate, governed by fatigue/overtime/PPE/heat/no-shows, paid once through the ledger, and bound to a work order that actually harvests the crop. **No flower-cut specialty or per-cut flower booking exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — the generic worker, payroll, PPE, heat, no-show and fatigue machinery is live, but there is no flower-cut specialty, no `cut_flowers` operation to qualify for and no per-cut hours/wage stamp. An existing `machine_operator` specialty is not demonstrably sufficient: it is not mapped to any flower operation. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — no per-cut wage/owner-labour bill and no four-cut bunch revenue exists to reconcile. |

Findings: **Critical 2 · High 5 · Medium 3 · Low 1** (11 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FCREW-01 | Critical | No flower-cutting specialty in `WORKER_SPECIALTIES:29` and no hiring target for it. |
| FCREW-02 | Critical | No per-cut hours: no stem-rate/acreage labour path into `dailyLaborCycle:134`/`updateWorkerDay:112`. |
| FCREW-03 | High | No `cut_flowers` qualification mapping in `SPECIALTY_FOR_OPERATION:234` or work-order operation. |
| FCREW-04 | High | No flower cut completion path reaches persisted crop/grade state. |
| FCREW-05 | High | PPE/heat/filing machinery is live but has no flower-cut consequence. |
| FCREW-06 | High | No no-show/reliability effect on an actual flower cut. |
| FCREW-07 | High | `buildObservation:2280` cannot show a flower assignment, hours or next tool. |
| FCREW-08 | Medium | Generic wage posting has no per-cut stamp or flower-specific owner-labour parity. |
| FCREW-09 | Medium | Fatigue/recovery exist generically but no four-bloom-window accumulation exists. |
| FCREW-10 | Medium | Task assignment/delegation are generic; no flower-cut task kind or standing duty. |
| FCREW-11 | Low | Prompt cites `engine/labor-management.ts` (misspelled); live authority is `engine/labour-management.ts`. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-1-identity-hiring-discovery.md` | No cutting specialty or hiring target |
| 2 | `stage-2-qualification.md` | No operation→specialty mapping |
| 3 | `stage-3-availability-no-shows-reliability.md` | Generic live; no flower cut effect |
| 4 | `stage-4-per-cut-hours-work-order-binding.md` | Zero hours; no cut binding |
| 5 | `stage-5-fatigue-recovery-overtime.md` | Generic live; no four-cut accumulation |
| 6 | `stage-6-ppe-heat-safety.md` | Generic live; no flower-cut consequence |
| 7 | `stage-7-cost-posting.md` | No per-cut wage stamp |
| 8 | `stage-8-assignment-delegation-observation.md` | No flower assignment view |
| 9 | `stage-9-crop-implement-interaction.md` | No crewed flower cut |
| 10 | `stage-10-failure-recovery.md` | Guards unreachable |
| 11 | `stage-11-profit-invariants-repeatability.md` | No crew season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live flower-cut caller is **not** an implemented loop. Every material claim below is tagged with an evidence class, and no runtime success is inferred from source wiring or dated artifacts.
