# Findings and fixes — regenerative no-till / cover-crop farmer

Severity-ranked. Every fix names a current source file and symbol. Regression scenarios are proposed, not executed.

| ID | Severity | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F22-01 | Medium | 2, 7 | `cropPlanBudget` is computed from caller-supplied cost/yield assumptions and only surfaced through plan/`get_field_budget` readouts; it never reconciles against realized ledger costs or harvested lot value. | `src/farmbench/engine/crop-plan.ts#cropPlanBudget`, `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`get_field_budget` invoke) | Add a harvest-time variance computation comparing plan budget to posted ledger costs and realized lot value, or mark the budget explicitly advisory in the tool description and observations. | Record a plan, harvest, and observe a realized-vs-plan variance that matches the ledger. | Supply an inflated caller budget and assert it cannot change realized yield, cash, or NAV. | None mapped. |
