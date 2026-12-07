# Findings and fixes

Ranked findings for the hive-water-stress forage-dearth lens. Counts: **0 Critical, 1 High, 2 Medium, 1 Low**.

---

## ENV73-H1 - Stress health debits are applied after an unconditional `+1` recovery, so a stressed colony can gain health

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/bees.ts#updateColony` at lines 440-445; `src/farmbench/engine/bees.ts` at lines 1209-1258 (water and dearth post-pass)
- **Why:** when mite load is at or below the damage gate, `updateColony` sets `healthPct = min(100, health + 1)`. Only afterwards does the apiary pass subtract water stress (`0.5`) and dearth stress (`FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`, at most `0.25`). In the common low-mite case one stressed tick nets `+0.5` health. A dry colony is therefore not reliably worse than a watered one, and the "jointly cut colony health" lens is not effective.
- **Exact fix:** make stress authoritative over recovery. Either apply water/dearth debits before the recovery step and skip recovery when any stress debit is positive, or change `updateColony` to take a `stressHealthLoss` input and compute `healthPct = clamp(health + recovery - stress)`. Keep the mite branch unchanged. Publish the net health delta in the apiary observation.
- **Positive regression:** over 30 ticks at low mite load with an empty reserve, the unwatered colony's health is strictly below the watered colony's health on the same seed.
- **Negative regression:** a healthy, unstressed colony still recovers `+1` per tick up to 100.

---

## ENV73-M1 - Dearth health loss is zero whenever the bloom multiplier is 1, including a drought-only dearth

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/bees.ts` at lines 1165-1196 and 1236-1246; `src/farmbench/engine/apiary-quality.ts#forageIndex` at lines 398-448
- **Why:** `forageDearth` is true when in nectar season and either `droughtSeverity >= 0.6` or the field bloom multiplier is at the floor (`src/farmbench/engine/bees.ts:1192-1196`). But the health debit is `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`. With no apiary field seam, `bloomMultiplier` stays `1`, so a drought-driven dearth accrues ticks, raises starvation alerts, and subtracts zero health. The drought still lowers the forage index, but the dearth-specific health channel is dead in that case.
- **Exact fix:** base the dearth health loss on dearth severity (for example `max(droughtSeverity, 1 - bloomMultiplier)`) or add an explicit `dearthSeverity` to `forageIndex` and use it in the health term. Do not key the penalty solely to the bloom multiplier.
- **Positive regression:** on a fixed seed with drought severity at or above `DROUGHT_DEARTH_SEVERITY` and no field seam, a colony past the grace window loses more health than an otherwise identical non-drought colony.
- **Negative regression:** outside dearth, or before the grace window, the dearth health debit is exactly zero.

---

## ENV73-M2 - The apiary water-chore availability gate always passes and no labour hours are charged

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable` at lines 183-192; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#beeChoreBlocked` at lines 65-89 and `#manageBeesWater` at lines 433-440; `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount` at lines 63-101
- **Why:** `beeChoreWorkerAvailable` returns true if any worker is available, then falls through to `return true` even when none is. `beeChoreBlocked` therefore never blocks. The water handler charges only the water-haul cost; the published `BEE_CHORE_HOURS.water = 0.5` is checked but never recorded or paid, and the per-phase chore counter does not post base labour.
- **Exact fix:** return the actual availability result (owner capability or an available worker) instead of the unconditional true. On a successful water action, record the 0.5 chore hour through the existing owner/worker hour path, or post its wage cost, before the water ledger entry.
- **Positive regression:** with no available owner or worker, `manage_bees action=water` is refused with `WORKER_UNAVAILABLE` and no cash or reserve changes.
- **Negative regression:** with a fit owner, the action succeeds, records 0.5 hours, and charges the same water cost as today.

---

## ENV73-L1 - Water haul charges for requested litres even when the tank has less headroom

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater` at lines 441-443, 470 and 516-532
- **Why:** `costCents = colonyWaterHaulCostCents(quantityL)` uses the requested volume, while `newWater = min(maxWaterL, current + quantityL)` stores less when the tank is nearly full. A 300 L request with 250 L already stored charges for 300 L and stores only 50 L.
- **Exact fix:** compute `storedL = min(maxWaterL, current + quantityL) - current` and price `storedL`, or refuse with the remaining capacity when the request exceeds headroom. Report `requestedL`, `storedL` and `costCents` separately.
- **Positive regression:** a request above headroom charges only for the litres actually stored and reports the shortfall.
- **Negative regression:** a request within headroom charges exactly `quantityL * WATER_HAUL_CENTS_PER_L` and stores the full amount.
