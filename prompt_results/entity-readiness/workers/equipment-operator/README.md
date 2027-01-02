# Equipment operator (FarmBench individual-entity audit)

**Scope:** the `operator` ("Equipment operator") worker and role string `operator`, the default hireable role. This audit covers hiring, wage band resolution (`machinery` 1800–3200¢/h), skill 0.3–2.0, shift ≤12 h / 1.5× cap, fatigue/exhaustion, reliability/no-show, workers compensation, the spray/WPS cert gate, haul skill + CDL/exemption gate, `machine_operator` specialty, and their wiring into scheduler, Night, ledger, observation and invariants.

**Overall verdict: Functional (source-verified + targeted regression tests).** All five findings are fixed in the tree and covered by `tests/unit/entity-readiness/workers-equipment-operator-findings.test.ts` (10 pass).

- **Technical support: present but defective.** All twelve operational stages have a real public tool, handler, engine mutation and Night/scheduler caller in current source. Defects remain (per-tick no-show roll; non-patch `set_worker_schedule`), plus two low-severity observability/invariant gaps.
- **Economic viability: not established.** No fixed-seed 365-day season was executed (a public-dispatcher probe was not authorised), so operator profitability is **not** claimed. Source arithmetic only shows the machinery band, 1.5× overtime, payroll penalty and 6% workers-comp premium are wired.

**Evidence classes:** every material claim is labelled **source-verified** (current source read direct), **committed-artifact** (checked-in catalog/script), **runtime-probed** (none — no probe authorised), or **historical** (carried from an earlier audit, not used to establish current status).

## Evidence footer

- Repo commit: `412ab859d` (`git log --oneline -1`).
- Design docs read: `lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `catalog*.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `finance*.md`, `scoring.md`, `compliance-trade.md`, `community-welfare.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.
- No source, tests, catalogs, config or `lat.md/` files were modified.

## Stage documents (Section 3 walk)

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Identity, role string and hiring | Partially functional | [01-identity-and-hire.md](01-identity-and-hire.md) |
| 2 | Best/worst assignment and working conditions | Partially functional | [02-assignment-and-conditions.md](02-assignment-and-conditions.md) |
| 3 | Skills, certifications and training | Partially functional | [03-skills-certs-training.md](03-skills-certs-training.md) |
| 4 | Scheduling, capacity and fatigue | Partially functional | [04-scheduling-capacity-fatigue.md](04-scheduling-capacity-fatigue.md) |
| 5 | Task assignment and review/delegation authority | Partially functional | [05-assignment-review-delegation.md](05-assignment-review-delegation.md) |
| 6 | Payroll, morale and retention | Partially functional | [06-payroll-morale-retention.md](06-payroll-morale-retention.md) |
| 7 | Safety, PPE and health | Partially functional | [07-safety-ppe-health.md](07-safety-ppe-health.md) |
| 8 | Performance, coaching and autonomy | Partially functional | [08-performance-coaching-autonomy.md](08-performance-coaching-autonomy.md) |
| 9 | Operator duties and interactions | Partially functional | [09-duties-and-interactions.md](09-duties-and-interactions.md) |
| 10 | Failure modes | Partially functional | [10-failure-modes.md](10-failure-modes.md) |
| 11 | Observation, status and next enabling tool | Fully functional (source) | [11-observation-and-recovery.md](11-observation-and-recovery.md) |
| 12 | Economics, profit, invariants, repeatability | Not established (source-only) | [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md) |

## Gate scorecards

- [01-exposed.md](01-exposed.md) — Exposed: **pass** (one registry entry per tool, generated closed schemas, no shadows)
- [02-reachable.md](02-reachable.md) — Reachable: **pass** (gates are real state prereqs, no caller-forged state)
- [03-executed.md](03-executed.md) — Executed: **pass** (validation → handler → engine mutation → scheduler/Night)
- [04-effective.md](04-effective.md) — Effective: **partial** (attendance-rate defect OPE-07; rest consumed from persisted state)
- [05-observable-recoverable.md](05-observable-recoverable.md) — Observable/recoverable: **pass**
- [06-settled-durable.md](06-settled-durable.md) — Settled/durable: **partial** (no 365-day runtime proof; invariant gap OPE-08)
- [07-repeatable-economical.md](07-repeatable-economical.md) — Repeatable/economical: **not established** (no fixed-seed probe)

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Open findings: **none.** Implemented + regression-tested: **OPE-01**, **OPE-04**, **OPE-07**, **OPE-08**, **OPE-09** (see the "Implementation status" section; `bun test tests/unit/entity-readiness/workers-equipment-operator-findings.test.ts` → 10 pass). Earlier resolved/verified: OPE-02 (corrected wage range), OPE-03 (documented hire surge), OPE-05 (citation drift — not re-run), OPE-06 (1.5× cap is intentional overtime).

## Verification record

See [verification.md](verification.md) for the exact source paths/symbols and the negative-evidence record (no runtime probe, no live provider, no `bun test`).

