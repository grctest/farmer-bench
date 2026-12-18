# Milker specialty entity audit (`milker`, label "Milking and parlor care", `minSkill 0.5`)

**Entity under audit:** the `milker` *production specialty* (a `WORKER_SPECIALTIES` key assigned through `manage_workforce` to an otherwise `livestock`/`operator` hired hand), **not** a hireable role and **not** a wage band. The audit asks whether one worker capability is simulated end to end: specialty definition/assignment → `SPECIALTY_FOR_OPERATION` binding → dairy-parlor collect at 2–3 milkings/day and 2.5 h/40 cows → SCC/mastitis, bulk-tank temperature and antibiotic-withdrawal gates → payroll/morale/injury → observation → NAV/settlement → second-season repeatability.

**Evidence basis:** source-only audit of the current tree. Seed `farmbench-audit-milker-01` / opening `dairy herd with one livestock hand` are retained only as a **historical lead** from the prior report; no runtime evidence was produced with them. Ruleset `standard` and horizon 365 days / 1,460 ticks are **source-verified** (`lat.md/core-primitives.md`, `src/farmbench/core/calendar.ts`). No fixed-seed dispatcher probe was run (no operator authorization); runtime behavior is **not re-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional** — the core loop is live end to end (definition, skill-floor assignment on the seam, collect-time specialty/availability gates, state-derived hours, quality/temperature/withdrawal gates, worker pay through the hired band, observation, ledger/NAV and invariants). However, several advertised/adjacent mechanics are dead or misleading (dead `milking` chore and work-order binding, misleading `delegate_work_order` hint, owner-only silent fallback, specialty seam not backed by an invariant).
- **Economic: not established.** There is **no separate milker wage band** — pay is `hourlyWageCents` from the hired role's catalog band, settled via `settleWorkerPay` → `wagesPayableCents` → `pay_payroll`. Milk revenue, SCC/component pricing, dump share, payroll penalties and workers' comp are all priced from persisted state, but no 365-day seed was run; **milker profitability is not inferred** from the scripted reference or from one seed.

## Documents (one per section-3 gate)

| # | Gate | Document | Result |
|---|---|---|---|
| 1 | Exposed | [01-exposed.md](01-exposed.md) | Pass (with Low MILK-05) |
| 2 | Reachable | [02-reachable.md](02-reachable.md) | Partial (MILK-01, MILK-03) |
| 3 | Executed | [03-executed.md](03-executed.md) | Pass (with Medium MILK-04) |
| 4 | Effective | [04-effective.md](04-effective.md) | Pass |
| 5 | Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial (MILK-02, MILK-06) |
| 6 | Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass (with MILK-01 caveat) |
| 7 | Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial (MILK-07, runtime not re-probed, economics not established) |

- Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md)
- Method, symbols checked, scope and non-probes: [verification.md](verification.md)

## Section-3 stage coverage map (all 12 walked)

| Section-3 stage | Covered in | Status |
|---|---|---|
| 1 Identity, definition, assignment | 01, 02 | present; seam-only persistence (MILK-01) |
| 2 Best/worst assignment, skill floor, fatigue | 02, 03 | floor enforced for named hires; owner fallback bypass (MILK-03) |
| 3 Skills, certs, training, no separate wage band | 03, 06 | present; specialty undiscoverable (MILK-05) |
| 4 Scheduling, capacity, milking cadence | 04, 07 | present; dual hour authority (MILK-08) |
| 5 Task assignment and review authority | 03, 05 | dead for parlour (MILK-04) |
| 6 Payroll, morale, retention | 06 | present |
| 7 Safety, PPE, health, withdrawal | 04, 05, 07 | gates live; injury roll private |
| 8 Performance, coaching, autonomy | 06 | live but not on collect path |
| 9 Duties, herds, milk, machines, observation | 04, 05 | present; hint defect (MILK-02) |
| 10 Failure modes | 05, 07 | gates non-destructive; no-show/missed-milking alert gaps (MILK-06/07) |
| 11 Observation and next enabling tool | 05 | partial (MILK-02, MILK-05) |
| 12 Economics, invariants, repeatability | 06, 07 | technical partial; economic not established |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | MILK-01, MILK-02, MILK-03, MILK-04 |
| Low | 4 | MILK-05, MILK-06, MILK-07, MILK-08 |

All findings are **source-verified**. Historical claims from the prior report are labelled **historical** and are not used to establish current status.
