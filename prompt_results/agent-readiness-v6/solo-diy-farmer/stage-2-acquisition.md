# Stage 2 — Acquisition — solo do-it-yourself farmer

**Verdict: Fully functional. Evidence: source-verified.**

The solo farmer orders inputs and buys/leases machinery; custom hire is evaluated against availability predicates and persona scope.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `order_input`, `buy_machine`, `lease_machine`, `hire_contractor`, `get_contractor_market` | inputs/equipment/contractor groups registered | catalog quotes, caller price ignored | source-verified |
| Boundary | `engine/labour-management.ts:164` | external labor disabled by run config → "use owner hours and rest_until_fit" | persona can decline custom work without a dead end | source-verified |
| Delivery | `pendingInputs`, machinery condition/fuel | persisted | delivery dates, serviceable fleet feeds capacity | source-verified |
| Ledger | `engine/ledger.ts#postLedgerEntry` | purchase/lease once | reconciled at commit | source-verified |

## Trace

- **Exposed / reachable:** all tools registered; machine purchase/lease requires cash and delivery.
- **Executed / effective:** serviceable fleet raises `capacityResourcesForState`; no phantom crew slot (`DEFAULT_CAPACITY_RESOURCES` is floor/fallback, remediation-state).
- **Observable / recoverable:** machine condition, fuel and delivery dates published; rejections name enabling tools.
- **Settled / durable:** cash posts once; machinery value enters NAV.
- **Repeatable:** repeat purchases respect cash and capacity.

## What works
Capacity grows with the serviceable fleet; custom hire is honestly gated and avoidable.

## What is broken or missing
No acquisition-stage finding.

## How to fix
None required.
