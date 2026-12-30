# Stage 5 — Varroa carryover

## Scope

Mite pressure entering winter; does it compound overwinter losses, and can the agent act on it through the public tool surface?

## Design intent

- `lat.md/livestock.md#Apiary` — Varroa loads drive health debit above a shared threshold, treatment suppresses growth inside a 42-day window, and mite load feeds the winter-loss curve.
- `lat.md/livestock.md#Apiary#Shared apiary gates` — treatment windows, withdrawal and the treatment guard are published rather than hidden.

## Source trace (source-verified)

- `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` = `0.5`.
- `src/farmbench/engine/bees.ts`:
  - `MITE_HEALTH_DEBIT_PER_TICK = 0.5`, `MITE_SEASONAL_GAIN = 26`;
  - `updateColony` grows `miteLevel` by `daily_mite_growth * varroaGrowthFactor * 26 / 4`; above the 0.5 gate it loses 0.5 health/tick, at or below it recovers +1 health/tick;
  - `varroaGrowthFactor` combines `varroaTreatmentGrowthFactor` (0 inside the 42-day window, 1 after) with `varroaSeasonFactor`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`:
  - requires a `mite-treatment` lot (800c unit);
  - rejects when a treatment or honey withdrawal is active;
  - **rejects with `LABEL_VIOLATION` when `colony.honeyKg > 0` unless `force: true`**;
  - applies immediate knockdown `1 - 0.83`, later cumulative `1 - 0.92` at 42 days, and sets `honeyWithdrawalUntilTick = now + (42 + 14) * 4`.
- `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction` adds `0.25 * miteShare` to the winter loss; `MITE_HEALTH_DEBIT_THRESHOLD` is read by both the tick and the `get_apiary_quality` advisory.
- `src/farmbench/engine/bees.ts#deriveWinterRisk` flags mites above `WINTER_RISK_MITE_THRESHOLD = 0.25`.

## Runtime probe (fixed seed `1`)

One colony, winter feed supplied, treatment timing varied:

| Treatment day | d210 | d260 | d300 | d365 |
|---|---|---|---|---|
| none | h=100 mite=0.46 | h=0 mite=0.76 | h=0 mite=0.92 | h=0 mite=1.00 |
| day 210 | h=100 mite=0.08 | h=100 mite=0.05 | h=100 mite=0.07 | h=100 mite=0.08 |
| day 300 | h=100 mite=0.46 | h=0 mite=0.76 | h=1 mite=0.16 | h=100 mite=0.08 |

Untreated colonies collapse to health 0 by day 260 and reach mite 1.0; a timely treatment (day 210) holds health at 100 through winter; even a late day-300 treatment recovers health to 100 by day 365. Mite pressure therefore compounds into winter loss exactly as intended.

## What works

- Seasonal mite growth, damage gating and health recovery are live.
- Treatment efficacy, the 42-day window and the 56-day withdrawal are real state mutations.
- Mite load is used in `winterLossFraction`, so an untreated colony carries a higher winter loss probability.
- `get_bee_treatment_guard` reports the live supers/condemnation/withdrawal state.

## What is broken or missing

1. **Residual honey blocks a non-forced treatment (High).**
   `harvestApiaryHoney` floors the sold quantity to whole pounds:
   `quantityLb = Math.floor(harvestableKg * 2.2046...)`. In the probe, a harvest at day 200 evening cleared the hive from 4.74 kg to 0.21 kg; after the night tick it was 0.22 kg. The next `manage_bees action=treat` returned:

   ```text
   LABEL_VIOLATION
   reason: "remove or harvest honey supers before treatment"
   ```

   There is no tool action to remove the remaining supers/empty them, so a player who wants a legal pre-winter treatment must either (a) harvest again and still leave a remainder, or (b) use `force: true`. `force: true` zeroes colony honey, sets `chemicalResidueViolation = true`, and that flag blocks **all** `honey_extracted` sales farm-wide through `apiarySaleBlocked`/`honeyResidueViolationActive` until `clear_honey_residue` passes a re-sample. For a honey-focused farm this is a real dead end in the normal workflow.
   *Fix (two options):* in `registry-apiary-harvest.ts#harvestApiaryHoney`, either harvest the exact remainder (`quantityLb` need not be floored to an integer) or set `colony.honeyKg` to 0 when `unharvestedKg` is below a small published tolerance; alternatively, add a `manage_bees action=remove_supers` that clears supers without forcing a condemned treatment.

2. **Forced treatment poisons every honey lot (Medium, by design but under-signposted).**
   Because `honeyResidueViolationActive` is farm-wide, a forced treatment on one hive blocks sale of clean lots harvested earlier from other hives (the same-day probe showed a previously harvested 25 lb lot becoming unsellable after a later forced treatment). That is defensible food-safety policy, but the treatment guard does not state that the block is farm-wide, and `get_bee_treatment_guard` only reports the colony's local supers state.
   *Fix:* have `get_bee_treatment_guard` report `farmWideResidueBlock: true` and an `enablingTool: 'clear_honey_residue'` when a residue flag exists, so the agent can sequence sales before treatment.

3. **`deriveWinterRisk` ignores the queenless winter penalty (Low).**
   Already noted in Stage 1: mite load raises the band, but a queenless colony's +0.15 winter loss is invisible to the risk band.

## Stage verdict

**Live and compounding.** Varroa pressure genuinely raises winter loss and kills colony health if untreated, and treatment timing restores it. The practical treatment flow is blocked by the residual-honey/harvest rounding combination.

## Evidence

- `source-verified`: `bees.ts#updateColony`, `#deriveWinterRisk`, `MITE_HEALTH_DEBIT_THRESHOLD`; `apiary-quality.ts#varroaSeasonFactor`, `#varroaTreatmentGrowthFactor`; `registry-livestock-bees-actions.ts#manageBeesTreat`; `food-safety.ts#apiarySaleBlocked`, `#honeyResidueViolationActive`.
- `runtime-probed`: seed `1`; treatment timing table and harvest residual probe.
- `unit-test`: `tests/unit/engine/apiary-varroa-treatment.test.ts`, `tests/unit/engine/bees-w7-environmental.test.ts`.
