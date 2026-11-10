# 04_missing — Gap audit: weeds, pests, disease & spraying

Companion to `04_weed_pest_disease_spraying.md`. Same method and verdict
scale as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Weed stage ladder.** The `weed` op is dispatchable on any field/crop/stage
  via the generic path with no row-crop or weed-size check; every weeding gives
  a fixed seedbank ×0.65 (`engine/crop-operations.ts:1118-1126`), and
  mechanical control resets pest quality exactly like spray
  (`engine/agronomy.ts:218-234`). Consequences: hoeing broadcast wheat is
  committable and unpunished; weeding giant weeds "works"; there is no spray
  cost-plus-yield-penalty for letting weeds get large (only slow seedbank
  accrual via `advanceWeedSeedbank`, `engine/agronomy.ts:548-560`). The
  ladder's economics are flat.
- **Crop-specific disease timing.** Potato blight pressure/quality is wired
  (`engine/crop-quality.ts:22-68`, `engine/agronomy.ts:582-604`), a Fusarium
  profile exists (`engine/pests.ts:135-148`), and grade/dockage plumbing exists
  (`engine/elevator.ts:248-254`, `settle_elevator`) — but crop-specific
  spray-timing bonuses (head/Fusarium timing, bloom-midday bee-kill yield loss
  beyond the fine) were not verified. Disease skill is partially testable.
- **Under-dosing.** Sub-lethal "train the resistance" dosing has no effect; only
  over-rate above 1.5× burns the crop (`engine/crop-operations.ts:489-548`).
  The "shave the rate to save chemical" mistake is free.

## Missing

- **Mechanical-vs-chemical economics.** No cost/penalty wedge between the
  weeder, the hoe and herbicide means the central B4.2 judgment (cheapest
  effective tool first) cannot be scored — any tool resets the same quality.
- **Nozzle/pressure/boom-height, tank mixes, expired product.** No sprayer
  setup parameters, no incompatibility/precipitate mechanics, no expired-stock
  block. Streaky-coverage and cocktail-clog failures cannot be committed, so
  calibration has nothing to prevent here either (see `09_missing`).
- **REI enforcement on people.** REI/PHI are label cuts with fines, but no
  mechanism stops or punishes sending a worker back in early — the illness +
  WPS-violation twin is a fine without a body.

## Implementation contract (verified gaps only)

Do not reimplement: the full label checker already records `spray_label`, `spray_drift`, `spray_pollinator`, `spray_inversion`, `spray_rainfast`, `spray_temperature`, `spray_annual_rate`, `spray_stage`, `spray_buffer`, `spray_rup`, `spray_plant_back`, and REI/PHI reasons; drift geometry already feeds neighbour complaints through `recordNeighbourComplaint`; `scout_field` already returns a thresholded pest-pressure read.

Build this next, in this order:

1. **Weed-stage economics:** make the weed ladder a priced choice: small weeds = mechanical weeder, medium row-crop weeds = hoe where rows exist, large/control-failure weeds = herbicide plus a yield/cleanup penalty. Reject hoeing non-row crops and oversized-weed mechanical control with explicit codes instead of identical quality resets.
2. **Under-dosing resistance:** add a sub-label-rate efficacy penalty that raises future resistance pressure and forces retreatment; keep over-rate burn where it already exists. Test both directions.
3. **Sprayer setup and tank mixes:** add bounded setup inputs (`nozzleId`, `pressurePsi`, `boomHeightM`, `tankMixIds`, `waterVolumeLPerAc`) to `spray_field`; validate tank-mix compatibility from the product catalog and reject expired stock with an explicit violation. Use the existing drift geometry helpers to turn streaky coverage into per-field efficacy loss.
4. **People safety:** enforce REI at dispatch time: a `start_work_order` or manual entry that binds a worker to a field inside its REI window must be blocked or require supervisor override with logged consent. Record the acknowledgement on the worker/day record and emit a testable illness/WPS event on violation.
5. **Disease timing economics:** connect crop-specific spray timing (Fusarium/head timing, bloom windows, potato blight windows) to grade/dockage and bee-hazard yield outcomes; reuse `harvestQualityOverlay`, elevator settlement, and pollinator penalties instead of inventing a second grading path.
