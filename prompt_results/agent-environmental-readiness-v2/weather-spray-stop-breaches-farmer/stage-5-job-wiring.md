# Stage 5 — Job wiring

Are stops enforced inside the actual spray loop? `crop-operations.ts`, `crop-interventions.ts`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_work_orders` / spray creation |
| Reachable | Yes | pause path in scheduler |
| Executed | Conditional | only when `strictTicketPolicy` |
| Effective | Yes when strict | order paused, no hours charged |
| Observable | Yes | `STOP_RULE_BREACHED` with enabling tool |
| Settled | Yes | resume after reschedule |
| Repeatable | Yes | per dispatch |

## Trace

- Tool/schema: `ticketPolicy` argument at `src/farmbench/tools/registry-work-orders.ts:1920`; `strictPolicyFromInput` (`:127`) reads `strictPolicy`/`strict`/`strict_policy` or `ticketPolicy`.
- Registration/availability: `withStrictTicketPolicy` (`:145`) stamps `strictTicketPolicy: true` on the just-created order only when policy is strict (`:2138`).
- Handler: scheduler `strictStopRuleBreach` returns no breach unless `order.strictTicketPolicy === true` (`src/farmbench/engine/scheduler/index.ts:635`). On breach, `pauseOnStopRuleBreach` pauses the order with reason `STOP_RULE_BREACHED` (`:653`, `:998`) at both dispatch (`:996`) and activation (`:1304`).
- Engine mutation: order status → paused; field hours not consumed.
- Scheduler/Night caller: the scheduler itself.
- Persisted state/invariants: `pausedReason`, `pausedDay`, `pausedYearIndex` on the work order.
- Observation/alert: emitted effect with `enablingTool: 'reschedule'` (`src/farmbench/engine/scheduler/index.ts:1004`).
- Ledger/NAV: none when paused (no hours, no cash).
- Source symbols: `src/farmbench/engine/scheduler/index.ts:627`, `:996`, `:1304`; `src/farmbench/tools/registry-work-orders.ts:145`, `:2138`.
- Evidence class: `source-verified`.

## Notes

The mid-job pause is real but opt-in. Under the default advisory policy an agent that supplies a `stopRule` does not get paused; the breach is priced only at completion (stage 3). The persona "halts jobs before a breach" therefore requires the agent to explicitly request a strict ticket policy. That is a usability gap rather than a missing mechanic (Low, FB53-L3), but it is the difference between a stop and a post-hoc fine.
