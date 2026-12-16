# Seasonal-hiring farmer — agent readiness audit (v6)

**Persona:** peak-season staff manager. Edge is labour-market timing: depth, onboarding ramps, morale/retention, payroll deadlines, emergency cover.
**Verdict: Partially functional.** Technical support: hiring, ramps, morale reads, payroll, Night quit rolls and the Night emergency caller are wired; caller-controlled hiring economics and notice-only Night emergencies remain. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted machinery-labor, scheduler, community-welfare, environmental-systems, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_hire_market` → `hire_worker` → ramp/task planning → morale/quit Night → `pay_payroll`/`payrollPenaltyNight` → `set_labour_reserve`/`resolve_night_emergency` → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Market timing | partially functional | [stage-2-market-timing.md](stage-2-market-timing.md) |
| 3 | Onboarding | fully functional | [stage-3-onboarding.md](stage-3-onboarding.md) |
| 4 | Morale and retention | fully functional | [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) |
| 5 | Payroll | partially functional | [stage-5-payroll.md](stage-5-payroll.md) |
| 6 | Emergencies | partially functional | [stage-6-emergencies.md](stage-6-emergencies.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SH-1 | High | Without a named market candidate, caller-authored reliability/no-show values are accepted inside the bands (prior H-02) | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (hire handler), `src/farmbench/engine/labour-management.ts#hireMarketCandidate` |
| SH-2 | High | The Night emergency caller decrements the bond but posts no overtime, stock/product loss or repair bill, unlike the public resolver | `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies` |
| SH-3 | High | Caller `seasonPhase` selects surge pricing and pool depth, so peak hiring can be repriced as off-peak while the value is echoed as "ignored" | `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` |
| SH-4 | Medium | Public `resolve_night_emergency` trusts caller wage/hours for the overtime cost | `src/farmbench/tools/registry/labor.ts#laborToolEntries` |
| SH-5 | Medium | `set_labour_reserve` earmarks a bond without moving cash, and the Night draw reduces the bond without a cash settlement | `src/farmbench/engine/labour-management.ts#setLabourReserve`, `#resolveNightEmergency` |
| SH-6 | Low | `pay_payroll` updates `finance.cashCents` by hand after ledger postings | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` |

Prior H-01 is resolved as a caller (Night invokes the resolver) but its settlement is incomplete (SH-2); H-03 is resolved (ramp days published and consumed). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
