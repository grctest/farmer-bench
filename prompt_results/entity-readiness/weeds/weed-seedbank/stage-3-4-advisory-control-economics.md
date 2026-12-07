# Stages 3–4: Advisory separation, control decision and economics

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 3 — Advisory separation

`projectWeedSeedbank` (`src/farmbench/engine/soil.ts:1273-1321`) is a multi-season
wrapper around `advanceWeedSeedbank`. The prompt's premise that it has **no**
production caller is stale: it has two production readers, both advisory.

- `get_field_status` → `weedRiskView` → `projectWeedSeedbank({initial, seasons: 3, ...})`
  (`src/farmbench/tools/registry/observability.ts:446-451`).
- `weedManagementAlerts` → a one-season projection alert whose data is explicitly
  `basis: 'advisory-projection', settlementInput: false`
  (`src/farmbench/engine/observe-alerts.ts:2128-2145`).

Neither feeds yield, cash, NAV or scoring. Persisted `weed:...` alert ids are
settlement inputs; `weed_projection:...` ids are excluded
(`observe-alerts.ts:2101-2105`). This is the correct advisory/settlement split, so
the stage is **fully functional** by the "do not credit a projection as settlement"
rule. The premise drift is recorded as WS-04 (Low, documentation).

## Stage 4 — Control decision and economics

`weedToolDecision` (`src/farmbench/engine/application-constraints.ts:911-966`)
returns allowed/code/efficacy for `weeder|hoe|herbicide` against stage and crop
geometry. It has live callers in the mechanical pass
(`src/farmbench/engine/crop-operations.ts:1616`) and the spatial spray cell
(`src/farmbench/engine/spatial-nutrients-spray-health.ts:757`). It produces the
specific non-destructive codes `HOE_NON_ROW_CROP` and
`WEED_TOO_LARGE_FOR_MECHANICAL` (`application-constraints.ts:923-939`).

`WEED_TOOL_ECONOMICS` (`application-constraints.ts:1620-1630`) matches the prompt:
weeder 800¢/ac · 0.4 h; hoe 1,400¢/ac · 0.6 h; herbicide 2,800¢/ac · 0.1 h. Cost is
charged through `weedPassChargeCents` (`:1716-1727`) inside `weedCompletionCharges`
(`src/farmbench/engine/agronomy.ts:770-812`), settled once at Night
(`agronomy.ts:2156-2169`) with a ledger tag as the dedupe key
(`weedChargeOrderTag`, `agronomy.ts:734-763`). A weed work order is a real order
(`WORK_ORDER_OPERATIONS` includes `'weed'`, `scheduler/work-orders.ts:70-100`), and
completion mutates the field (`crop-operations.ts:1609-1709`).

Gap: `weedToolForOrder` can only return `'weeder' | 'hoe'`
(`application-constraints.ts:997-1022`), and `start_work_order` resolves only
hoe/weeder attachments (`src/farmbench/tools/registry-work-orders.ts:1003-1053`).
The herbicide rung of the ladder is therefore unreachable through the `weed`
operation; herbicide control only happens through `spray_field`. This is WS-01
(Medium). Cost magnitudes are source-verified but not runtime-probed.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Projection helper | `projectWeedSeedbank` (`soil.ts:1273-1321`) | source-verified |
| Advisory callers | `observability.ts:446`; `observe-alerts.ts:2128` (`settlementInput:false`) | source-verified |
| Decision | `weedToolDecision` (`application-constraints.ts:911-966`) | source-verified |
| Decision callers | `crop-operations.ts:1616`; `spatial-nutrients-spray-health.ts:757` | source-verified |
| Economics | `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1620-1630`) | source-verified |
| Charge | `weedPassChargeCents` (`:1716`) → `weedCompletionCharges` (`agronomy.ts:770`) | source-verified |
| Settlement | Night `settleAgronomyCharges` (`agronomy.ts:2156-2169`) | source-verified |
| Ladder resolver | `weedToolForOrder` returns weeder/hoe only (`:997-1022`) | source-verified |
