# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service id `combine_harvest`, label, 3500¢ base, peak 30, spread 3, pool 24, op `harvest` | `contractor-capacity.ts:48,60-70,73-83,86,89-99`; `machinery.ts:2521-2532` | source-verified | All values present |
| Exposed once with complete schema | `machinery.ts#hireContractorToolEntry:3116-3119`, `#getContractorMarketToolEntry:3112-3114`; `tools/registry.ts:634-644,801-839` | source-verified | One registry entry, schema exported |
| `get_machinery_status` publishes quotes; `get_shared_market` shows capacity/source | `machinery.ts:715-720`; `advanced-systems.ts#get_shared_market` via `competitorArenaSummary` | source-verified | Present; **9 weeks**, not the documented 8 |
| `hire_contractor` hidden when external labour disallowed | `tools/registry.ts:726-728`; `runner/dispatcher.ts:1016-1029` | source-verified | Present |

## Trace
`CONTRACTOR_SERVICES` (`machinery.ts:405-415`) includes `combine_harvest`; `hire_contractor` is one entry at order 72 (`2003-3051`) with phase `M/A/E`. `opMap.combine_harvest='harvest'` (`2522`). `availableToolsForState` and the dispatcher both gate on `externalLaborAllowed` (`labour-management.ts:154`). `contractorMarketView(state, seed, 9)` (`531-581`) is shared by the status and market reads, so the two tools agree on capacity and rate. Prompt's "8-week quote" is contradicted by `weekCount=9` (`1979`) and the tool description ("nine weeks", `1975`).

## Verdict
**Partially functional** — identity and exposure are correct; quote-window count drifts (CH-01).
