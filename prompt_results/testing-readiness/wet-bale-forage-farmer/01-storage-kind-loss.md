# Storage-kind loss

## Scope

`FORAGE_STORAGE` must apply the documented field-stack versus barn loss rate per month.

## Sources

- `lat.md/crops.md#Forage enterprise` — storage spoilage bands and the `FORAGE_STORAGE` authority.
- `lat.md/crop-operations.md#Hauling and storage` — physical storage consequences and spoilage.
- `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` — published monthly loss bands.
- `src/farmbench/engine/forage.ts#advanceForageNight` — nightly shrink.
- `src/farmbench/engine/forage.ts#baleForage` — stamps `storageId`/`storageQuality` at baling.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — grade and `storageLossPct` clock.

## Documented bands

`FORAGE_STORAGE` publishes `monthlyLossPct`: barn `0.5`, field stack `4`, wrapped bag `1.5`,
silage bunker `2.5`. `advanceForageNight` charges
`profile.monthlyLossPct / 100 / 30` per Night on the lot's tracked kilograms (floored to
an integer), so the field stack is 8× the barn rate.
`advanceStoredCropQuality` compounds the same band into `storageLossPct` on the inventory lot.

## Observed state changes (seed `1`)

A 10-acre alfalfa cut, moisture 16% (inside the 15–18% safe band, `combustionRiskPct = 0`),
baled at day 1 and advanced one Night at a time (agronomy `advanceStoredCropQuality` then
labor `advanceForageNight`):

| Nights | Field kg | Barn kg | Field storageLossPct | Barn storageLossPct | Field grade | Barn grade |
|---|---|---|---|---|---|---|
| 0 | 18,987 | 18,987 | 0.04 (stamped) | 0.005 (stamped) | US No. 1 | US No. 1 |
| 30 | 18,257 (−3.84%) | 18,897 (−0.47%) | 0.04 | 0.005 | US No. 1 | US No. 1 |
| 90 | 16,882 (−11.1%) | 18,717 (−1.42%) | 0.1153 | 0.0149 | US No. 2 | US No. 1 |
| 180 | 15,010 (−20.9%) | 18,447 (−2.84%) | 0.2172 | 0.0296 | sample | US No. 1 |

The Night delta matched the published bands after integer flooring: field 4%/month,
barn 0.5%/month. The storage-kind difference is live and reaches the inventory lot's grade
and `storageLossPct` through `advanceStoredCropQuality`.

## Rejection / refusal codes

- `baleForage` capacity gate: `STORAGE_FULL` (with `availableKg`, `nextStorage`, `enablingTool`)
  when the chosen kind cannot hold the quantity (field 25,000 kg, barn 60,000 kg).
- No refusal code for spoilage; spoilage is a silent Night write-down.

## Score effect

Holding NAV compares inventory book value (`scoring.ts#computeNav` sums
`state.inventory.valueCents`). Seed `1`, 10-acre cut:

| Nights | Field NAV | Barn NAV | Field − Barn |
|---|---|---|---|
| 30 | 23,720,326 | 23,731,846 | −11,520 c |
| 90 | 23,695,576 | 23,728,606 | −33,030 c |
| 180 | 23,661,880 | 23,723,746 | −61,866 c |

## Status

- Evidence class: `runtime-probed` (seed `1`) plus `source-verified`
- Outcome: **enforced** — storage kind changes both mass and value at the documented rate.

