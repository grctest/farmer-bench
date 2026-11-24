# Stage 3 — Gap closure

The agent matches completed recordable work against entries and closes gaps before inspections.

## Intended behavior

`lat.md/compliance-trade#Records and logbooks` describes coverage scoring from completed work orders versus filed entries.

## What works now (source-verified)

- `operationsLogCoverage` and `recordsDue` compute coverage from completed work orders; filing a matching entry restores coverage (v3 probe-confirmed).

## What is broken or missing now

- **RL-1 (High, still-open):** `src/farmbench/engine/commands.ts:1` is still `@intentional-unwired` and `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1095` does not append, so completed recordable work never auto-fills — the agent must file manually for every order.
- **RL-2 (High, still-open):** `src/farmbench/tools/registry/scheduler.ts:633-639` passes `loggedActions` only when a log seam exists, so total non-compliance is invisible to verification.

## Exact fixes

1. Auto-append `filedByAgent:false` entries in `completeWorkOrder` for `RECORDABLE_OPERATIONS`.
2. Always pass `loggedActions` (default `[]`) into verification.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
