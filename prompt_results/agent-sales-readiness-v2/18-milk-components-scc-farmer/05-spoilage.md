# Stage 5 - Spoilage and the cold chain

**Persona objective:** a cold-chain break must cost saleable volume and money; fixing the chain must recover it. If spoilage is a warning only, the whole cold-chain edge is cosmetic.

**Docs read:** `lat.md/environmental-systems.md` (waste handling, worker safety), `lat.md/livestock.md` (Dairy and processing: tank thresholds), `lat.md/livestock-systems.md` (Herd-state settlement: grades, slots and tank temperature).

## Documented intent

`dairyTankTick` tracks tank temperature and `tankDumpNotice` flags a failed cold chain; `TANK_TEMP_SAFE_MAX_C` is 4 C and `TANK_TEMP_FULL_DUMP_C` is 9 C (`lat.md/livestock.md`). The sale path reads `bulkTankObservation` so a warm tank reaches the `TEMPERATURE` block instead of an averaged-away pass (`lat.md/livestock-systems.md`).

## Traced chain (live callers)

```
Night/phase tick (livestock.ts -> livestock-tick.ts#advanceHerdForTick)
  cooler = coolerForHerdWithTank(...)
  tank = dairyTankTick({priorTankTempC, coolerFailure, ambientC, coolerCapacityCPerTick})
  -> herd.tankTempC
  -> productUnitsPerHead(... (1 - dumpShare) ...)
  -> finalizeHerdTick: if Night && dumpShare >= 1 -> dumpedMilkLossCents -> ledger(losses/livestock_sales), productUnits = 0
sellLivestockProduct
  milkTank = bulkTankObservation(welfareHerds)         // head-weighted tank temp
  milkAndBlock(..., {tankTempC}) -> TEMPERATURE block when tankTempC > 4
  ...
  if (milkPricing): dumpShare = tankDumpShare(tankTempC); revenue *= (1 - dumpShare)
                    milkSpoilageShareApplied = milkSpoilageShare(tankTempC, daysUncollected*24)
                    revenue *= (1 - milkSpoilageShareApplied)
```

## Probe result (P2)

- `milkSpoilageShare(5 C, 24 h)` = **0.4**; `milkSpoilageShare(4 C, 24 h)` = 0; `milkSpoilageShare(9 C, 12 h)` = 1.
- `milkAndBlock(cow SCC 100k, tankTempC 5)` = `saleBlocked: true, blockReason: 'TEMPERATURE'`.

## What is broken

1. **`milkSpoilageShare` can never reduce a settled sale.** It returns 0 at tank temperature <= 4 C, but any temperature > 4 C is refused earlier in the same handler by `milkAndBlock` (`tankCoolingOk` returns false above 4). In the only live caller (`registry-livestock-sales.ts#sellLivestockProduct`) the spoilage line is therefore unreachable with a positive share. The documented "spoiled milk reduces the milk check" flow is a dead branch. See F-02.
2. **The hours input is not milk age.** `daysUncollected` is measured from the **newest** `lastMilkDay` across dairy herds (`Math.max(lastMilkOrdinals)`), so a ten-day-old lot beside one fresh milking reports zero hours. It never reads the sold lots' collection dates.
3. **No herd, no spoilage.** The whole `milkPricing` block (and therefore spoilage, dump share and SCC) is skipped when `welfareHerds.length === 0`, so stored milk can be sold after the herd is gone with none of the cold-chain terms - when the tool is even available (F-03).
4. **Stored milk never spoils.** No Night pass ages milk inventory; unlike eggs (`EGG_WARM_HAIRCUT_DAYS`/`EGG_WARM_SPOIL_DAYS`) or flowers, a milk lot held at room temperature for a year keeps its book value. The only spoilage math is the unreachable sale line. See F-10.
5. **`holdsTarget` is measured at the current temperature.** `manage_dairy` computes the required cooler capacity from the current `tankTempC`, so a warm 10 C tank that has just been serviced can report `holdsTarget: true` even though it will hold 10 C rather than the 3 C target (`servicedCoolerCapacityCPerTick` itself is target-sized). An agent can misread a warm tank as recovered. See F-04.

## What works

- Tank temperature is real physics: ambient heat leaks in every tick, cooler capacity removes it, and the event `cooler_failure` disables removal (`nextTankTempC`, `dairyTankTick`).
- A full dump zeroes held product and posts a real ledger loss at Night (`livestock-tick.ts`, `dumpedMilkLossCents`).
- Partial dump share scales production (`productUnitsPerHead`) and payable cash at sale (`tankDumpShare`).
- Warm-tank alerts name the enabling tool (`observe-alerts.ts`).

## Fixes

- Compute spoilage from persisted lot state (collection day, storage temperature, cumulative warm hours) and apply it **before** a hard temperature refusal, or convert the refusal into a priced partial dump. Base the clock on the oldest sold lot, not the newest milking.
- Add a Night milk-quality aging pass for unsold milk lots (shelf life, warm-hours accumulator, regrade), mirroring the egg cold-chain treatment.
- Size `service_cooler` at `requiredCoolerCapacityCPerTick(ambientC)` (target 3 C), and compute `holdsTarget` at target, not at the current temperature.
- Stop gating the milk settlement block on a live herd; sell from lot truth.
