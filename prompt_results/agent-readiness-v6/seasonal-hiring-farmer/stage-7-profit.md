# Stage 7 — Profit

Thin versus timely crews under one seed through schedulable capacity, task quality, overtime, hiring surge, payroll fines, comp claims and emergency losses into cash and dual-basis NAV; a second peak/hire cycle, year-boundary payroll state, invariants and terminal settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | hire, payroll, reserve and emergency tools |
| Reachable | Pass | labor registry |
| Executed | Partial | source wiring only |
| Effective | Not verifiable | no run |
| Observable | Partial | performance/obligation reads |
| Settled | Not verifiable | no runtime evidence |
| Repeatable / economical | Not verifiable | no 365-day run |

## Per-stage trace

- **Tool / schema:** `hire_worker`, `pay_payroll`, `set_labour_reserve`, `resolve_night_emergency`.
- **Registration / availability:** labor and labor-payroll registries.
- **Handler:** hiring, payroll, reserve, emergency paths.
- **Engine mutation:** labour state, ledger, cash, losses.
- **Scheduler / Night caller:** capacity, payroll penalties, emergency resolver.
- **Persisted state / invariants:** labour, finance, ledger, NAV.
- **Observation / alert:** obligations and performance reads.
- **Ledger / NAV:** `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`.
- **Source symbols:** `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]`, `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]`.
- **Evidence class:** source wiring only; economics **not re-probed**.

**Stage verdict: Not verifiable.**
