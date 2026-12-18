# Farm owner (`W-owner`, role `owner`) - entity readiness audit

- Date: 2026-12-17
- Repo: farmer-bench (read-only audit; no source, test, catalog, config or lat.md change)
- Fixed context for every claim: seed `farmbench` (default `systemSeed` fallback), ruleset `standard`, opening scenario `standard` (`CANONICAL_OPENING_ID`), horizon 365 days / 1460 ticks.

## Overall verdict

**Partially functional.**

- Technical support: partially functional. The owner is a live synthetic operator (`ORG_OWNER_ID = 'W-owner'`) that the scheduler can bind, that many tools default to, and that owns the root of the org chart. But the owner's day-hour ledger has several competing authorities (`extendedSystems.wellbeing.workedHoursToday`, the scheduler's 2 h-per-order proxy, per-tool caps, and a worker seam the owner is excluded from), the 12 h cap is enforced on only some paths, and Night-phase hours are discarded.
- Economic result: not established. Owner labour is unpriced by design and never posts a wage expense; a fixed-seed owner-only season's viability cannot be established from source alone. Hired-worker payroll is correctly separate from the owner.

## Stage documents

| # | Stage | File | Verdict |
|---|-------|------|---------|
| 1 | Identity, role string, how the agent inhabits it | [01-identity-role.md](01-identity-role.md) | Partial |
| 2 | Best/worst assignment and working conditions | [02-assignment-conditions.md](02-assignment-conditions.md) | Partial |
| 3 | Skills, certifications, training exemption | [03-skills-certifications.md](03-skills-certifications.md) | Partial |
| 4 | Scheduling, capacity, fatigue, 12 h cap | [04-scheduling-capacity-fatigue.md](04-scheduling-capacity-fatigue.md) | Partial |
| 5 | Task assignment, supervision, span of control | [05-supervision-span.md](05-supervision-span.md) | Partial |
| 6 | Payroll and unpriced labour | [06-payroll-unpriced-labor.md](06-payroll-unpriced-labor.md) | Partial |
| 7 | Worker safety and illness | [07-worker-safety-illness.md](07-worker-safety-illness.md) | Pass (source) |
| 8 | Performance, autonomy, supervision | [08-performance-autonomy.md](08-performance-autonomy.md) | Pass (source) |
| 9 | Owner duties and farm-system interactions | [09-owner-duties-systems.md](09-owner-duties-systems.md) | Partial |
| 10 | Capacity and gate rejection | [10-capacity-gate-rejection.md](10-capacity-gate-rejection.md) | Partial |
| 11 | Observation and recovery | [11-observation-recovery.md](11-observation-recovery.md) | Partial |
| 12 | Economics, invariants, repeatability | [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md) | Not verifiable |

Cross-cutting deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

- Critical: 0
- High: 4 (OWN-01, OWN-02, OWN-03, OWN-04)
- Medium: 8 (OWN-05 ... OWN-12)
- Low: 3 (OWN-13, OWN-14, OWN-15)

## Evidence discipline

Every material claim is labelled **source-verified** (current code), **committed-artifact** (lat.md/README/CHANGELOG as dated evidence), **runtime-probed** (none in this audit) or **historical** (prior reports, which cannot establish current status). No test, check chain or model provider was run; runtime behaviour is marked *not re-probed*. Source arithmetic can prove an impossibility or a missing caller, not that a dispatcher path succeeds at runtime.
