# Stage 3 — State mutation

## Question

Can an agent, through the public dispatcher, perform an action that produces a notice, a work-order change, and a cash movement between the two observations?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` says work orders are the single mutation path for field work and are created through tools. `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md#Transfers and compliance` describe which ledgers move cash at settlement; `statusNoticesNight` issues notices. `lat.md/tool-domains.md#Result codes` defines the agent-visible status vocabulary. The audit lens requires a real mutation, not a notice-only or advisory-only result.

## What works

Seed-1 `explore2.ts` / `explore3.ts` probes through `createRun → createSession → invokeTool` (all `ok: true`):

| Tool | Args | Observed effect |
|---|---|---|
| `plant_field` | `fieldId:'F-001', cropId:'corn', seedUnits:100` | cash `−30` (seed), `workOrders` `0→1` with `WO-001` `active` |
| `open_incident` | `kind:'barn_fire'` | `noticeCount` `0→1`, new notice `NOTICE-INC-0-1-816000` / `INCIDENT_BARN_FIRE` |
| `borrow_operating_line` | `amountCents:10000` | cash `+10000` |
| `pay_estimated_tax` | `amountCents:1000` | cash `−1000` |
| `join_coop` | `shares:1` | cash `−100000` |

The `delta-reconcile.ts` probe used `open_incident` + `plant_field` in the same morning phase, yielding all three signal classes: a notice (`NOTICE-INC-…`), a work order (`WO-001`) and a cash movement (`−30`).

## What is broken or missing for an AI agent

- **No single tool supplies all three signals.** The mutation had to be composed from two tool calls. This is acceptable for an agent, but the tool surface offers no way to ask for a delta *after* the batch — `get_observation` has no `previous`/`since` input.
- **The notice is advisory-plus-state, not cash.** `open_incident` creates a real notice but no posting; the cash movement comes from a separate `plant_field` call. An agent that only checks `financeDelta` would still see the seed debit, so the composition does reconcile — but only in the offline helper, never in the delivered view (F1).
- The `postings` change set showed `POST-000002` added, confirming the cash movement is a real ledger posting (not a bare `finance.cashCents` edit), so the delta is describing genuine settlement state.

## Fix

1. Wire the delta into the dispatcher (F1) so the composed mutation produces one reconciled after-view for the agent.
2. If a single-call "notice + work order + cash" action is desired for regression clarity, add a compound helper tool; otherwise document that agents compose `open_incident` + `plant_field`.
3. Add a regression test that a seed-1 `open_incident` + `plant_field` batch produces exactly the observed delta sets.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:145-175` (`plant_field`); `src/farmbench/tools/registry/emergency-response.ts#open_incident:22-41`; `src/farmbench/tools/registry/finance.ts#borrow_operating_line:142`, `#join_coop:1302`; `lat.md/scheduler.md#Work orders`, `lat.md/finance.md#Night settlement`; seed-1 probes `explore2.ts`, `explore3.ts`, `delta-reconcile.ts`.
