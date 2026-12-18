# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | One bad TMR lot fed to several herds; one missed milking day; one warm tank; one parlor session; one product spill. |
| Registration and availability predicate | Shared inventory and shared machine records; no per-herd isolation. |
| Handler | `registry-livestock.ts#feedLivestock`/`collectLivestock`; `livestock-tick.ts#advanceHerdForTick`; `dairy-operations.ts#createDairyProductSpill`; `machinery-system.ts#settleMachineSpills`. |
| Engine mutation | `productUnitsPerHead` is per head and multiplied by herd head in `livestock.ts#updateLivestock`, so one herd's loss is herd-wide. A `tmr-ration` lot is one inventory object shared by every herd it is fed to. `tankDumpShare` applies to the head-weighted tank temperature over all dairy herds, so one warm herd discounts the shared lot. A parlor session's `parlorSessionCows` is farm-wide, so a second herd gets `PARLOR_BUSY`. `createDairyProductSpill` quarantines every positive-quantity milk lot and stamps every dairy herd. |
| Scheduler/Night caller | Livestock system; machinery spill settlement; labour herd incident pass. |
| Persisted state | Herd SCC/mastitis/health/tank temperature, shared lot quarantine stamps, parlor session counters, herd incident severity/history. |
| Observation/alert | Tank-dump alert per herd, DAIRY_PRODUCT_SPILL notice, herd health alerts, milk hold at the sale gate. |
| Recovery action | Treat the herd(s), clean the spill, cool the tank, service the parlor. |
| Buyer/disposal outlet | Shared milk outlet gate; quarantined lots are blocked until the spill cleanup posts. |
| Ledger/NAV settlement | Herd-wide product loss, treatment and cleanup cash, lot quarantine. |
| Exact source symbol | `src/farmbench/engine/livestock.ts#updateLivestock`; `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`; `#createDairyProductSpill`; `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`. |
| Evidence class | source-verified |

**Verdict: PASS for the modeled propagation paths, PARTIAL for contamination to calves and water.**

Proven couplings:

- **Whole herd**: head x per-head product, herd-wide SCC and mastitis, herd-wide health debit from incomplete TMR.
- **Other rations/lots**: one `tmr-ration` lot can feed several herds; one spill stamps every milk lot and every dairy herd.
- **Shared milking/crew capacity**: stalls and session cows are farm-wide; milking consumes shared worker hours and the daily shift cap.
- **Processor standing**: a refused milk load keeps the herd gate; the cull/processor capacity ledger is shared.
- **Water/bedding**: trough sizing, frozen water and stale bedding feed the same mastitis and mortality math.

Calves and water are only weakly coupled: colostrum mortality is modeled on births, but a dairy spill contaminates held milk and the herd, not the calf pen or the water trough. That is a scoped limitation, not an invented spread.
