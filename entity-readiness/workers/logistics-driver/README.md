# Logistics driver — FarmBench individual-entity audit

Audit of the `logistics` "Logistics driver" worker as a single simulated stakeholder over a 365-day, four-phase season. Scope is working capacity only: hire, wage band, skill/CDL/exemption haul gate, payload/frost/GVW limits, elevator queue, 5 L fuel reserve, payroll/morale/retention, safety, performance/delegation, observation, and ledger/NAV settlement. Housed/family/off-duty simulation and per-diem are out of scope by design. Hired driving is kept distinct from CONTRACTOR hauling.

**Evidence policy.** Source-first: all findings were re-derived from current `src/` before consulting prior audits. No dispatcher probes, `bun test`, full check chain, or live providers were run; runtime behaviour is **not re-probed**. Seed/ruleset/opening/horizon for any cited committed artifact: published reference uses seeds 1–3, `standard` ruleset, canonical opening, 365 days / 1460 ticks; those artifacts are dated evidence (committed-artifact), not proof of today's runtime.

## Verdicts

- **Overall: Partially functional**
- **Technical support: Partially functional** — hire, certification exam, payroll, queue/settlement and a CDL gate at activation are live; the payload/frost/GVW gates and role wage band are not enforced, and rejected hauls still charge freight.
- **Economic viability: Not verifiable** — no authorized runtime probe and no fixed-seed driver-level profitability measurement; unpaid wages are also excluded from NAV liabilities, so a source-only economic claim would be unsafe.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | LOG-001 |
| High | 5 | LOG-002, LOG-003, LOG-004, LOG-005, LOG-006 |
| Medium | 3 | LOG-007, LOG-008, LOG-009 |
| Low | 2 | LOG-010, LOG-011 |

## Documents

- [Stage 1 — Identity, role string and hiring](stage-1-identity-and-hire.md)
- [Stage 2 — Best/worst assignment and working conditions](stage-2-assignment-and-conditions.md)
- [Stage 3 — Skills, certifications and training](stage-3-skills-certifications.md)
- [Stage 4 — Scheduling, capacity, queue wait and fuel](stage-4-scheduling-queue-fuel.md)
- [Stage 5 — Task assignment and review/delegation authority](stage-5-assignment-and-review.md)
- [Stage 6 — Payroll, morale and retention](stage-6-payroll-morale.md)
- [Stage 7 — Safety, PPE and health](stage-7-safety-health.md)
- [Stage 8 — Performance, coaching and autonomy](stage-8-performance-autonomy.md)
- [Stage 9 — Driver duties / bin / machine / buyer interactions](stage-9-duty-interactions.md)
- [Stage 10 — Failure modes](stage-10-failure-modes.md)
- [Stage 11 — Observation, status and next enabling tool](stage-11-observation.md)
- [Stage 12 — Economics, invariants and repeatability](stage-12-economics-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification record](verification.md)

## Seven-gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One registration per tool; generated schemas cover handler args (verified in `input-schema-fallbacks.json`). |
| Reachable | Pass | `hire_worker` availability `externalLaborAllowed`; `assign_task` needs an employed hand; `haul_load` needs a field, lot, booking and cash. |
| Executed | Partial | Gates at activation/dispatch run, but `haul_load` posts freight even when activation rejects (LOG-004). |
| Effective | Partial | CDL gate exists but distance/exemption are caller-forged; payload/axle/GVW never gate (LOG-001, LOG-002, LOG-006). |
| Observable + recoverable | Partial | Alerts and enabling tools exist; driver wage/hours/queue position not in `readiness.crew` (LOG-009), rejected-haul booking not rolled back (LOG-004). |
| Settled + durable | Partial | Ledger, invariants and night persistence work; wages payable absent from NAV liabilities (LOG-005). |
| Repeatable + economical | Not verifiable | No runtime probe; reference profit figures are committed artifacts only. |

Evidence-class legend: **source-verified** = read from current `src/` in this audit; **committed-artifact** = dated README/CHANGELOG/lat.md or reference baseline; **historical** = prior audit record (not used for status); **runtime-probed** = fixed-seed dispatcher execution (none performed).
