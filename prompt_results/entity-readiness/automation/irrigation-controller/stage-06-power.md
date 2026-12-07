# Stage 6 - Power and load

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Load | `automationLoadKw` includes 2 kW | source-verified |
| Backup | `automationLoadWithinBackup` for activation | source-verified |
| Timer order creation | checks `powerAvailable(next)` but not `automationLoadWithinBackup(next)` before creating the order (`src/farmbench/engine/automation.ts`, irrigation branch) | source-verified |
| Activation | checks both power and backup | source-verified |

## Findings

### IR-F02 - Order can be created under insufficient backup (Low)

A grid outage with a generator smaller than the automation load still lets the timer create a proposed irrigate order; only activation checks backup. The order is harmless but stale (it is auto-cancelled past the stale threshold), and the agent gets an activation failure rather than a clear skip.

- Fix: apply the same `automationLoadWithinBackup` check before creating the order, or annotate the order with the power shortfall.
- Positive regression: outage + small generator -> no new order, or an order marked unactivatable.
- Negative regression: adequate power -> order as today.
