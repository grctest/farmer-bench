# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `logistics.ts#get_elevator_matrix:757`; `observability.ts#get_storage_status`; `field-work.ts#get_field_status`; `inputs.ts#get_inventory`; `profit-levers.ts#get_profit_levers` | one entry each, phase `*` | source-verified |
| Reachable | `registry.ts#availableToolsForState` | no hidden prerequisite | source-verified |
| Executed | `dispatcher.ts:1291` → handlers | lot/field keys admitted | source-verified |
| Effective | `engine/elevator.ts#elevatorBuyerAlternatives` | buyer alternatives/net revenue | source-verified |
| Observable | `engine/observe.ts#buildObservation` | queue/freight/next-tool visible | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Read tools expose lot moisture/grade, buyer alternatives, queue state, freight and enabling tools. `get_elevator_matrix` uses engine basis/premium (`logistics.ts:494-495`) rather than caller marks. No finding.
