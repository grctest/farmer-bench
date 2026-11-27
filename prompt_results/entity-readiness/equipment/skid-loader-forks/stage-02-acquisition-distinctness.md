# Stage 2 — Acquisition and distinctness (`skid_loader_forks`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `buy_machine` (order 44), `lease_machine` (order 68), `sell_machine` (order 45). |
| Schema | Generated closed keys (`equipmentId`, `used`, `financed`, `machineId`, `options`, `recommendationId`) validated at `tool-validation.ts:39-71`. |
| Availability | T1 tier passes without certificate (`equipment-acquisition.ts:38-50`). |
| Handler | Catalog prices, used availability, options, lead-horizon, issuer-owned id, cash/loan gates (`registry/machinery.ts:870-1310`); lease spreads 12 payments (`:1707-1925`). |
| Engine mutation | `buyMachine` appends a distinct machine and purchase basis (`equipment-acquisition.ts:53-80`); balanced equipment/cash posting (`registry/machinery.ts:1284-1304`). |
| Scheduler/Night | `leaseMachineCostCents` (`equipment-acquisition.ts:107-112`) prices every payment; `machineryLeaseNight` settles scheduled items. |
| State/invariants | Caller `machineId` ignored (`:935-940`); duplicates refused (`:983-987`); unique ids (`invariants.ts:1084`). |
| Observation/ledger/NAV | Status shows each machine; owned machine adds its own resale to NAV, leased machine carries zero (`scoring.ts:549-550`; `registry/machinery.ts:1880-1893`). |
| Symbols | `equipment-acquisition.ts#buyMachine/#sellMachine/#leaseMachineCostCents`; `machinery.ts#USED_MACHINE_CONDITION` (`:512`). |

**Evidence matrix:** published prices catalog-derived — source-verified (`:923-925`, `:1736-1765`); used mint 58/2000 h — source-verified (`:1192-1194`); no free label on base loader — source-verified; 0-day lead — source-verified (`machinery.ts:525-542`).

**No finding at this stage.** **Regressions:** positive — used purchase mints a separate 58/2000 h forks machine; negative — forged price/id cannot reprice or duplicate it.
