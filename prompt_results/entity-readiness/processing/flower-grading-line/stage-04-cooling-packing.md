# Stage 4 — Cooling and packing quality preservation

## Question

Do the cool and pack steps use persisted temperature/RH and packaging state, preserve or
improve shelf life, degrade a warm/skipped cool through a live nightly caller, never lift a
cull to grade a, and post packaging costs from source truth?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Cooler structure | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (`:399`) / `#FLOWER_COOLER_CAPITAL_CENTS = 400_000` (`:397`) | source-verified | 2,400 bunches, 3.5 °C, 92.5 % RH; built via `build_structure` (`kind: 'flower_cooler'`) |
| Hold action | `manage_storage action=hold_flowers` (`tools/registry/storage.ts#holdFlowers` `:1871`) | source-verified | writes cooler `holdingTempC`/`holdingRhPct` and `storageStructureId`; refuses `NON_ORNAMENTAL_LOT`, `COOLING_REQUIRED`, `COOLER_FULL` |
| Cooling gate at sale | `flowerLotCoolingGate` (`infrastructure-assets.ts:517`) | source-verified | a flower lot must be held in a serviceable cooler to sell (`COOLING_REQUIRED`) |
| Night temperature/RH read | `crop-quality.ts#advanceStoredCropQuality` (`:1319`) | source-verified | reads linked cooler temp/RH; no cooler → `NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55` |
| Warm decay | `flower-quality.ts#advanceFlowerQuality` (`:276`) | source-verified | `decayPerDay = (1 + tempPenalty + humidityPenalty) × spoilageFactor`; grade steps at 65/35 % vase life or 25/45 % damage, cull at 0 vase life or 75 % damage |
| Night caller | `src/farmbench/engine/agronomy.ts:2401` (`completedClock.phase === 'night'`) | source-verified | runs `advanceStoredCropQuality` every Night on held lots |
| Pack stage on the bench | `POSTHARVEST_LINES.flower_grading` | source-verified | **no pack stage** — no `packed` flag, no packaging cost (FG-07) |
| Pack on value-added | `processValueAddedBatch(..., packaged)` (`:945`) | source-verified | optional boolean → +7 days shelf life, `PACKAGING_COST_CENTS_PER_KG = 3`; only for `processed_*` lines (bouquet, wreath, dried) |
| Cull uplift guard | `processHarvestLot` grade copy | source-verified | bench never changes the grade, so pack/cool cannot lift cull → grade a; but the bench accepts cull at all (FG-02) |
| Graded shelf life vs cooler | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` | source-verified | flat 7 days, not scaled by cooler; and the same lot still runs vase-life decay (FG-04) |
| Holding conditions | `flowerCooler` observation (`observe.ts:5554`) | source-verified | reports capacity/held/remaining/temp/RH/spoilage factor |

## Trace

- A correct cold run stores the cooler setpoints on the lot and the vase-life decay then
  reads them nightly, preserving grade longer than a warm hold.
- A warm/skipped cool leaves `storageStructureId` unset (or linked to a failed cooler), so
  `advanceStoredCropQuality` applies the 24 °C / 55 % RH penalty and the grade slides toward
  cull; the sale gate also blocks an unheld flower lot.
- The bench itself has no cool or pack step — those remain separate seams (`hold_flowers` and
  the value-added `packaged` flag), and the graded lot's 7-day shelf life is temperature-blind.

## Status

- **Outcome: partially functional** — cooling is real and nightly decay is live, but the
  line has no cool/pack stage of its own (FG-07), and the graded shelf life ignores the cooler
  and double-counts with vase life (FG-04).
- Evidence class: `source-verified` only; runtime unprobed.

