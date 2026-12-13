# Gate 1 - Triggerable and reachable

**Verdict: Pass.** Missed milking, mastitis/SCC, cooling failure, long-held milk, spoilage, tank incidents, dry-off neglect, herd spread, processor refusal, dumped milk and replacement are all reachable through public tools or the Night path.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`registry-livestock-sales.ts#buyLivestock`; dairy wrapper `registry-livestock.ts:3437`); `buy_machine` (parlor/tank); `manage_livestock` (`collect`, `milk_screen`, `treat`, `sell`, `breed`, `dry_off`, `set_milking`, `pregnancy_check`, `assist_birth`, `call_vet`, `reserves`, `clean_incident`, `remediate_pen`); `manage_dairy` (`bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis`, `clean_spill`, `repair_fire`, `get_dairy_status`) (`animal-care.ts:1903`); `sell_product`; `donate`; `schedule_health_programme`/`run_herd_diagnostic`; `quarantine_herd`; `report_disease` |
| Registration/availability predicate | `HERD_CAPACITY_CAPS.dairy_cow = 40`, minimum batch 6 (`registry-livestock-sales.ts:1675-1697`); milking requires a delivered parlor or robot (`registry-livestock.ts:1259-1276`); `manage_dairy` requires a dairy herd (`animal-care.ts:1915-1920`); bulk tank must be delivered and serviceable to bind (`animal-care.ts:1953-1978`) |
| Handler | `collectLivestock`, `milkScreenLivestock`, `dryOffLivestock`, `setMilkingLivestock`, `treatLivestock`; `manage_dairy` inline handlers; `sellLivestockProduct` |
| Engine mutation | Herd `scc`, `mastitis`, `missedMilkings`, `lactationDay`, `tankTempC`, `milkHoldUntilTick`, `antibioticScreenPositive`, `treatments`, `productUnits`; lot grade/components; machine condition; incident points |
| Scheduler/Night caller | Night branch of `advanceHerdForTick` (`livestock-tick.ts:1002-1073,1213-1254`); `dairyTankTick`; `applyDairyHpaiMilkHold` on infection |
| Persisted state | `HerdState` dairy fields (`lactationDay`, `scc`, `mastitis`, `missedMilkings`, `milkingsToday`, `lastMilk*`, `tankTempC`, `milkFatPct`, `milkProteinPct`, `antibioticScreenPositive`, `milkHoldUntilTick`, `cooler`, `tankMachineId`, `milkingParlorMachineId`); milk lots with `milkQuality`; `incident` |
| Observation/alert | `HerdObservation` (`tankTempC`, `dumpShare`, `coolerWorking`, `withdrawal`, welfare `high SCC`/`mastitis`); `WARM_TANK`/`COOLER_FAILURE` notices; `manage_dairy action=get_dairy_status`; `health:*`; `DRY_OFF`; `REBREEDING_OVERDUE` |
| Recovery action | Milking cadence, `treat_mastitis`, SCC/vet diagnostic, `service_cooler`, `cool_tank`, CIP, `dry_off`, cull/replace, tank binding |
| Buyer/disposal gate | `livestockSaleGate`; `milkOutletBlock`; `milkAndBlock`; `milking` hold/screen gates; `lotConsumptionBlock` |
| Ledger/NAV settlement | Milking wages, machine wear, treatment, cooler service, dump losses, milk sale revenue vs inventory book value, herd mortality write-off; `computeNav` |
| Exact source symbol | `collectLivestock` (`registry-livestock.ts:1194`), `dairyTankTick` (`dairy-operations.ts:668`), `advanceHerdForTick`, `sellLivestockProduct`, `milkOutletBlock` (`dairy-operations.ts:911`) |
| Evidence class | source-verified |

## Reachability notes

- The opening farm has no dairy herd (`scenario.ts#LIVESTOCK`); the herd id comes from returned state.
- Milking is blocked without a delivered parlor/robot (`PREREQUISITE`), so the failure chain begins after a `buy_machine` capital step.
- The bulk tank is optional for collection; when unbound, `coolerForHerd` supplies a nominal working cooler and `tankDumpShare` still warms from ambient heat through `nextTankTempC`. Binding a tank adds the 2,000 L volume gate and tank-condition/thermostat capacity.
- HPAI is a dairy-added pathogen (`DAIRY_ADDED_PATHOGENS`) and stamps the milk hold on infection (`applyDairyHpaiMilkHold`).
