# Stage 5: Enabling tool

Does each alert name a callable tool that refreshes or replaces the stale item?

- Stage gate: Reachable + Executed
- Verdict: Functional, except the year-end wrap window (NEW-01)

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Imagery alert names a tool | Pass | `imagery.ts:377` `enablingTool: 'order_imagery'` |
| That tool is registered | Pass | `tools/registry/imagery.ts:26` `order_imagery` |
| Tool actually refreshes the reading | Pass | `orderImagery` appends a new dated order and debits cash (`imagery.ts:142-243`) |
| Advice alert names a tool | Pass | `info-state.ts:289` `enablingTool: 'get_advice'` |
| Expired imagery blocks the paid prescription | Pass | `imagery.ts:274-283` refuses with `enablingTool: order_imagery` |

## Trace

- Tool/schema: `order_imagery` requires `fieldId` and `productId` (`tools/registry/imagery.ts:32-37`).
- Registration/availability: phase `M/A/E`.
- Handler: `orderImagery`.
- Engine mutation: appends `ImageryOrder`, posts ledger debit to `professional_fees`.
- Scheduler/Night caller: none.
- Persisted state/invariants: `MAX_IMAGERY_ORDERS = 12` cap (`imagery.ts:52,154`).
- Observation/alert: the new order resets `daysToExpiry`.
- Ledger/NAV: cash credit, fee debit (`imagery.ts:210-226`).
- Source symbol: `src/farmbench/engine/imagery.ts:142`
- Evidence class: source-verified

## What works

The alert's named tool exists, is callable, and produces a fresh dated record; the gate that consumes the reading refuses stale input and points back to the same tool.

## What is broken or missing for an AI agent

The alert does not pass the arguments the tool needs (`fieldId`, `productId`), so the refresh is not one-step from the alert alone. Tracked as [F05-03](findings-and-fixes.md#f05-03).

In the last 7-14 days of a crop year (window per product revisit), `order_imagery` builds an order whose expiry wraps into the next year; `assertImageryState` compares only day-of-year and rejects it, so the named refresh tool returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION`. Tracked as NEW-01.
