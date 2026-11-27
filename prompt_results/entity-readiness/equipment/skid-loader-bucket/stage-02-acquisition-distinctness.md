# Stage 2 — Acquisition and distinctness (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools/actions | `buy_machine` (order 44, phase M/A/E) and `lease_machine` (order 68); `sell_machine` (order 45) for disposal. |
| Schema | Generated closed schemas from `src/farmbench/tools/input-schema-fallbacks.json` keys `buy_machine`/`lease_machine`: `equipmentId`, `equipment_id`, `used`, `financed`, `machineId`, `options`, `recommendationId`; validation at `src/farmbench/runner/tool-validation.ts:39-71`. |
| Availability | No domain prerequisite; T1 tier passes `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`) with no certificate. |
| Handler | `buy_machine` resolves catalog row, enforces tier, used availability, factory-option compatibility, lead-time horizon, ID issuance and cash/loan gates (`registry/machinery.ts:870-1310`); `lease_machine` mirrors with 12 scheduled payments (`:1707-1925`). |
| Engine mutation | `buyMachine` appends a distinct `MachineState` and records purchase basis (`equipment-acquisition.ts:53-80`); `applyEffects` posts equipment/cash legs (`registry/machinery.ts:1284-1304`). |
| Scheduler/Night | `leaseMachineCostCents` (`:107-112`) prices month 1 and the 11 `lease_payment` scheduled items; `machineryLeaseNight` settles them from `finance/obligations-night.ts` per `lat.md/finance-night.md`. |
| Persisted state/invariants | Machine ids are issued by `nextMachineId`, never from a caller `machineId`, which is echoed in `ignoredArgs` (`:935-940, 1770-1773`); duplicate ids refused (`:983-987`). |
| Observation/alert | Buy result returns `purchasePriceCents`, `used`, `leadTimeDays`, `delivered`, `queuePosition`; status publishes condition/hours/lease flags. |
| Ledger/NAV | Purchase debits `equipment`, credits `cash` (`:1286-1300`); leased assets carry `resaleValueCents: 0` and `leased: true` (`:1880-1893`), so they add no NAV. |
| Exact symbols | `equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `registry/machinery.ts:866-1310,1703-1925`; `machinery.ts#USED_MACHINE_CONDITION`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| New/used/lease at published prices | source-verified | `costCents` is the catalog `purchase_price_cents` or `used_price_cents` (`registry/machinery.ts:923-925`); lease uses `lease_cents_per_month` (`:1736-1765`). No caller price key is read (price aliases are in `REJECTED_PRICE_ARG_KEYS`). |
| Used mint 58 condition / 2000 h | source-verified | `condition: used ? USED_MACHINE_CONDITION : 100`, `engineHours: used ? 2000 : 0`, `lastServiceEngineHours: 2000` (`registry/machinery.ts:1192-1194`); `USED_MACHINE_CONDITION = 58` (`machinery.ts:512`). |
| Caller cannot acquire it as a free label on the loader | source-verified | Purchase always resolves a catalog row and persists a new machine with its own id; no "attachment label" mutation exists. `machineId` from caller is ignored (`:935-940`). |
| 0-day lead | source-verified | `equipmentLeadTimeDays` returns catalog `lead_time_days` (`machinery.ts:525-542`); no `leadTimeDays` stamp for 0-day rows (`registry/machinery.ts:1266-1274`). |

**Findings:** none at this stage. **Regressions:** positive — buying `used: true` yields a separate `M-` machine with condition 58 and 2000 h; negative — a forged `machineId`/`priceCents` is ignored and cannot duplicate or reprice the asset.
