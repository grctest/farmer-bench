# Stage 7 — Power and load (auto scraper, rerun3)

Verified current: `automationLoadKw` sums profile `powerKw` (2 kW for scraper); `automationLoadWithinBackup`/`powerAvailable` gate grid/generator; outage with insufficient backup returns `power_unavailable`. The `get_power_status` exported schema omits the `generatedKwh` surplus-preview argument (A-F1). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Load from profile | `automation-assets.ts#automationLoadKw` | source-verified | pass |
| Backup gate | `automationLoadWithinBackup`, `power-system.ts#powerAvailable` | source-verified | pass |
| Enabling tools in notice | `buy_automation`/`service_automation`/`refuel_generator` | source-verified | pass |
| `generatedKwh` in exported schema | `operations.ts:1009` reads it; `fallbackArgKeysFor('get_power_status')` omits it | source-verified | A-F1 |

## Full trace

- **Tool/action:** `get_power_status`, `report_grid_outage`.
- **Handler:** validates `generatedKwh` and quotes `standalonePowerSurplusKwh`; closed schema blocks the arg for schema-following providers.
- **Observation:** low-reserve alert + load in status.

## Findings / now-fixed

- A-F1 (Low): add `generatedKwh` to the `get_power_status` exported schema row.
- Now-fixed: the dispatch handler itself accepts and uses the argument; only the exported schema is stale.
