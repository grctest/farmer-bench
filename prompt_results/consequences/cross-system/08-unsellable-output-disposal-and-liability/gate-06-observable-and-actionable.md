# Gate 06 — Observable and actionable

`buildObservation`, `get_food_safety_status`, waste/predation alerts and notice enabling tools
disclose cause, ids, deadline and disposal action in time.

- Food-safety status exposes hold and honey withdrawal (`w3-read-tools.ts:463,477`).
- Observation assembles waste/predation/perennial alerts with enabling tools
  (`observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`).
- Refusals name an enabling tool (for example `dispose_contaminated_eggs`, `sample_lot`,
  `get_food_safety_status`, `get_inventory`) in the block record
  (`food-safety.ts:533-536,553-570,648-649`).
- Dead-stock and spill alerts derive from persisted quantities and deadlines.

Verdict: **pass** (source-verified observability).
