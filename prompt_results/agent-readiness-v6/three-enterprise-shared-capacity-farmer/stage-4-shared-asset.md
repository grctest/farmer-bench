# Stage 4 - Shared asset

Goal: the cooler or generator is debited once per use across all three enterprises, with wear, fuel and power following the same state.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_greenhouse`, `hold_flowers` via `manage_storage`, `buy_automation`, `service_automation`, power tools | committed-artifact |
| Reachable | pass | structure and cash required | committed-artifact |
| Executed | pass | automation executes at Night only under an enabled rule and power; each executed asset wears once per Night | committed-artifact |
| Effective | **partial** | shared costs settle as farm-level postings (one ledger entry for energy/fuel/wear) with no `enterpriseId` allocation across the three enterprises; a grep of `diversified-enterprises.ts`/`finance-system.ts` found no per-enterprise split field | source-verified (absence of allocation field) |
| Observable / recoverable | pass | automation condition, generator reserve and paused assets published | committed-artifact |
| Settled / durable | pass | `useAutomationAsset` wears once per asset per Night however many rules use it | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/automation.ts#runNightAutomations`, `#applyAutomationEffect`; `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules`, `#useAutomationAsset`; `src/farmbench/engine/power-system.ts#powerAvailable`.

## Findings

- **TESC-01 (Medium)** no per-enterprise allocation of shared fuel/wear/power costs.
