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
- Re-verified: `src/farmbench/engine/bees.ts:440-445` (unconditional `+1` below the mite gate) then `:1236-1252` (dearth debit up to 0.25, water debit 0.5) (source-verified).

---

## ENV73-M1 - Dearth health loss is zero whenever the bloom multiplier is 1, including a drought-only dearth

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/bees.ts` at lines 1165-1196 and 1236-1246; `src/farmbench/engine/apiary-quality.ts#forageIndex` at lines 398-448
- **Why:** `forageDearth` is true when in nectar season and either `droughtSeverity >= 0.6` or the field bloom multiplier is at the floor (`src/farmbench/engine/bees.ts:1192-1196`). But the health debit is `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`. With no apiary field seam, `bloomMultiplier` stays `1`, so a drought-driven dearth accrues ticks, raises starvation alerts, and subtracts zero health. The drought still lowers the forage index, but the dearth-specific health channel is dead in that case.
- **Exact fix:** base the dearth health loss on dearth severity (for example `max(droughtSeverity, 1 - bloomMultiplier)`) or add an explicit `dearthSeverity` to `forageIndex` and use it in the health term. Do not key the penalty solely to the bloom multiplier.
- **Positive regression:** on a fixed seed with drought severity at or above `DROUGHT_DEARTH_SEVERITY` and no field seam, a colony past the grace window loses more health than an otherwise identical non-drought colony.
- **Negative regression:** outside dearth, or before the grace window, the dearth health debit is exactly zero.
- Re-verified: `forageDearth` at `src/farmbench/engine/bees.ts:1192-1196` (`DROUGHT_DEARTH_SEVERITY = 0.6` at `:80`), zero-bloom-seam `bloomMultiplier = 1` at `:1166-1191`, debit at `:1236-1246` (`FORAGE_DEARTH_HEALTH_PER_TICK = 0.25` in `apiary-gates.ts:28`) (source-verified).

---

## ENV73-M2 - The apiary water-chore availability gate always passes and no labour hours are charged

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable` at lines 183-192; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#beeChoreBlocked` at lines 65-89 and `#manageBeesWater` at lines 433-440; `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount` at lines 63-101
- **Why:** `beeChoreWorkerAvailable` returns true if any worker is available, then falls through to `return true` even when none is. `beeChoreBlocked` therefore never blocks. The water handler charges only the water-haul cost; the published `BEE_CHORE_HOURS.water = 0.5` is checked but never recorded or paid, and the per-phase chore counter does not post base labour.
- **Exact fix:** return the actual availability result (owner capability or an available worker) instead of the unconditional true. On a successful water action, record the 0.5 chore hour through the existing owner/worker hour path, or post its wage cost, before the water ledger entry.
- **Positive regression:** with no available owner or worker, `manage_bees action=water` is refused with `WORKER_UNAVAILABLE` and no cash or reserve changes.
- **Negative regression:** with a fit owner, the action succeeds, records 0.5 hours, and charges the same water cost as today.
- Re-verified: `beeChoreWorkerAvailable` still ends with `return true` (`src/farmbench/engine/labor-system.ts:183-192`); `beeChoreBlocked` therefore returns `undefined` (`registry-livestock-bees-actions.ts:65-89`); the water handler checks the gate at `:439-440` and posts only the haul cost; `withApiaryChoreCount` records a phase counter/overtime, not the 0.5 base chore hour (`registry-livestock-bees.ts:63-105`) (source-verified).

---

