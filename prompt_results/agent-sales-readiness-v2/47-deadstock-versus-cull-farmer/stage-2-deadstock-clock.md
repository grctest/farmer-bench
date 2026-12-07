# Stage 2 — Deadstock clock

`deadStockDeadlineHours`: does it produce a live, enforceable deadline the agent can act on?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Severity derivation | `waste-system.ts#deadStockConditionSeverity` (318-333) | source-verified | Works |
| Deadline | `waste-system.ts#deadStockDeadlineHours` (336-346) | source-verified | Works |
| Predation gate | `predation.ts#deadStockDisposalGate` (613-651) | source-verified | Works (true severity) |
| Observation | observe-views.ts:1087-1095 | source-verified | Works |
| Night waste inspection | waste-system.ts:641 `deadStockDeadlineHours(0.5)` | source-verified | Fixed severity |

## Trace

Severity is 0..1 from disease severity, else health deficit (healthy ⇒ 0.5). The deadline spans 24h (severity 0) to 72h (severity 1). The predation gate and observation use each herd's real severity; the Night waste inspection uses the constant 0.5 (48h) for every herd.

## Agent view

- **Works:** an enforceable 24-72h window exists and is surfaced.
- **Broken:** a sick herd (severity 1, 72h) can be charged by the inspection as if it had 48h, while the notice says 72h.
- **Fix:** compute severity per herd in the Night inspection loop instead of `0.5`.
