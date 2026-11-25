# Stage 4 — Marketing plans

## Stage verdict

Partially functional. `record_marketing_plan` and its `set_marketing_plan` alias record crops/shares and grade coherence; the grade measures planned-vs-planted acreage and sale/contract shares, not realized price or outcome variance (source-verified; runtime not re-probed).

## Scope

Verify `record_marketing_plan`, the `set_marketing_plan` alias and `get_marketing_plan`: revisions, crop/acre/share validation, duplicate aliases and the actual evaluation basis. Do not assume coherence measures realized price.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `record_marketing_plan`/`get_marketing_plan` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (:935, :996); `set_marketing_plan` alias in `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (:55-64). | source-verified |
| Provider schema / fallback / aliases | `strategy`, `notes`, `crops` via `parseMarketingPlanCrops` (:171); alias reuses `implementedTool('record_marketing_plan')` handler. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; strategy allowlist at :944-958. | source-verified |
| Handler | `createMarketingPlanRecord` with `previous` for revision. | source-verified |
| Engine mutation | `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord`; `#evaluateMarketingPlan` (:224) computes acreage-match, sale-share sanity and strategy mismatch. | source-verified |
| Scheduler / Night caller | Staleness factor applied when recorded year < current year. | source-verified |
| Persisted state / invariants | `info.marketingPlan`, `state.marketingPlan`. | source-verified |
| Observation | `get_marketing_plan` returns plan plus evaluation. | source-verified |
| Ledger / NAV / scoring | No sale/settlement consumer of the coherence grade. | source-verified |

## Positive path

The agent records a coherent plan; `set_marketing_plan` revises the same record; `get_marketing_plan` returns a grade reflecting planted acres and declared shares.

## Negative / guard path

An invalid strategy is rejected; a stale plan is downgraded 10%. The alias is a deliberate second registry name for the same handler, not a shadow implementation.

## Citations

`src/farmbench/tools/registry/info-economy.ts:935-1017`; `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (:30, :55-64); `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord`, `#evaluateMarketingPlan` (:224-283).

## Stage findings

- **PFM-02 (Medium):** coherence and calibration are descriptive; see stage 3 / findings-and-fixes.md.
