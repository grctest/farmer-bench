# Stage 7 — Profit and repeatability

Persona question: can the agent complete multiple refill/delivery/burn cycles and a dry-tank recovery in 365 days, and do fuel expense, inventory, prepaid expenses, machinery value and stalled-work costs reconcile?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | stages 1-6 tools |
| Reachable | Partial | needs machines and diesel catalog |
| Executed | Partial | individual paths traced; cycle not run |
| Effective | Partial | expense/inventory/prepaid paths exist; net fuel economics not measured |
| Observable/recoverable | Pass | low-reserve and dry-order pause |
| Settled/durable | Not verifiable | year boundary not probed |
| Repeatable/economical | Not verifiable | no fixed-seed 365-day run |

## Trace

- **Tool/schema:** `refuel` → delivery → burn → refuel.
- **Registration/availability:** stages 1-6.
- **Handler/engine mutation:** stages 2-5.
- **Scheduler/Night caller:** `deliverDueFuel`, `postWorkOrderCosts`.
- **Persisted state/invariants:** yard/machine tanks, diesel lots, prepaid expense, `fuel` expense.
- **Observation/alert:** `get_machinery_status`, `get_observation`.
- **Ledger/NAV:** `fuel` expense, `inventory`, `prepaid_expenses`; `scoreFarmRun` reads them.
- **Source symbols:** `scoreFarmRun`, `postLedgerEntry`, `deliverDueFuel`, `postWorkOrderCosts`.
- **Evidence class:** source-verified for path existence; no runtime or economic evidence.

## Result

- Technical support: **partially functional** (F-82-1 High, F-82-2/F-82-3 Medium).
- Economic viability: **not established.** The bulk-tier edge cannot be evaluated without a run, and the 120 c/L delivery floor plus unrationed refuel distort it by construction.
