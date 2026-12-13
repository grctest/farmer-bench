# Gate 5 - Persistent

**Verdict: Pass.** SCC, mastitis, treatment/withdrawal, milk hold, lactation/dry-off clocks, dumped-lot history and cull records survive tick, phase and year boundaries; a new lactation does not erase a residue or quarantine gate.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Consequence-producing dairy action, then day 365 rollover |
| Registration/availability predicate | `advancePhase` (`clock.ts:107-137`) |
| Handler | No rollover handler touches livestock |
| Engine mutation | Per-tick decrements only (`disease.daysRemaining`, severity decay, `lactationDay + 1`) |
| Scheduler/Night caller | Tick each phase |
| Persisted state | `scc`, `mastitis`, `treatments`, `milkHoldUntilTick`, `lactationDay`, `breeding`, `lastMilk*`, `missedMilkings`, `tankTempC`, lot `milkQuality`, `movements` |
| Observation/alert | Withdrawal, hold, standstill, welfare after rollover |
| Recovery action | Treat, cool, dry-off, cull |
| Buyer/disposal gate | Absolute tick clocks; hold is an absolute tick |
| Ledger/NAV settlement | Ledger and once-keys persist |
| Exact source symbol | `milkHoldStatus` (`livestock-reportable.ts:176-198`), `withdrawalTicksRemaining` (`livestock-health.ts:175`), `advanceHerdGestation` (`livestock-breeding.ts:241`) |
| Evidence class | source-verified |

## Year-boundary assertions

- `advancePhase` only moves the clock; no code resets dairy `scc`, `mastitis`, `treatments`, `milkHoldUntilTick`, `lactationDay` or `breeding` at rollover (source-verified).
- `milkHoldUntilTick` is an absolute tick and `milkHoldStatus` compares it to `currentTick`, so a hold spanning day 365 keeps blocking (`livestock-reportable.ts:184-197`).
- Withdrawal is absolute ticks (`withdrawalTicksRemaining`).
- A calving resets `lactationDay/scc/mastitis/missed` to a fresh-lactation baseline (`livestock-tick.ts:1018-1022`), but it does not clear `treatments`, `disease`, `quarantineUntilDay` or `milkHoldUntilTick`; the residue/quarantine gates remain.
- Dumped/lost milk is recorded in the ledger and notices, which persist; cull and replacement movements persist in the movement ledger.
- `resetColostrumForYear` only clears neonatal counters at the next birth and never heals an adult dairy cow (`livestock-nutrition.ts:393-431`).
