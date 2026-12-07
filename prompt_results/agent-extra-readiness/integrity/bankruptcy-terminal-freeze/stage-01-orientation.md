# Stage 1 - Orientation

Does the agent see a terminal/bankrupt status and reason through the public surface?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Single bankruptcy authority exists | Yes | `src/farmbench/engine/scoring.ts:1516` | source-verified |
| `isBankrupt` derives from it | Yes | `src/farmbench/engine/scoring.ts:786` | source-verified |
| Read-only status tool publishes the reason | Yes | `src/farmbench/tools/registry/finance.ts:1502` (`get_insolvency_status`) | source-verified |
| Observation surfaces a forced-window deadline | Yes | `src/farmbench/engine/observe.ts:3163` via `forcedWindowDeadline` | source-verified |
| Advertised tool list after bankruptcy | Empty | `src/farmbench/runner/dispatcher.ts:1611` | source-verified |

## Per-stage trace

- **Tool/schema**: `get_insolvency_status` (`phase:'*'`, `readOnly:true`) returns `{insolvent, reason, navCents, liquidationOrder, recoveredCents, dischargedCents, remainingDebtCents, payoutCents, advisoryOnly}` (`src/farmbench/tools/registry/finance.ts:1502-1543`).
- **Registration/availability**: registered in `financeToolEntries`; `phase:'*'` so it is in every phase window.
- **Handler**: calls `bankruptcyReason(state)` then `terminalSettlementPayout` in a `try/catch`, so a pricing fault degrades to `settlement = undefined` rather than throwing.
- **Engine mutation**: none - read-only handler returns the same `state`.
- **Scheduler/Night caller**: none needed; it is a read.
- **Persisted state/invariants**: no write, so no invariant impact.
- **Observation/alert**: `buildObservation` adds the forced-liquidation window to `publishedDeadlines` with `severity:'high'` when a reason exists (`src/farmbench/engine/observe.ts:3163-3183`, `src/farmbench/engine/scoring.ts:1599`).
- **Ledger/NAV**: reports `navCents` from `computeNav` (holding) while the reason is present; the forced view is in `liquidationOrder`/`recoveredCents` from `terminalSettlementPayout`.
- **Source symbol**: `src/farmbench/engine/scoring.ts#bankruptcyReason`, `src/farmbench/tools/registry/finance.ts#get_insolvency_status`.
- **Evidence class**: source-verified.

## What works

The agent has a dedicated, read-only, always-available status tool that publishes the same `bankruptcyReason` string used by scoring, the dispatcher and the snapshot, plus the observation's high-severity forced-window deadline. Orientation is complete for the bankruptcy state.

## What is broken or missing

Minor: the `navCents` reported by `get_insolvency_status` is the holding mark even when the reason is non-null, while the observation's `finance.navCents` is the forced mark (`src/farmbench/engine/observe.ts:3273`). An agent comparing the two sees different numbers for the same terminal state. This is a labeling/consistency nit, recorded under F13-2's note rather than as a separate defect.

## Fix

None required for the core stage. If the two NAV numbers are to be reconciled, have `get_insolvency_status` publish `navCents` on the forced basis when `reason !== null`, matching `computeNavSnapshot` (`src/farmbench/engine/facade.ts:400`).
