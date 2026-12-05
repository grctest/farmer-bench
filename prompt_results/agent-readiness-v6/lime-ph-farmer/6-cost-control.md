# 58 Stage 6 — Cost control

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_field_budget` `*` | `fieldWorkToolEntries` order 24.8 | `latestCropPlan`+`cropPlanBudget`+`cropPlanLedgerVariance` | none | none | agent-authored plan only | plan/budget/variance | variance vs ledger (read) | `tools/registry/field-work.ts:1790`; `engine/crop-plan.ts#cropPlanBudget` | source-verified | Partial |
| `soil_test` / lime order / completion | see stages 2/4 | postings at booking/completion | ledger | scheduler | `finance.cashCents` derived from ledger at most seams; soil_test subtracts directly from consistent cash (field-work.ts:1165) | ledger-variance read | `postLedgerEntry` balanced; `computeNav` (`scoring.ts:782`) includes cash/inventory | `engine/ledger.ts#postLedgerEntry` | source-verified | Pass |

Finding L58-5 (Medium): there is no lime-specific budget reconciliation — `get_field_budget` prices only caller-authored plan assumptions (lat `crops.md:71` says exactly this), so an agent cannot reconcile actual test+lime+spreading spend from one read; it must sum ledger memos itself. Caller budget figures are assumptions, not return proof (per prompt).
