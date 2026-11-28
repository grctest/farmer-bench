# Stage 7 — Power and load

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `automationLoadKw`/`automationLoadWithinBackup` gate 3 kW against grid/generator | `power-system.ts`, `automation-assets.ts:187` | source-verified |
| `generatorUsable`/`powerAvailable` gate execution | `power-system.ts`, `automation.ts:547` | source-verified |
| Grid outage with insufficient backup → `power_unavailable` | `automation.ts:547-562` | source-verified |
| Agent sees load and next tool (`buy_automation`/`service_automation`/`report_grid_outage`) | `operations.ts:954`, `observe-views.ts:2915` | source-verified |

## Full trace

- **Public tool/schema:** `get_power_status`, `report_grid_outage`, `buy_automation`.
- **Registration/availability:** power tools provider-visible; asset requires adequate supply.
- **Handler:** `powerAvailable`/`automationLoadWithinBackup` checked at Night (`:547`); failure posts `POWER_UNAVAILABLE` notice with enabling tool.
- **Engine mutation:** no effect on failure; execution blocked.
- **Scheduler/Night:** Night power check via `advancePowerNight`/`runTick`.
- **Persisted state/invariants:** power/generator state; `state/invariants.ts:104`.
- **Observation/alert:** low-reserve alert `observe-views.ts:2915`.
- **Ledger/NAV:** generator capital separate bucket; no double count.
- **Exact symbols:** `powerAvailable` `power-system.ts`; `automationLoadKw` `automation-assets.ts:187`; `automationLoadWithinBackup` `automation.ts:547`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

3 kW gated against grid/generator (pass). Outage returns `power_unavailable` (pass). Enabling tools disclosed (pass).
