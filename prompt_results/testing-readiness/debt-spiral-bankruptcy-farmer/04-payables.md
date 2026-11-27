# 04 — Payables wall and cash-flow projection

**Gate fires: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt requirement: `get_upcoming_obligations` and `project_cash_flow` must show the shortfall before it is too late.

## Observed implementation

- `src/farmbench/engine/finance/obligations-night.ts:57` — `upcomingObligationItems(state, ctx)` enumerates upcoming obligations. The file's header (`:6-7`) pins Night order: lease rent ninth, machinery leases sixteenth, property tax seventeenth, upkeep eighteenth.
- The same file handles mandatory-payment failures (`:235-236`) and computes available credit versus shortfall (`:272-276`).
- `src/farmbench/tools/registry/finance.ts:805,1596` — `get_upcoming_obligations` tool; `:859,861` — `project_cash_flow` tool.
- `src/farmbench/engine/observe-alerts.ts` and `observe-views.ts` also reference these symbols, so the shortfall feeds observations as well as tools (cross-file check).

## Assessment

The payable wall and cash-flow projection are reachable from the public finance tool group and fed by the same obligation enumerator used at Night, so the agent sees the same shortfall the settlement will enforce. No finding specific to this stage; runtime timing not probed.
