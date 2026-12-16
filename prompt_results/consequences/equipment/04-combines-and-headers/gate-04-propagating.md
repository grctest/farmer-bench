# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | break a header under load; fill the tank; block a truck |
| Engine | `machinery-system.ts` paired-unit gating includes the header via `workingHeaderMachineId`; `GRAIN_TANK_FULL` gate names `unload_grain`; `crop-haul.ts` reserves lot quantity so a hauling backlog starves harvest; `harvest.ts#harvestToInventory` carries lot provenance to storage/dryer/buyers. |
| Spread path | header failure -> combine order pause -> shared crew/truck capacity; wet grain -> storage heating via `storage-logistics.ts`; contaminated grain path -> buyer refusal. |
| Persistence | lot quality, header condition, repair debt. |
| Observation | pause notices, storage alerts. |
| Recovery | unload, repair, dry. |
| Buyer/disposal gate | lot quality gate at every outlet. |
| Ledger/NAV | repair/drying cash once. |
| Exact source symbol | `machinery-system.ts#workingHeaderMachineId`; `crop-haul.ts#haulReservedQuantity` |
| Evidence class | source-verified |

**Verdict: PASS** for the paths that exist; the opening tank path is unreachable (F-04-01).
