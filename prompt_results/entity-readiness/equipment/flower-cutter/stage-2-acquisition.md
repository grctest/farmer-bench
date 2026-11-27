# Stage 2 — Acquisition, cash/lease, lead time, used condition (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `buy_machine` (order 44), `lease_machine` (order 68), `sell_machine` (order 45). |
| Schema | Generated closed keys (`equipmentId`, `used`, `financed`, `machineId`, `options`) — `input-schema-fallbacks.json`; `tool-validation.ts:39-71`. |
| Availability | T1; tractor-orphan gate at catalog load (`equipment.ts:247-266`) ensures a ≥55 hp tractor exists in the catalog. |
| Handler | `buy_machine` uses catalog price/lead and rejects orders whose arrival exceeds the horizon (`registry/machinery.ts:870-1015`); `lease_machine` posts month 1 and schedules 11 payments (`:1707-1925`). |
| Engine mutation | `buyMachine` appends a distinct machine + purchase basis (`equipment-acquisition.ts:53-80`); balanced equipment/cash posting (`registry/machinery.ts:1284-1304`); lease uses `leaseMachineCostCents` (`:107-112`). |
| Scheduler/Night | `machineryLeaseNight` settles scheduled `lease_payment` items (per `lat.md/finance-night.md`). |
| State/invariants | Unique machine ids; caller id ignored; used machine minted at 58 condition / 2000 h (`:1192-1194`). |
| Observation/NAV | Status shows lead, price, delivered, condition, hours; owned machine adds resale to NAV, leased adds zero. |
| Symbols | `equipment-acquisition.ts#buyMachine/#leaseMachineCostCents`; `machinery.ts#USED_MACHINE_CONDITION/#equipmentLeadTimeDays`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Cash price debited once, 7-day lead, unique asset | source-verified | Catalog 850000¢ and `lead_time_days: 7` (`equipment.json:755,764`); `buyMachine` appends one id and posts one equipment/cash pair; `machineDelivered` gates binding until arrival (`machinery.ts:567-575`). |
| Lease charges 19,000¢/month through the ledger for the same lead | source-verified | `registry/machinery.ts:1736-1765,1829-1874`; no free instant capacity (lead gate at `:1791-1805`). |
| Used condition lowers price, rate and raises hazard | source-verified | Used price 450000; condition 58/2000 h; `machineWorkRateFactor(58)` ≈ 0.86 (`machinery.ts:286-293`); `breakdownHazard` rises with `(100-condition)/100` (`:266-276`). |
| Late order rejected with specific reason | source-verified | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:1000-1015`) with `availableDay` and enabling tool. |

**No finding at this stage.** **Regressions:** positive — buying on day 359 with 7-day lead returns `LEAD_TIME_EXCEEDS_HORIZON`; negative — buying on day 1 yields delivery on day 8 and one balanced cash posting.
