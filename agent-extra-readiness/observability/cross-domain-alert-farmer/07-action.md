# Stage 7 — Action

## Question

Can the agent act on a critical alert through a real tool and settle it, rather than only reading a notice?

## Intended contract (docs)

`lat.md/tools.md#Observations` states that a `paused_operator` order with reason `machine breakdown` surfaces an alert naming both `repair_machine` and `activate_work_order`, and that a `high` finance alert fires when payables exceed cash. `lat.md/tool-catalog.md#Money and risk` names `project_cash_flow` and `borrow_operating_line` as the credit/payable-wall path. `lat.md/finance.md#Obligations, tax, and bankruptcy` says `get_upcoming_obligations` feeds the same `Observation.cashFlow` view every round.

## What works

A full alert → read → act → settle chain was executed on a seed-1-derived payable-wall state (ledger kept consistent; only a near-term obligation was added):

1. `invokeTool(session,'get_observation',{})` → `cashFlow: {payableCents: 14,054,000, critical:true}` and alert `cash_flow:payable_wall` (`kind:'finance'`, `severity:'high'`, message naming `project_cash_flow`).
2. `invokeTool(session,'project_cash_flow',{})` → `ok:true`, `code:"OK"`, `critical:true`, `shortfallCents:4,054,000` (same engine items as the observation).
3. `invokeTool(session,'borrow_operating_line',{amountCents:5,000,000})` → `ok:true`, `code:"OK"`. `src/farmbench/engine/finance.ts#borrowOperatingLine:30` posts a balanced cash/debit and operating-loan/credit entry through `applyEffects` (`lat.md/engine-support.md#Effects and commands`), bounded by `operatingLineCents` plus pledged collateral headroom (probe: line `5,000,000`c, draws `500k…5m` all accepted).
4. Re-reading `get_observation`: cash `10,000,000`c → `15,000,000`c, `cashFlow.critical:false`, `cash_flow:payable_wall` gone.

This is a real state mutation and settlement, not a notice-only result. The action tools are phase-gated to `M/A/E` (`src/farmbench/tools/registry/finance.ts:142`) and reachable through the same dispatcher as observes, matching `lat.md/simulation.md#Phase clock`.

## What is broken or missing for an AI agent

- The alert's `requires` field is absent for the cash alert: `cashFlowAlerts` at `observe.ts:1098-1107` embeds the enabling tool name in free-text `message` only. `AlertObservation.requires` (`observe.ts:303-304`) is used by zone/pond/intercrop alerts but not by the finance alert, so a structured consumer cannot discover the recovery tool without parsing prose.
- `project_cash_flow` is read-only and `borrow_operating_line` mutates; nothing in the alert distinguishes "diagnose" from "resolve", and the message names only the former. On a small context window the high cash alert is appended last (stage 4) and may be trimmed away before the agent can act.
- The documented `paused_operator` recovery chain is advertised in the alert message (`observe.ts:908-910`) but the enabling tools are generic: `repair_machine` requires `machineId` and `vendor`, `activate_work_order` requires a machine and operator. Generated fallback schemas expose the key names but not which one the alert refers to (no `workOrderId`/`machineId` on the alert's structured fields for work-order alerts — `status` is present, the id is only in `message`).

## Fix

1. Set `requires:'project_cash_flow'` (and a second `requires` or `enablingTools` list including `borrow_operating_line`) on the `cash_flow:payable_wall` alert in `observe.ts#buildObservation:1098-1107`.
2. Add structured `entityId`/`machineId` fields to work-order and paused-operator `AlertObservation`s so the recovery tools can be called without parsing the message.
3. Add a regression test that a `high` finance alert survives prompt trimming and that following its `requires` chain clears it.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:893-919`, `:1098-1107`, `#AlertObservation:295-305`; `src/farmbench/tools/registry/finance.ts#borrow_operating_line:142`, `#project_cash_flow:879`; `src/farmbench/engine/finance.ts#borrowOperatingLine:30`; `src/farmbench/tools/registry/machinery-repair.ts#repair_machine:30`; `src/farmbench/tools/registry/scheduler.ts#activate_work_order:263`; `src/farmbench/runner/dispatcher.ts#invokeTool:803`; `--seed 1` probe fields `actionChain`, `borrow_*`, `zoneTool`.