## ENV73-L1 - Water haul charges for requested litres even when the tank has less headroom

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater` at lines 441-443, 470 and 516-532
- **Why:** `costCents = colonyWaterHaulCostCents(quantityL)` uses the requested volume, while `newWater = min(maxWaterL, current + quantityL)` stores less when the tank is nearly full. A 300 L request with 250 L already stored charges for 300 L and stores only 50 L.
- **Exact fix:** compute `storedL = min(maxWaterL, current + quantityL) - current` and price `storedL`, or refuse with the remaining capacity when the request exceeds headroom. Report `requestedL`, `storedL` and `costCents` separately.
- **Positive regression:** a request above headroom charges only for the litres actually stored and reports the shortfall.
- **Negative regression:** a request within headroom charges exactly `quantityL * WATER_HAUL_CENTS_PER_L` and stores the full amount.
- Re-verified: `costCents = colonyWaterHaulCostCents(quantityL)` at `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:470`, `newWater = Math.min(maxWaterL, (colony.colony.waterL ?? 0) + quantityL)` at `:516`, costing capped at 300 L in `bees.ts:150-154` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 - The implicit 4 L reserve is applied on draw/observation but not on refill

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/bees.ts#consumeColonyWater` (`:119-129`), `#colonyWaterObservation` (`:132-141`), `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater` (`:516`)
- **Why:** A colony whose `waterL` has never been recorded is treated as holding `COLONY_WATER_DEFAULT_L` (4 L) by both the per-tick draw and the observation, but the refill handler starts from `waterL ?? 0`. The displayed reserve and the storage arithmetic therefore disagree: hauling 300 L into an unrecorded colony stores 300 L, silently discarding the 4 L that the agent was shown and that `consumeColonyWater` would have drained. It also means the first refill is charged for litres that are not actually added to the implied reserve.
- **Exact fix:** use one accessor for the reserve in all three paths, e.g. `colonyWaterReserveL(colony) = colony.waterL ?? COLONY_WATER_DEFAULT_L`, and compute `newWater = min(maxWaterL, reserve + storedL)`; persist `waterL` on establishment so the implicit default is only a legacy-read fallback.
- **Positive regression:** on a colony with unset `waterL`, observation, draw and a 10 L haul agree: 4 L shown, 4 L drawn from, 14 L after the haul.
- **Negative regression:** on a colony with an explicit 100 L reserve, a 10 L haul still stores exactly 10 L and charges 20 cents.

## Enhancement pass summary

- `ENV73-H1` - Confirmed (High). Re-derived at `bees.ts:440-445`, `:1236-1252`.
- `ENV73-M1` - Confirmed (Medium). Re-derived at `bees.ts:1166-1196`, `:1236-1246`.
- `ENV73-M2` - Confirmed (Medium). Re-derived at `labor-system.ts:183-192`, `registry-livestock-bees-actions.ts:65-89`, `:439-440`.
- `ENV73-L1` - Confirmed (Low). Re-derived at `registry-livestock-bees-actions.ts:470`, `:516`.
- `NEW-01` - New (Low): implicit default reserve inconsistent between draw/observation and refill.
- Proposed fixes: `ENV73-H1`, `ENV73-M1`, `ENV73-M2`, `ENV73-L1` and `NEW-01` fixes are valid as written; `ENV73-H1` should be coordinated with the shared `updateColony` caller set (all apiary paths use it), and no fix collides with another assigned report in this batch.
- Runtime: not re-probed (no dispatcher probe authorized).
- Counts: **4 confirmed, 0 corrected, 0 invalidated, 1 new**.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| ENV73-H1 | High | OPEN | `src/farmbench/engine/bees.ts:440-445` still applies the unconditional `+1` recovery before the water/dearth debits at `:1236-1252`; no register fix. |
| ENV73-M1 | Medium | OPEN | `src/farmbench/engine/bees.ts:1192-1196` still flags drought dearth while `:1236-1246` debits only `(1 - bloomMultiplier)`, which is 1 without a field seam (`:1166-1191`); no register fix. |
| ENV73-M2 | Medium | OPEN | `src/farmbench/engine/labor-system.ts:183-192` still falls through to `return true`, contradicting `lat.md/livestock.md:41`, and no chore hours post at `registry-livestock-bees-actions.ts:433-440`; no register fix. |
| ENV73-L1 | Low | OPEN | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:470` still prices requested litres while `:516` caps stored litres; no register fix. |
| NEW-01 | Low | OPEN | Refill still starts from `waterL ?? 0` (`registry-livestock-bees-actions.ts:516`) while draw/observation use the 4 L default (`bees.ts:120`, `:136`); no register fix. |
<!-- closure-pass:end -->
