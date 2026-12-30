# 05 — Enabling tools and phase gates

**Stage verdict: partially functional** — the enabling tools and phase gates are exposed exactly once and the rejection names the next tool, but exposure is not conditioned on a metered balance.

## Evidence matrix — exposure and gating

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| `settle_energy_contracts` exposed once | `diversification.ts:289-330` | Registry entry `name: 'settle_energy_contracts'`, `domain: 'markets'`, `phase: 'M/A/E'` | source-verified |
| `sell_power_export` exposed once | `diversification.ts:337-348` | Canonical entry, `phase: 'M/A/E'`; `TOOL_BY_NAME` throws on duplicates (`registry.ts:946-956`) | source-verified |
| `settle_power_export` exposed once | `diversification.ts:349-360` | Registered alias, `phase: 'M/A/E'`, same handler with `aliasOf` marker | source-verified |
| No placeholder/shadow registration | `registry.ts:878-956` | `TOOL_REGISTRY` dedupes by name; no `placeholder: true` on these entries; not in `ALIAS_TOOL_ENTRIES` | source-verified |
| Phase window | `availableToolsForState`, `registry.ts:1092-1139`; `toolsForPhase`; `PHASES` | All three are `M/A/E`, so exposed morning/afternoon/evening and not at night/reflection | source-verified |
| Availability predicate | none on these three entries (`available` undefined; `prerequisite` undefined) | Tool remains visible with no meter and no energy site — the gate is in the handler | source-verified — **F-PE-10** |
| Enabling sequence | `NO_POWER_EXPORT` data `enablingTool: 'settle_energy_contracts'` (`power-system.ts:803-812`); `NO_ENERGY_SITES` data `enablingTool: 'convert_field_to_energy'` (`diversified-enterprises.ts:1076-1083`) | Agent is told the next tool at each step | source-verified |
| Observation-side enabling tool | `get_power_status.enablingTool: 'settle_power_export'` (`operations.ts:1099`); `buildObservation` sales slice `enablingTool` (`observe-views.ts:2664-2669`) | `settle_power_export` when balance > 0, `get_power_status` when the grid is down, `settle_biogas_revenue` otherwise | source-verified |
| Profit-opportunity advertisement | `profit-opportunities.ts:355-359, 641-646, 1063-1066` | Advertises `sell_power_export` when `exportMeterKwh > 0`, otherwise `settle_energy_contracts` | source-verified |
| Recovery after an empty meter | `settle_energy_contracts` → `NO_ENERGY_SITES` → `convert_field_to_energy`; `convert_field_to_energy` → settle at day 365 | Actionable chain | source-verified |
| Not due gate | `settleEnergyContracts:1085-1097` | `NOT_DUE` with `settlementDueDay: 365`, `currentDay` and `enablingTool: 'settle_energy_contracts'` (self-referential hint; minor) | source-verified |

## Complete trace

- **Exposed**: three registry entries, `domain: 'markets'`, no duplicates; schemas are generated closed schemas (`additionalProperties: false`) with `action` plus the relevant extra args.
- **Reachable**: `availableToolsForState` filters by `isAgentAdmitted` (no `agentSafe: false` here), by phase (`M/A/E`) and by `available`/`prerequisite` (both absent), so the tools are always available in the open phases.
- **Executed**: `invokeTool` → `validateToolArgs` → handler; rejection codes are registered in `tool-codes.ts` (`NO_POWER_EXPORT`, `ALREADY_SETTLED`, `GRID_DOWN`, `SALE_REQUIRES_LIEN_RELEASE`, `NOTHING_TO_SETTLE`, `PRECONDITION_FAILED`) so the dispatcher does not classify them as harness faults.
- **Effective**: reachability doesn't confer authority — the handler always reads state.
- **Observable**: rejection data carries `enablingTool` and the current quote; success data carries the settled quantities.
- **Settled/durable**: no state is changed on rejection.
- **Repeatable**: the sequence can be repeated once a new meter credit exists.

## Findings

- **F-PE-10 (Low)**: `sell_power_export`/`settle_power_export` are always listed in `M/A/E` even on a farm with no energy site or no meter; a balance-gated `available` predicate would reduce dead-end calls (the handler already gives a specific code).
- **F-PE-11 (Low)**: `settle_energy_contracts` `NOT_DUE` names itself as the enabling tool instead of the action that becomes possible on day 365 (or `end_phase`/`advance_one_day`).

