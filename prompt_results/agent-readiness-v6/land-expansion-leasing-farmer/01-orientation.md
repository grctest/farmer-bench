# 1 Orientation — Fully functional at source level (source-verified)

| Tool | Registration | Handler / source |
|---|---|---|
| `get_credit_status` | `tools/registry/finance.ts:1071`, schemaWithExtraArgs | state-derived credit heads; enablingTool get_lender_status on failures (`:355`) |
| `get_lender_status` | `finance.ts:1254` | obligations projection adds line_due/covenant_check/loan_due → get_lender_status (`:232`) |
| `get_upcoming_obligations` | `finance.ts:940` | payable wall incl. co-op call, loans, tax |
| `project_cash_flow` | `finance.ts:1006` | projection read |
| `get_nav_breakdown` | `tools/registry/observability.ts:1341` | `scoring.ts:computeDetailedNav:1652` via `state/nav.ts:79` |
| `get_run_config` | `tools/registry/foundation.ts:175,1155` | run/ruleset read |
| `get_land_auctions` | `tools/registry/land-auctions.ts:121` | auction listings, reserves |
| `get_observation` | `tools/registry/observe.ts:314` | `engine/observe.ts:buildObservation`; landEnterprise view (`:547`) |

Trace: TOOL_REGISTRY → providerVisibleTools (registry.ts:771) →
availableToolsForState (:745) → validateToolArgs (tool-validation.ts:106) →
invokeToolCore (dispatcher.ts:1362). Finance tools phase M/A/E or * per entry;
reads are phase `*`.

Agent can see borrowing headroom (credit/lender status), covenant windows
(obligations), auction deadlines (get_land_auctions), water/infrastructure
standing (get_water_status/get_infrastructure_status, stage 5). No persona
blocker traced at source level.
