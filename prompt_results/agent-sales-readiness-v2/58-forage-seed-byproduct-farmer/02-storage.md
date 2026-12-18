# Stage 2 — Storage

Question: are stored hay lots real state that a sale can debit?

## What works

- `FORAGE_STORAGE` is a real band table in `src/farmbench/engine/forage-constants.ts:7`
  (monthly loss per storage kind) with `FORAGE_STORAGE_CAPACITY_KG` at `:17` and a
  type-guard at `:27-31`.
- Live callers exist on every side:
  - spoilage and capacity in `src/farmbench/engine/forage.ts:797` (`FORAGE_STORAGE[lot.storageId]`),
    `:1032` and `:1090-1110` (capacity check and overflow redirect);
  - quality loss in `src/farmbench/engine/crop-quality.ts:1379-1381`;
  - observation bands in `src/farmbench/engine/observe.ts:573`.
- A sale debits the lot: `sell_forage` calls `sellSpotLot` with the lot id and quantity
  (`src/farmbench/tools/registry/markets.ts:869-884`), and the docs record that
  `markets.ts#sellSpotLot` synchronises remaining forage quantity and storage occupancy
  after any sale path (`lat.md/crops.md#Forage enterprise`).
- A full barn refuses a bale and leaves the windrow intact (`forage.ts:1090-1110`), so
  storage is an enforced constraint, not a label.

## Gaps

- Storage bands are advisory in the observation (`observe.ts:573`), while the actual loss
  is applied on the Night pass; an agent cannot see the per-lot loss rate that will be
  charged next, only the band table.
- No finding rises above Low here: the seam is live and enforced.

Evidence: source-verified (`forage-constants.ts`, `forage.ts`, `crop-quality.ts`,
`observe.ts`, `markets.ts`).
