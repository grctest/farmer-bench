# Gate 4 — Propagating

## Scope

Real callers must reach the whole herd, other rations/lots, shared
milking/crew capacity, water, processors and liabilities.

## Propagation paths

Evidence class: **source-verified**.

| From | Coupling | Live caller | Propagated state | Bounds / caveat |
|---|---|---|---|---|
| Incomplete / hazardous TMR | whole-herd `herdDiscipline` applies `yieldMultiplier`, `healthPenalty`, `mortalityRate`, `feedQuality`; Night health/mortality settlements use the same herd | `livestock-husbandry.ts#herdDiscipline` → `livestock-tick.ts#advanceHerdForTick` | all head in the herd; `healthPct`, mortality, milk output | affects whole herd, not just one cow; no per-pen differentiation at `herd` detail |
| Herd SCC/mastitis | herd SCC rises; `deriveMilkComponents` uses herd SCC; collect blocks at SCC >400; sale gate blocks at >750; SCC discount applies to every collected lot | `liveOverAt` / `milkComponentPricing` / `milkOutletBlock` | every collected milk lot; `grade`, `netPriceMultiplier` | lots freeze quality at collection; later SCC does not reprice them (documented) |
| Missed milking | `missedMilkings` on herd; Night yield factor; mastitis case/SCC uplift; `milkAndBlock` on next collect | `livestock-tick.ts` (~1046–1080); `livestock-tick-helpers.ts` | whole herd's daily milk, SCC and mastitis | cap 3 sessions; no later double session can recover (documented) |
| Parlor breakdown | `machine.outOfService`; collect refuses `MACHINE_OUT_OF_SERVICE`; Night yield uses parlor condition; `parlorHoursForState` drops crew reserve when parlor unusable | `registry-livestock.ts` collect; `scheduler/capacity.ts#parlorHoursForState` | whole herd milking stops; shared crew-hour reserve frees | no alternate parlour fallback if one exists broken (first match) |
| Parlor shared crew | collect computes `milkingSessionHours` and `parlorWageHours`; `workerAvailable` + `workerWithinDailyShiftCap`; shares daily shift cap with field work | `registry-livestock.ts` collect; `capacity.ts` | `labour.workers[].fatigue`, `payAccruedCents`, `workerSeams` | owner default allowed when no specialist ready |
| Tank temperature | `bulkTankObservation` head-weights over every dairy herd (and sale reads all herds/lots); full dump scales every held herd's Night productUnits and `tankDumpNotice` names the herd | `livestock-tick.ts`; `registry-livestock-sales.ts` | all dairy herds sharing the lot/tank; spoilage share on the shipment; sale refusal `COOLER_FAILURE` | unbound herd falls back to default cooler; a bound missing/unserviceable tank fails closed `COOLER_UNAVAILABLE` |
| Bulk tank volume | `bulkTankOccupancyLitres` sums unsold milk lots + herd buckets; collect refuses `TANK_FULL` | `registry-livestock.ts` collect; `dairy-operations.ts` | entire milk inventory blocks further collection | a sale frees capacity; pounds converted to litres |
| Product spill | `createDairyProductSpill` quarantines **all** milk lots and stamps every dairy herd; `cleanDairyProductSpill` releases after one once-keyed charge | `dairy-operations.ts` via `machinery-system.ts#settleMachineSpills` | all milk lots, all dairy herds, notice | if multiple herds exist, the spill stamps each of them; only first herd's source id also stamped per herd |
| Herd fire/spill | `registerHerdIncident` stamps `incident`; Night health/condition/feed loss; `incidentGradeWriteDownShare` docks every subsequently minted milk lot | `grazing.ts` / `species-husbandry.ts` | herd health, feed reserve, condition, all milk lots | `registerHerdIncident` refuses to overwrite a live incident (new incidents suppressed while one is live) |
| TMR / feed lots | a `tmr-ration` lot is consumed whole by `feed`; its `components` freeze the recipe scored at Night; other feed lots remain independent | `registry-livestock.ts` feed; `livestock-husbandry.ts` | one lot per feed event, herd feed reserve | a lot can be fed to a non-dairy herd? `persistedMix` only for tmr-ration; cross-species hazard path exists |
| Water/bedding | Night `beddingNeedKg` consumes shared bedding; shortage penalises all housed herds; water freeze applies to herd troughs | `livestock.ts#createLivestockSystem`; `livestock-husbandry.ts` | `beddingShort`, health, mastitis pressure | shared across all herds, not limited to dairy |
| Processor / market | milk outlet standing and reputation; `sell_product` refuses `SCC_DUMPED`/`COOLER_FAILURE`/`LOT_BLOCKED` | `registry-livestock-sales.ts`; `community.ts` | cash/receivable, standing, discarded milk | alternate outlets share `milkOutletBlock` only through `sell_product`; `donate` tool bypasses milk temperature — see F-09 |
| Neighbours | `neighbourSaleBlock` and `donate` apply shared outlet lot gate for residue/quarantine/traceability; `DONATION` standing persists | `community.ts`; `registry/community.ts` | neighbour standing, transfer id | milk temperature/SCC not part of neighbour gate; see F-09 |

## Path not reached

- **Mixer failure affects feed only if the mixer can fail.** No breakdown roll
  in `mix_tmr`, so a mechanical mixer failure does not propagate to the herd;
  only condition/wear and service gating can stop mixing.
- **Tank mechanical failure does not propagate** because no wear/breakdown
  writer moves `bulk_tank.condition`. Cooler failure event and thermostat lapse
  do propagate temperature.

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — herd-wide, crew, water/bedding, tank
  inventory, processor and neighbour propagation are real; mechanical breakdown
  propagation for mixer and tank is missing.
