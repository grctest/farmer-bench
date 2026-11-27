# Preventive herd-health farmer — agent readiness v6

## Overall verdict

**Partially functional.** Health scheduling, diagnostics, vaccination routing with cold-chain efficacy, coverage risk, fridge excursions and care/filing costs are wired to live state in current source. The prevention premise is weakened by unenforced intervals, a default skill that never binds, a fridge seam that requires a booked herd-work session, and programme care that never stamps the care ledger. Economic viability is **not verifiable** without a runtime run.

- Technical support: Partial — scheduled care settles real cash, but several health seams are advisory/cosmetic in the default path.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no health band.

## Scope

One narrow strategy: a preventive-medicine manager scheduling vaccinations, pregnancy checks, lameness scores, FEC and SCC on time with a working cold chain over 365 days. Out of scope: ration formulation, breeding, housing, price strategy, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Scheduling | Partially functional | [stage-2-scheduling.md](stage-2-scheduling.md) |
| 3 Diagnostics | Partially functional | [stage-3-diagnostics.md](stage-3-diagnostics.md) |
| 4 Vaccination routing | Partially functional | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Coverage | Partially functional | [stage-6-coverage.md](stage-6-coverage.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **PHH-6 (Medium):** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:135-215`) never checks `taskIsDue`, allowing repeated same-day diagnostics that each post a veterinary charge.
- **PHH-4 (Low):** `operatorSkill` defaults to 1 (`src/farmbench/tools/registry/herd-health.ts:67`) while `HEALTH_TASKS.minSkill` is 0.4–0.6, so the floor never binds by default.
- **PHH-8 (Low):** the fridge seam only materializes with a booked herd-work session (`src/farmbench/engine/herd-work.ts#herdWorkFor`).
- **PHH-11 (Low):** programme health tasks never call `recordCareTask`, so no care-ledger stamp or health penalty is recorded.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
