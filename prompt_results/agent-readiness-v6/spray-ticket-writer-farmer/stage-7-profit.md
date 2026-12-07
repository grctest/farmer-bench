# Stage 7 — Profit

Ticket-driven costs and crop effects through harvest lots, residue/quality sale gates, `sell_spot`/`settle_elevator`, ledger balances and dual-basis NAV; complete versus vague/blank and breached versus stopped passes under one seed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | sale tools and settlement tools exist |
| Reachable | Pass | via harvest/sale flows |
| Executed | Partial | source wiring only |
| Effective | Not verifiable | no run |
| Observable | Partial | NAV/ledger reads exist |
| Settled | Not verifiable | no runtime evidence |
| Repeatable / economical | Not verifiable | no 365-day run |

## Per-stage trace

- **Tool / schema:** `sell_spot`, `settle_elevator`, harvest tools.
- **Registration / availability:** marketing/harvest registries.
- **Handler:** ledger and scoring paths.
- **Engine mutation:** lots, ledger, NAV.
- **Scheduler / Night caller:** settlement passes.
- **Persisted state / invariants:** ledger balances, dual-basis NAV.
- **Observation / alert:** market/NAV reads.
- **Ledger / NAV:** `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`.
- **Source symbols:** `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]`.
- **Evidence class:** source wiring only; economics **not re-probed**.

## Result

A complete ticket reduces drift odds and a breached stop debits rebook hours, so ticket quality is economically relevant in the source. Whether that turns a profit over a season is **not established** here.

**Stage verdict: Not verifiable.**
