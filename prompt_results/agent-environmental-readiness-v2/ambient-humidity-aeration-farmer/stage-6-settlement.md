# Stage 6 — Settlement (ambient-humidity aeration farmer)

## Design intent

`lat.md/marketing-channels.md#Elevator and freight` and `lat.md/scoring.md#NAV and outcomes` require final moisture and quality to reach delivered bushels, revenue and NAV rather than remain cosmetic lot fields.

## Exposed / reachable / functional — wired and working (mostly)

- Both mutation paths write lot-level state that sale settles from: `dryGrainLot` reduces quantity by dry-matter shrink and reprices `valueCents` (`drying.ts:351-366`); `aerateGrainLot` writes new moisture/grade/quantity/value with a grade-retention ratio (`drying.ts:928-967`); hot drying writes a `heat_damaged` grade and reduced value (`storage.ts:459-469`).
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109-184`) uses the lot's own value per unit as the authoritative settled price, capped/floored by the grade-adjusted market quote; grade is read from the lot (`market-sale-paths.ts:112-115`, `:164-184`). Thus moisture/grade changes do reach sale revenue.
- Mycotoxin dockage is live: `mycotoxinRiskIndex` (`drying.ts:539-559`) is consumed at sale/logistics gates with a configured grain-temperature readout, and `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` forces `sample` grade (`grainStorageRiskReadout`, `drying.ts:647-701`; `GRADE_DISCOUNTS.sample = 0.15`, `market-sale-paths.ts:36`).
- NAV includes inventory lots directly: `collectRawSums` sums `lot.valueCents` (`src/farmbench/engine/scoring.ts:376-379`), so any repricing of an aerated/dried lot also moves book NAV even before sale.

## Broken / missing for an AI agent

- `storageValueCents` is dead (stage 5), so shrink/damage/storage cost are not settled through the dedicated valuation model; settlement relies on the lot's carried `valueCents`.
- The heat-damaged sale haircut uses the generic default (stage 5), weakening the price signal.
- Mycotoxin risk at sale uses a fixed grain temperature (`grainStorageRiskReadout` default 25 °C, `drying.ts:656`) rather than the persisted `grainTemperatureC` from aeration metadata (`storage-logistics.ts:48`), so a cool-aerated lot is priced as if warm unless a tool supplies the override (Low).
- `buildObservation` surfaces moisture in inventory slices (stage 1) but not the settled-value delta of a drying/aeration decision, so the agent cannot directly see the revenue consequence of a moisture action before selling.

## How to fix

Route heat damage and storage cost through `storageValueCents` at settlement; use the persisted lot `grainTemperatureC` at the sale gates; add a `settledValueDelta` readout to `get_storage_status` comparing current lot value with the un-aerated/un-dried counterfactual.
