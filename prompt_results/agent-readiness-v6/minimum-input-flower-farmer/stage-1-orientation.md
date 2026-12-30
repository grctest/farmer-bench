# Stage 1 — Orientation

**Prompt scope:** `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation` —
can the agent see the cheapest seed lots, the current stand/quality state, the no-input options and the
next enabling tool without buying anything?

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac, cash 10,000,000c, opening fleet + barn/machine shed/grain bin, herd H-001 |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `get_input_market` — domain `markets`, action `get_input_market`, phase `*`; `get_field_status` — domain `observe`, phase `*`; `get_profit_levers` — domain `finance`, phase `*`; `get_observation` — domain `observe`, action `get`, phase `*`; `get_variety_ranking` — domain `observe`, phase `*` | `src/farmbench/tools/registry/markets.ts` (L2530), `src/farmbench/tools/registry/observability.ts` (L504), `src/farmbench/tools/registry/profit-levers.ts` (L21), `src/farmbench/tools/registry/observe.ts` (L328, L1702) | source-verified |
| Availability predicate | All are read tools; `availableToolsForState` admits them for every phase when `isAgentAdmitted` passes (`placeholder !== true`, `agentSafe !== false`). No domain prerequisite, no `available(state)` predicate | `src/farmbench/tools/registry.ts#availableToolsForState` (L1092), `#isAgentAdmitted` (L1000) | source-verified |
| Schema | `get_input_market` and `get_profit_levers` declare closed schemas (`focus` on the lever tool; `get_input_market` echoes ignored filter args). `get_field_status` admits `field_ids`, `include_zones`, cursor/limit. All four are exported through `exportToolSchemas` | `src/farmbench/tools/registry.ts#exportToolSchemas` (L1208); `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher | `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` → handler; read tools are non-mutating, so `dry_run` is not added | `src/farmbench/runner/dispatcher.ts#invokeTool` (L961), `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (L354), `src/farmbench/runner/tool-validation.ts#validateToolArgs` (L252) | source-verified |
| Handler | `get_input_market` maps every catalog product through `inputMarketQuote(...)` and adds `activeShocks`, `marketStatus`, `inputMarketExtras`; `get_field_status` paginates field/zone rows; `get_profit_levers` returns `visibleValidatedProfitOpportunities` + `fullOpportunityReport` + advisory band; `get_observation` calls `buildObservation` | `src/farmbench/engine/input-market.ts#inputMarketQuote`; `src/farmbench/engine/observe.ts#buildObservation` (L5509); `src/farmbench/engine/profit-opportunities.ts#visibleValidatedProfitOpportunities` | source-verified |
| Engine mutation | none (read-only) | — | source-verified |
| Scheduler / Night caller | n/a (read tools) | — | source-verified |
| Persisted state & invariants | No state writes, so no invariant is exercised by the read | `src/farmbench/engine/state/invariants.ts` | source-verified |
| Observation / alert | `get_observation` → `buildObservation` carries the hex `flowerEnterpriseView` (`flowerEnterpriseObservation`) plus alerts; the cooler/capacity alerts are written by `flowerCoolerAlerts` with distinct ids and enabling tools | `src/farmbench/engine/observe-views.ts` (L7973); `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` (L3008) | source-verified |
| Ledger / NAV | none | — | source-verified |

## Cheapest-seed discovery

- `get_input_market` lists every input product, including `seed-cut_flowers` (8c per seed) and
  `plug-cut_flowers` (45c per cell) — the cheap vs plug difference **is** visible without buying
  (`src/farmbench/catalog/data/products/seed.json`; `src/farmbench/engine/input-market.ts#inputMarketQuote`).
- The seed **variety** price premium (`cut_flowers_mixed_early` = −3%) is **not** on the input-market
  board. It is discoverable only through `get_variety_ranking` (`seedCostPremiumPct`, exposed from
  `src/farmbench/catalog/varieties.ts#varietyChoice`), and applied at order time inside
  `src/farmbench/tools/registry/inputs.ts` (L245). `get_input_market` does not expose variety-level
  pricing. **Source-verified.**
- At 45,000 seeds/ac, the cheapest cut-flower seed is 360,000c/ac list (349,200c/ac with the −3%
  early variety) versus 1,660,500c/ac for plugs at the 0.82 final-stand fraction — so the
  cheapest-seed read is materially useful. Arithmetic `source-verified`; no runtime probe.

## No-input options discovery

- `get_profit_levers` returns validated levers and an advisory band (`get_profit_levers` handler);
  there is **no flower-specific low-input lever** in `visibleValidatedProfitOpportunities`
  (`src/farmbench/engine/profit-opportunities.ts` has no flower entry) — record as part of MF-01's
  absence family rather than a separate finding (the no-input path is simply the *absence* of spray
  and fertilizer work orders, which the agent can choose).
- The next enabling tool for the blocking cooler prerequisite is disclosed: the harvest refusal
  notice and `COOLING_REQUIRED` carry `enablingTool: 'build_structure'`; a failed cooler carries
  `repair_structure`; capacity carries `sell_product` (`infrastructure-assets.ts#flowerCoolingGate`,
  `#flowerCoolerCapacityGate`; `observe-alerts.ts#flowerCoolerAlerts`).

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Cheapest seed lot visible pre-purchase | yes (`seed-cut_flowers` 8c/seed vs plug 45c/cell) | source-verified |
| Cheapest seed variety visible pre-purchase | yes, via `get_variety_ranking` only; not on `get_input_market` | source-verified |
| Stand stage / cuts-this-year / quality read | yes (`get_field_status` per field + zone rows; `get_observation` stand slice) | source-verified |
| Flower enterprise margin / cull share view | yes (`get_flower_enterprise_budget`, `flowerEnterpriseObservation` in observation) | source-verified |
| Next enabling tool disclosed | yes for cooler (`build_structure`), failed cooler (`repair_structure`) | source-verified |
| No hidden state / no purchase needed | yes; all four tools are read-only | source-verified |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **fully functional** for orientation (discovery + disclosure work without spending).
