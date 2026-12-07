# Stage 6: Cost posting

`runScheduler` must post fuel cost tied to litres burned and delivered price,
not a flat hourly charge.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `postWorkOrderCosts` (scheduler/index.ts:1924) |
| Reachable | Pass | `runScheduler` loop calls it (2375-2382) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | `burnLitres * deliveredFuelPriceCentsPerL` (1947-1955) |
| Observable | Pass | Ledger memo and `fuel` account |
| Settled | Pass | Balanced posting (1959-2001) |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: phase advance.
- Registration/availability: scheduler.
- Handler: `postWorkOrderCosts` (1924-2001).
- Engine mutation: debits `fuel` (or the regime posting) and `repairs`, credits
  cash or inventory (1964-1994).
- Scheduler/Night caller: `runScheduler` completion loop (2343-2383).
- Persisted state/invariants: ledger balance/cash parity
  (invariants.ts:1129-1167).
- Observation/alert: ledger postings.
- Ledger/NAV: litres-priced fuel expense plus wear.
- Source symbol: `postWorkOrderCosts` in
  `src/farmbench/engine/scheduler/index.ts`.
- Evidence class: source-verified.

## Notes

The price is per litre and shock/macro aware (`dieselQuoteCentsPerL`,
machinery.ts:1329-1360), not a flat hourly charge. The account split is the
subject of 12-F2.
