# Foundation (org hierarchy)

Checks rejection of cycles, unknown managers, non-foreman supervisors and over-span charts.

## Documented intent
- `lat.md/scheduler.md`, `lat.md/machinery-labor.md#Org hierarchy`: `assertOrgHierarchy` validates the worker/manager chart.

## Current source
- Tool-side guards emit `MANAGER_NOT_FOREMAN` / `SPAN_EXCEEDED`; the span operand was corrected in the prior pass. `[source-verified]`.
- `managerFor` (`engine/delegation.ts:73`) substitutes the owner for self/unknown/non-supervisor ids before `assertOrgHierarchy:140` validates the healed chart. `[source-verified]`.

## Finding
- **IP-3 (still open, Medium):** direct-state injection of bad manager ids can be silently repaired instead of rejected. `[source-verified]`.

## Resolved
- Earlier wrong span operand: **fixed**. `[source-verified]`.

## Verdict
Tool path: **pass**. Direct-state path: **gap**.
