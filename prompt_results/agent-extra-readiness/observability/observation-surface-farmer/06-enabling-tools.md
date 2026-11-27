# Stage 6 — Enabling tools

## Question

Does each actionable slice name the tool that can act on it before the agent decides?

## Intended contract (docs)

`lat.md/tools.md#Observations` promises that opportunities carry `tool`, `label` and `requires` "so a text-only agent can act on it", that proposed work orders surface as alerts naming `activate_work_order` with machine and operator, that deadlines carry enabling tools, and that a machine-breakdown pause names both `repair_machine` and `activate_work_order`. `lat.md/providers.md#Session loop` says the text `Available tools:` line lists at most 200 names while native schemas carry the complete surface.

## What works

- Opportunities carry `tool`/`label`/`requires` (`src/farmbench/engine/observe.ts#buildObservation:1215-1222`); probe1 sample: `{id:'crop',tool:'plant_field',label:'Plant a crop',requires:'a field'}`.
- Proposed orders name `activate_work_order` with `machine_id` and `operator`; `paused_operator` + `machine breakdown` names `repair_machine` then `activate_work_order` (`src/farmbench/engine/observe.ts#buildObservation:902-919`). Named deadlines for lease rent, non-crop renewal, compliance filings, labour filings, payroll, tax, power outage and generator refuel all set `enablingTool` (`src/farmbench/engine/observe.ts#namedDeadlines:1801-1928`).
- `visibleToolNames` prioritises every opportunity's tool and the expansion-tool set ahead of the 200-name cap (`src/farmbench/providers/prompt.ts#visibleToolNames:165-176`). Probe8: 11 of 12 enabling tools named by the seed-1 observation were present in the prompt tool line.

## What is broken or missing for an AI agent

- **A named enabling tool is missing from the text prompt's tool list.** Probe8: the seed-1 observation contains a `labour_filing` deadline with `enablingTool:'file_labour_compliance'`, but `Available tools:` lists exactly 200 names and `file_labour_compliance` is not among them. The tool is registered (`src/farmbench/tools/registry/compliance.ts:714`), so a native caller can use it but a text-only caller sees an instruction it cannot execute.
- **Many actionable notices have no tool pointer.** `noticeEnablingTool` covers only five codes — `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN`, `ELEVATOR_REJECTED` (`src/farmbench/engine/observe.ts#noticeEnablingTool:2165-2179`). Probe4b observed **15** codes with no `enablingTool` over the year: `CHAIN_WINDOW_CLOSING`, `CHAIN_WINDOW_OPEN`, `COLD_STRESS_DANGER`, `COMPOUND_EVENT_FACTOR`, `ESTIMATED_TAX_PAYMENT_DUE`, `EVENT_BREAKDOWN`, `EVENT_COLD_SNAP`, `EVENT_FORAGE_FAILURE`, `EVENT_PEST_OUTBREAK`, `EVENT_THEFT`, `GRID_OUTAGE_REPORTED`, `HERD_ATTRITION`, `HUSBANDRY_DISCIPLINE`, `MARKET_REPORT`, `WELLBEING_STATUS`.
- **Two deadline kinds have no tool.** `obligationDeadline` (`src/farmbench/engine/observe.ts:1461-1473`) and `scheduledDeadline` (`src/farmbench/engine/observe.ts:1656-1671`) never set `enablingTool`; probe4b observed `lease_notice` and `lease_renewal` deadlines without one.
- **Event and work-window alerts name no tool.** The `activeEvents` mapping (`src/farmbench/engine/observe.ts:885-892`) and `workWindowAlerts` produce alert ids `event:*` and `workwindow:*` with messages that are plain descriptions (probe4b `alertsWithoutTool=['event','workwindow']`).
- **Readiness, pending inputs and cash flow have no tool field at all** (probe2). The only cash pointer is `project_cash_flow`, a read-only planner (see [stage 4](04-pending-inputs-and-cash-flow.md)).
- The `get_observation` provider schema exposes 334 unrelated argument keys, diluting the tool surface an agent must parse (see [stage 1](01-tool-exposure.md)).

## Fix

1. In `src/farmbench/providers/prompt.ts#visibleToolNames`, build the `priority` set from **all** enabling tools named in the observation — `opportunities[].tool`, `deadlines[].enablingTool`, `notices[].enablingTool`, `alerts[].requires`, plus the readiness/cash-flow tools added in stages 3–4 — before applying the 200-name cap. Add a seed-1 regression test that every `enablingTool` in `buildDayPrompt`'s observation appears in the `Available tools:` line.
2. Extend `noticeEnablingTool` with a code→tool table for the 15 observed codes (e.g. `ESTIMATED_TAX_PAYMENT_DUE`→`pay_estimated_tax`, `GRID_OUTAGE_REPORTED`→`report_grid_outage`, `HERD_ATTRITION`→`manage_livestock`, `MARKET_REPORT`→`manage_markets`).
3. Set `enablingTool` in `obligationDeadline`/`scheduledDeadline` from the item kind (e.g. `lease_notice`/`lease_renewal`→`renegotiate_lease`), and add `requires` to event/work-window alerts using the existing alert vocabulary.
4. Remove the `COMMON_TOOL_ARG_KEYS` merge for no-argument read tools so the agent's schema surface matches the actual observe contract.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:885-919`, `#noticeEnablingTool:2165-2179`, `#obligationDeadline:1461-1473`, `#scheduledDeadline:1656-1671`, `#namedDeadlines:1801-1928`; `src/farmbench/providers/prompt.ts#visibleToolNames:165-176`, `MAX_PROMPT_TOOL_NAMES:144`; `src/farmbench/tools/registry/compliance.ts:714`; seed-1 probe fields `namedToolsMissingFromPromptLine`, `noticesWithoutTool`, `deadlinesWithoutTool`, `alertsWithoutTool`; `lat.md/providers.md#Session loop`.
