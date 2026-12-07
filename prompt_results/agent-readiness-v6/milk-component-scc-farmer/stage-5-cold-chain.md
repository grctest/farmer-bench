# Stage 5 - Cold chain

Do `manage_dairy action=cool_tank|service_cooler`, per-tick warming/cooling, dump shares, notices, recovery and Night emergency effects work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `cool_tank` and `service_cooler` are handled (`src/farmbench/tools/registry/animal-care.ts:2018,2049`). |
| Reachable | Pass | Requires a dairy herd; paid actions require cash and a serviceable cooler where relevant. |
| Executed | Pass | Night physics `dairyTankTick` uses `nextTankTempC` (`src/farmbench/engine/livestock-tick.ts:1523-1533`; `src/farmbench/engine/dairy-operations.ts:525-542`). |
| Effective | Partial | Dump share is applied to quantity at sale (`registry-livestock-sales.ts:1112-1130,1475-1476`) but the lot carries no collection-time temperature, so milk collected warm and later cooled is sold at the cooled temperature. |
| Observable/recoverable | Pass | `tankDumpNotice` and observation expose the dump share and enabling tools (`src/farmbench/engine/observe-alerts.ts:1710-1715`). |
| Settled/durable | Pass | Tank temperature persists on the herd each tick. |
| Repeatable | Pass | Warming/cooling repeats every tick. |

## Trace

- Public tool/action: `manage_dairy action=cool_tank|service_cooler|get_dairy_status`.
- Registration/availability: animal-care entries.
- Handler: cool/service actions.
- Engine mutation: `tankTempC`, cooler machine, dumped units at sale.
- Scheduler/Night caller: `dairyTankTick` in `advanceHerdForTick`.
- Persisted state/invariants: herd tank temperature; tank dump share.
- Observation/alert: dump notice; cooler-failure block.
- Ledger/NAV: paid recovery cost; dumped milk value.
- Source symbols: `#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare`, `#tankDumpNotice`, `#milkAndBlock`.
- Evidence class: source-verified.

## Notes

The temperature authority is consistent between collection (`herd.tankTempC`) and sale (`bulkTankObservation` over welfare herds) in that both derive from persisted herd state and ignore caller `tankTempC`. The gap is temporal: only the current tank temperature prices the lot. See MC-05.
