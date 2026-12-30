# Gate 4 — Propagating

**Result:** Partially functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `start_work_order`, `activate_work_order`, `harvest_field`, `sell_spot`, `settle_elevator`, `sell_direct`, `manage_sprayer clean`, `buy_machine` |
| Availability predicate | phases above; harvest needs a header covering the crop |
| Handler | `applyFieldOperationCompletion`, `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`), harvest settlement (`crop-completion-harvest.ts`), `weedResistanceForOrder` |
| Engine mutation | lot `harvestedQuantity`, `valueCentsPerUnit`, `harvestReport.stoneLoad`; `field.fieldHistory`; next-season `managementQuality`; source lot dockage; machine `condition` |
| Scheduler / Night caller | `scheduler` completion, `agronomy` tick (`managementQuality`), `machinery` tick (wear) |
| Persisted state | inventory lots, field history, `weedResistance` stamps across fields, machine condition/resale |
| Observation / alert | `crop:stone_load:<field>`, `crop:handling_risk:<field>` (potato/pumpkin), `weed:<field>:resistance`, harvest loss attribution |
| Recovery action | stone pick before harvest, rotate crop, clean shared implement |
| Buyer / disposal gate | all crop outlets consume the lot's stored quantity/unit value |
| Ledger / NAV | crop-sale postings plus `repairs`/`cash` stone-strike posting; machine resale write-down |
| Exact source symbols | `crop-completion-harvest.ts:552-640` (stone strike), `:994-1014` (dockage), `:1440-1452` (value factor), `:1509-1514` (quantity), `crop-quality.ts#refinedRotationQualityFactor` (680) → `:713`, `agronomy.ts:2071` (`managementQuality`), `crop-operations.ts:225-241` (cross-field resistance) |
| Evidence class | `source-verified` |

## Propagation paths

1. **Stone → harvester** — `stoneDamageProbability(field.stoneLoad)` rolls at harvest; on a hit the combine takes `min(6, 2 × max(1, load))` condition points (`withRecomputedResale`), posts `8,500 × max(1, load)` to `repairs`, and the lot carries `harvestReport.stoneLoad`. Both the land and the machine truth move together.
2. **Stone → stored lot value** — `stoneDockage` reduces harvested quantity (`(1 − stoneDockage)` at `:1509-1514`) and, separately, `soilGradingQualityFactor` multiplies `settledValueFactor` through `stoneQualityFactor` (`:1440-1452`). Every downstream outlet (spot, elevator, direct, donation) consumes the lot's stored quantity/value, so no outlet can launder it.
3. **Weed seedbank → next season** — escaped seedbank grows `+0.06/day`; the rotation memory feeds `refinedRotationQualityFactor`, which multiplies `managementQuality` (a stand quality channel) on the following crop (`agronomy.ts:2071`), so weed escapes cost the next season's quality as well as the current seedbank.
4. **Weed → shared implement → neighbouring field** — `weedResistanceForOrder` (`crop-operations.ts:225-241`) finds another field whose last stamp names the same `machineId` and whose stamp is newer than the implement's last cleanout, then carries 20 % (cap 0.30) of the source peak via `crossFieldResistanceUplift`. Propagation is equipment-first, not distance-first; adjacency alone moves nothing.
5. **Wear → later capacity** — `machineWorkRateFactor` slows the implement below condition 70 and stops it below 40 (`machinery.ts:362-369`), and `checkMachineConfigure`/`machineCapabilityVerdict` block binding a grounded unit.
6. **Broken machine → shared crew/tractor capacity** — the scheduler pauses the bound order and the tractor cannot be double-bound; other orders queued behind it slip.

## Where propagation stops (source-verified)

- **No adjacency spread of weed seedbank.** `advanceWeedSeedbank` is per field and excludes a spatial neighbour term; `realism_v1` grid kernel tracks `weedSeedbank01` per cell (`spatial/reserved-kernels.ts:114-160`, `spatial/grid-tick.ts:970-980`) but with no cross-cell wind/dispersal coupling. A skipped pass does not infect an adjacent field's seedbank.
- **No soil-sensitive field/land value.** Farmland valuation is a fixed band (`calibrated-finance.ts:701`), and land-auction pricing does not read `stoneLoad` or `weedSeedbank`; a buyer does not discount the field (F-12).
- **Zoned completion** drops the cross-field resistance carrier because no stamp is written (F-01).

## Result

Partially functional: the stone → machine → lot chain and the rotational quality chain are live and share one persistence truth; weed seedbank does not propagate spatially to neighbours, and there is no field-value consequence to propagate into.
