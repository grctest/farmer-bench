# Stage 7 — Profit and repeatability

Persona question: can the agent complete a lease payment plus two rotation/rest cycles in 365 days and see rent, feed, condition, mortality and terminal NAV reflect the strategy?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | stage 1-6 tools |
| Reachable | Partial | requires paddocks and pasture field from the opening scenario |
| Executed | Partial | individual paths traced; full cycle not run |
| Effective | Partial | rent, forage, condition, mortality paths exist; terminal NAV not measured |
| Observable/recoverable | Pass | status tools and notices per step |
| Settled/durable | Not verifiable | year-boundary persistence not probed |
| Repeatable/economical | Not verifiable | no fixed-seed 365-day run |

## Trace

- **Tool/schema:** `lease_pasture` → `assign_pasture` → `check_rotation`/`rotate_pasture`/`graze_paddock` (×2 cycles) → rent at days 1/215.
- **Registration/availability:** all present (stages 1-3).
- **Handler/engine mutation:** stages 2-6.
- **Scheduler/Night caller:** `leaseRentNight`, `advancePaddocksNight`, livestock tick.
- **Persisted state/invariants:** paddock rest/ceiling, forage, herd condition, lease rent; `assertStateInvariants` not executed.
- **Observation/alert:** `get_herd_status`, `get_field_status`, `get_lease_status`, `get_upcoming_obligations`.
- **Ledger/NAV:** `scoreFarmRun` reads herd and land balances.
- **Source symbols:** `scoreFarmRun`, `leaseRentNight`, `advancePaddocksNight`, `advanceHerdForTick`.
- **Evidence class:** source-verified for path existence; no runtime or economic evidence.

## Result

- Technical support: **partially functional** (F-81-1/F-81-2).
- Economic viability: **not established.** One seed or generic reference profitability would not prove this persona; no run was authorized.
