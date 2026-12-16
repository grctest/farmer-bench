# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Arena pressure | `npc-hansen` seeded opening and tick exist in the competitor arena | source-verified |
| Economics | multipliers priced; no run | source-verified for prices only |

## Trace

- Tool: full season
- Ledger: `scoreFarmRun`
- Symbols: `runTick`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: fixed seed, 365 days of trades and one drift complaint.
