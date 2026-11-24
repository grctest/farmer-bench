# Stage 6 — Alerts

High-severity finance alerts must fire with actionable enabling tools before a missed payment compounds.

## Intended behavior

`lat.md/tools#Observations` describes alerts with `requires`/enabling tools that let a text-only agent act.

## What works now (source-verified)

- The payable-wall alert still fires on a projected shortfall: `cashFlowAlerts` (`src/farmbench/engine/observe-views.ts:1939-1949`) emits a high-severity `cash_flow:payable_wall` alert, now with an `enablingTool: 'project_cash_flow'` hint (a post-v3 improvement), and is merged into `buildObservation` (`observe.ts:1314`).

## What is broken or missing now

- **LM-10:** the alert still names a read tool (`project_cash_flow`) rather than a structured `requires: 'borrow_operating_line'` action, so it diagnoses but does not directly enable cover. The 14-day horizon still cannot warn about day-215/275/306 events (source-verified).

## Exact fixes

1. Add `requires: 'borrow_operating_line'` (or a short tool list) to the alert and consider a 365-horizon alert naming `get_upcoming_obligations`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
