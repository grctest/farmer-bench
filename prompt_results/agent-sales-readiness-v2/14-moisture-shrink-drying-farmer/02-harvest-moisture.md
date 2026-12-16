# Stage 2 — Harvest moisture

**Question:** trace `drydownMoisture` from field conditions into the lot and check
whether the agent can observe it.

## What the source shows

- `src/farmbench/engine/harvest.ts#drydownMoisture(initial, days, rate=0.5)`
  subtracts `days * rate`, floors at `min(8, initial)` and rounds to 0.1.
- The calibrated field model is
  `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`, which uses
  field weather/drydown (`harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
  `#moistureCoupledHarvestLossPct`, the VPD path and `CALIBRATED_DRYDOWN`) to
  settle the harvested lot's moisture and coupled loss.
- The lot carries `moisturePct`, readable via `get_inventory`,
  `get_storage_status` and the sale preview.
- `drydownMoisture`'s consumers are the preview helper and storage readouts; it
  is not the settlement model.

## Verdict

**Works with a naming trap (F2, Low).** The agent can observe settled moisture,
but two similarly named helpers exist: the simple published `drydownMoisture` and
the calibrated `estimateHarvestMoisture`. Only the latter drives settlement.

## Evidence

Source-verified: `engine/harvest.ts#drydownMoisture`,
`engine/crop-completion.ts#estimateHarvestMoisture`.
