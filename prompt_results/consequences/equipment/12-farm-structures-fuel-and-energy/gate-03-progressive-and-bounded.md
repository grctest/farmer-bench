# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated storms, prolonged outage, unserviced tank |
| Engine | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (40), `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15), 30-day structure wear; `power-system.ts#MAX_OUTAGE_DAYS` (30), `#GENERATOR_FAILED_CONDITION_PCT` (20); `greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS` (1,500). |
| Clamps | per event and per outage; generator reserve bounded. |
| Persistence | condition and stamps persist. |
| Observation | storm, outage and reserve alerts. |
| Recovery | repair, refuel, service. |
| Buyer/disposal gate | condition-priced. |
| Ledger/NAV | once per event. |
| Exact source symbol | `infrastructure-assets.ts#applyStructureWeatherDamage` |
| Evidence class | source-verified |

**Verdict: PASS.**
