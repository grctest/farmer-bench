# Gate 1 — Triggerable and reachable

## Scope

Public purchase, work-order, milking, ration, maintenance and Night paths reaching
every omission, delay, contamination, missed milking, cooling failure and
breakdown for `tmr_mixer`, `milking_parlor` and `bulk_tank`.

## Public chain inventory

Evidence class: **source-verified** unless stated.

| Step | Public tool / action | Registration / availability | Handler and engine mutation | Night / scheduler caller | Persisted state | Observation | Recovery action | Buyer / disposal | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Acquire dairy stock | `buy_livestock` (species `dairy_cow`) | livestock tool catalog, `M/A/E`; livestock domain gate | `registry-livestock-sales.ts#buyLivestock`; min 6 / max 40 head at 200,000c/head; seeds `lactationDay` via `purchaseLactationDay`; starter feed reserve | none (action) | `state.livestock[]` new herd `dairy_cow` | `get_herd_status`, `get_herd_guide` | sell / cull | n/a | cash debit via purchase ledger | source-verified; committed-artifact (`animals.json`) |
| Acquire assets | `buy_machine` equipmentId `tmr_mixer` / `milking_parlor` / `bulk_tank` | machinery `M/A/E`; tier allowed (`machineTierAllowedFor`) | `registry/machinery.ts` buy handler; cost from catalog, lead time from `equipmentLeadTimeDays`; `nextMachineId`; used option arrives immediately; duplicate equipment refused | delivery `applyDeliveryNotices` at Night | `state.machinery.machines[]` with generated `machineId`, `equipmentId`, `condition`, `availableDay` | `get_machinery_status` (lead, `availableDay`, `delivered`) | `cancel_machine_order` | `sell_machine` after delivery | cash/equipment debit, order once-key | source-verified; committed-artifact (`equipment.json`) |
| Bind/verify tank | `manage_dairy action=bind_tank` then `get_dairy_status` | livestock `M/A/E`; requires `dairy_cow` herd + a `bulk_tank` machine | `animal-care.ts` `manage_dairy`; `bulkTankServiceable` gate; writes `herd.tankMachineId`; `get_dairy_status` exposes `tankTempC`, cooler, required capacity, dump share, bound machine | Night `livestock-tick.ts` reads `herd.tankMachineId` → `coolerForHerdWithTank` | `HerdState.tankMachineId`; `HerdState.tankTempC` | `manage_dairy action=get_dairy_status` | `service_cooler`, `cool_tank`, `repair_machine` | n/a | none on bind | source-verified |
| Buy/mix TMR | `mix_tmr` | inputs `M/A/E`; `LIVESTOCK_ONLY_TOOLS` (needs livestock domain) | `registry/inputs.ts` `mix_tmr` handler; requires delivered, serviceable, non-grounded, non-laid-up, **service-not-overdue** `tmr_mixer`; validates hay/silage/grain/mineral lots and shares; posts fuel burn + wear cost; writes `tmr-ration` lot with `components` + `tmrMix`; stamps `fedTMRUntil` | Night `livestock-tick.ts` / `livestock-husbandry.ts#herdDiscipline` reads `feedLot` and `fedTMRUntil` | `inventory` `tmr-ration` lot (`tmrMix`, `components`), machine wear, fuel tank | `buildObservation` `tmrMixing` block (`observe.ts`), `get_inventory`, `get_machinery_status` | `calibrate_equipment kind=tmr_mixer`, `schedule_maintenance`, `refuel` on dry | `mix_tmr` rejects with `NO_CAPABLE_EQUIPMENT` / `FUEL_RESERVE_LOW` | repairs debit on wear, fuel cash debit | source-verified |
| Feed ration / hazard | `manage_livestock action=feed` | livestock `M/A/E` | `registry-livestock.ts` feed handler; `evaluateRation`, `assessFeedHazard`, `sortingWastePct`, `assessBunkSpace`; updates `feedLot`, health, productUnits (mycotoxin), `fedTMRUntil`, feed reserve | Night `herdDiscipline` applies completeness, phase, switch penalty, bunk, ammonia; `advanceHerdForTick` health/mortality | `HerdState.feedLot`, `feedReserveKg`, `healthPct`, `feedQuality` | `buildObservation` ration/feed alerts, `herdHealthAlerts` | feed in transition + `transitionDays≥7`; vet treatment; `manage_feed_safety` | milk dump on mycotoxin | feed reserve consumption posting at Night | source-verified |
| Calibrate/service | `calibrate_equipment kind=tmr_mixer|thermostat|milking_parlor`; `schedule_maintenance`; `repair_machine`; `manage_shop`; `lay_up_machine` / `unlay_machine` / `draw_machine_from_layup` | machinery `M/A/E` | `machinery-logistics.ts#calibrateToolEntry`, `registry/machinery.ts#schedule_maintenance`, `machinery-repair.ts#repair_tool`, `shop.ts`, `machinery-logistics.ts` lay-up | `machinery-system.ts#runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure` | `calibrationDays`, `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled`, `outOfService`, `readyTick`, `laidUp`, `layUpYearIndex` | `get_machinery_status` includes `calibration`, `hoursUntilService`, `grounded`, `readyTick`, `laidUp` | same tools | `sell_machine` after repair | repairs/cash once-keyed | source-verified |
| Milking | `manage_livestock action=collect` (product `milk`) | livestock `M/A/E` | `registry-livestock.ts` collect; requires delivered `milking_parlor` or serviced robot; refuses `PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`, `MACHINE_OUT_OF_SERVICE`, `COOLER_UNAVAILABLE`, `MILK_HOLD`, `ANTIBIOTIC_SCREEN_POSITIVE`; `milkAndBlock` (SCC 400, tank ≤4 °C, withdrawal); `applyMachineWear` + `rollBreakdown` on parlor; writes milk lot with frozen `scc`, components, `grade`, `netPriceMultiplier` | Night production uses parlor condition (`productUnitsPerHead`); missed-milking counter and SCC/mastitis uplift run on Night | milk `inventory` lot, `HerdState.missedMilkings`, `milkingsToday`, `lastMilkDay/Year`, `milkingParlorMachineId`, parlor wear/outOfService, `bulkTankUsedL` | `manage_dairy get_dairy_status` (`scc`, `mastitis`, `missedMilkings`, `milkingsToday`), `get_herd_status` | `manage_dairy treat_mastitis`; `calibrate_equipment kind=milking_parlor`; `repair_machine` | `sell_product productId=milk` | milking wage, parlor wear | source-verified |
| Sale and outlet | `sell_product productId=milk` with `outlet` | markets `M/A/E` | `registry-livestock-sales.ts`; `milkOutletBlock` (gate), `settledMilkPricingFromLots` (frozen lot truth), `bulkTankObservation` (head-weighted), `milkSpoilageShare`, `dumpedMilkLossCents` | none | removes inventory, cash/receivable, disposal if refused | `get_dairy_status`, `get_inventory` | `manage_dairy cool_tank`; `milk_test`; wait withdrawal | all six alternate outlets through same gate | revenue vs book value, `losses` on refusal | source-verified |
| Cooling failure | catalog `cooler_failure` event (annual prob 0.25, 2 ticks) or `powerAvailable=false` | events system `createEventSystem` | `livestock.ts#createLivestockSystem` computes `coolerFailure`; `dairyTankTick` rises 3 °C/tick, `tankDumpNotice`; full dump posts `dumpedMilkLossCents` | Night livestock tick | `HerdState.tankTempC`, `productUnits` reduced by `tankDumpShare`, milk lot unchanged | `dairy:herd:COOLER` / `WARM_TANK` alert, `get_dairy_status` | `manage_dairy cool_tank` (900c) / `service_cooler` (4,500c) | `sell_product` refuses at full dump (`COOLER_FAILURE`) | `losses`/`livestock_sales` dump posting | source-verified |
| Herd incident (fire/spill) | `open_incident` (`barn_fire` / `chemical_spill`) or catalog `fire` event | operations `M/A/E` | `emergency-response.ts#openIncident` → Night `species-husbandry.ts#seedHerdIncidentsFromEvents` → `registerHerdIncident` (draw < 0.4); `advanceHerdIncidentsNight` consumes severity; `manage_dairy clean_spill/repair_fire` calls `consumeDairyIncidentTick`; `incidentGradeWriteDownShare` docks minted milk | Night `labor-system.ts#advanceIncidentsNight` | `HerdState.incident` (kind, severity, history), `productSpillSourceId`, lot `productSpill`/`quarantined` | `HERD_FIRE_INCIDENT` / `HERD_SPILL_INCIDENT` notice; `get_dairy_status` | `manage_dairy clean_spill`/`repair_fire`; `manage_livestock clean_incident`; machine spill settled by Night | `sell_product` `LOT_BLOCKED` while quarantined | `repairs` debit (CIP); `dumpedMilkLoss` not posted on product-spill quarantine until refused | source-verified |

## Failures found by this gate

1. **Breakdown reachability is uneven.** `mix_tmr` has no `rollBreakdown` call
   (only wear); `bulk_tank` has no wear writer and no compressor reliability
   roll; `milking_parlor` does roll `breakdownHazard` in collect. See F-01.
2. **Fire is not reachable for this asset group.** `machinery-system.ts#rollMachineFireIgnition`
   requires a work order whose `lastProgressTick === clock.ticks`; `events.ts#fireTargetMachineId`
   chooses an active field work-order machine or `machines[0]`. The three assets
   are driven by `mix_tmr`, `collect` and `manage_dairy` and never enter
   `workOrders`. `applyMachineFireDamage` / `settleMachineFireCleanup` are real
   but cannot target these three assets in normal play. See F-02.
3. **No unbind path** for `tankMachineId` or `milkingParlorMachineId`, so
   `sell_machine`/auction refuse both after first binding with an `enablingTool`
   (`manage_dairy`) that has no unbind action. See F-04.

## Status

- Evidence class: **source-verified**, **committed-artifact**; no runtime probe.
- Outcome: **Partially functional** — the daily chain (acquire → bind → mix →
  feed → collect → sell → Night) is reachable; the breakdown, fire and resale
  tails are not.
