# Stage 2 — Acquisition and distinctness (`skid_loader_blade`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `buy_machine` (order 44), `lease_machine` (order 68), `sell_machine` (order 45). |
| Schema | Generated closed keys from `input-schema-fallbacks.json` (`equipmentId`, `used`, `financed`, `machineId`, `options`, `recommendationId`); validated by `tool-validation.ts:39-71`. |
| Availability | T1 passes `machineTierAllowedFor` with no certificate (`equipment-acquisition.ts:38-50`). |
| Handler | Catalog row resolution, tier/used/options/lead/horizon/cash gates, issuer-owned machine id (`registry/machinery.ts:870-1310`); lease posts month 1 and schedules 11 payments (`:1707-1925`). |
| Engine mutation | `buyMachine` appends a new `MachineState`, `recordPurchaseBasis` stamps basis (`equipment-acquisition.ts:53-80`); balanced equipment/cash posting (`:1284-1304`). |
| Scheduler/Night | `leaseMachineCostCents` (`equipment-acquisition.ts:107-112`) is the single pricing authority for all 12 payments; `machineryLeaseNight` settles them. |
| State/invariants | Caller `machineId` ignored and echoed (`:935-940`); duplicates refused (`:983-987`); unique ids checked (`invariants.ts:1084`). |
| Observation | Result includes price, used flag, lead, delivery, queue position; status shows condition/hours/lease. |
| Ledger/NAV | Owned machine adds `resaleValueCents` to NAV (`scoring.ts:549-550`); leased machine carries `resaleValueCents: 0`, `leased: true` (`registry/machinery.ts:1880-1893`). |
| Symbols | `equipment-acquisition.ts#buyMachine/#sellMachine/#leaseMachineCostCents`; `machinery.ts#USED_MACHINE_CONDITION` (`:512`). |

**Evidence matrix:** published prices are catalog-derived (`:923-925`, `:1736-1765`) — source-verified; used mint is 58 condition / 2000 h (`:1192-1194`) — source-verified; no free label on base loader (a new machine with an issuer id is always appended) — source-verified; 0-day lead from catalog (`machinery.ts:525-542`) — source-verified.

**No finding at this stage.** **Regressions:** positive — used purchase yields a distinct machine at condition 58/2000 h; negative — forged price/machineId cannot reprice or duplicate the asset.
