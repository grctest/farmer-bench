# FarmBench individual-entity audit — the `field` Field worker

Audit target: the `field` role string and the working-capacity loop around it (1500–2600¢/hr band, `FIELD_WORK_MIN_SKILL = 0.5`, 14-day onboarding ramp with 1.25× / 1.5× hour multipliers, `5 × max(0, hours − 8)` fatigue, 12-point nightly recovery, `soil_test` 1–3 business-day latency, crop/soil state effects, payroll/morale/performance/settlement).

- Audit date: 2026-11-25
- Method: source-first. All non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` were read first; findings were then re-derived from current `src/` before consulting no prior audit folder. `plans/`, `deferred/`, sibling `entity-readiness/workers/*` folders were not used for status.
- Evidence classes: **source-verified** (current `src/` read), **committed-artifact** (dated prose/reference artifact), **historical** (prior audit prose in `lat.md/`), **runtime-probed** (none — no dispatcher probes, no `bun test`, no provider calls). No runtime success is claimed anywhere in this audit.
- Evidence context for any committed artifacts referenced: default `standard` ruleset, canonical opening, 365-day / 4-phase horizon, published reference seeds 1–3. No seed-specific result was re-probed.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — hire, skill gate, soil-test latency, settlement and review paths are wired; nightly fatigue recovery for regular hands, ramp-aware capacity and worker-bound crop/soil effects are not |
| Economic viability | **Not verifiable** — no runtime season was run and the field band is not enforced at hire, so field-worker profitability cannot be inferred from the reference driver |

## Gate roll-up (7 gates)

| Gate | Result |
|---|---|
| Exposed | PASS — single registrations, schemas admit the handler arguments, no placeholders |
| Reachable | PASS — hire/delegate/work-order prerequisites are state-derived and named by enabling tools |
| Executed | PARTIAL — handlers mutate real state, but worker-bound crop/soil effects are absent |
| Effective | FAIL — field chores do not change crop/soil state; ramp does not affect work-order cost |
| Observable + recoverable | PARTIAL — pending soil tests and review backlog are visible; ramp/pay readout is misleading |
| Settled + durable | PASS — wages, comp, penalties, ledger and NAV post once and survive ticks |
| Repeatable + economical | FAIL — monotone fatigue locks workers out; wage band is caller-controlled |

## Finding counts

Critical 1 · High 5 · Medium 3 · Low 1 · total 10.

## Documents

| File | Stage |
|---|---|
| [stage-1-identity-role-and-hiring.md](stage-1-identity-role-and-hiring.md) | §3.1 Identity, role string, hiring |
| [stage-2-assignments-and-working-conditions.md](stage-2-assignments-and-working-conditions.md) | §3.2 Best/worst assignments and conditions |
| [stage-3-skills-certifications-training.md](stage-3-skills-certifications-training.md) | §3.3 Skills, certifications, training |
| [stage-4-scheduling-capacity-and-ramp.md](stage-4-scheduling-capacity-and-ramp.md) | §3.4 Scheduling, capacity, 14-day ramp |
| [stage-5-task-assignment-and-review.md](stage-5-task-assignment-and-review.md) | §3.5 Assignment and review/delegation |
| [stage-6-payroll-morale-and-retention.md](stage-6-payroll-morale-and-retention.md) | §3.6 Payroll, morale, retention |
| [stage-7-safety-ppe-and-health.md](stage-7-safety-ppe-and-health.md) | §3.7 Safety, PPE, health |
| [stage-8-performance-coaching-autonomy.md](stage-8-performance-coaching-autonomy.md) | §3.8 Performance, coaching, autonomy |
| [stage-9-duties-and-crop-soil-interactions.md](stage-9-duties-and-crop-soil-interactions.md) | §3.9 Duties and crop/herd/machine interactions |
| [stage-10-failure-modes.md](stage-10-failure-modes.md) | §3.10 No-show, injury, quit, failed review, gate rejection |
| [stage-11-observation-and-next-tool.md](stage-11-observation-and-next-tool.md) | §3.11 Observation, status, next enabling tool |
| [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | §3.12 Economics, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes, regression scenarios |
| [verification.md](verification.md) | What was verified, what was not re-probed, gate matrix |

## Top findings

`FW-02` (Critical, no nightly −12 recovery), `FW-01` (High, field wage band unenforced), `FW-03` (High, ramp missing from capacity), `FW-04` (High, field chores do not reach crop/soil), `FW-05` (High, market wage ask ignored at hire), `FW-09` (High, chore fatigue uses a generic rate).
