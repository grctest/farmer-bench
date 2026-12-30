# Stage 2 — Finishing lines

## Objective

Are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life
bands in use, and is there a bouquet/wreath line or is that wiring missing?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe command (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
```

`build_processing_line {kind: "bouquet"}` returned `OK` with
`costCents: 1800000`, matching `PROCESSING_LINES.bouquet.capitalCents`.

`process_value_added_batch` on a 200-bunch (72.5748 kg) `florist_a` lot returned
`OK` with:

- `costCents: 76929` = `72.5748 × 40 min/kg × 25 c/min` labour (72,575 c)
  + `72.5748 × 60 c/kg` energy (4,354 c), using
  `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`.
- `outputKg: 66.768` = `72.5748 × 0.92` yield ratio (published `yieldRatio: 0.92`).
- `sourceUnit: "bunch"`, `outputLotId: VAL-LOT-...`, output `unit: "kg"`.
- `sell_product` paid `priceCentsPerKg: 4200` = `PROCESSING_LINES.bouquet.salePriceCentsPerKg`.

Published flower lines exist and are the live values:

| Line | Shelf life (days) | Yield ratio | Capital (c) | Price (c/kg) |
|---|---|---|---|---|
| `bouquet` | 10 | 0.92 | 1,800,000 | 4,200 |
| `wreath` | 14 | 0.85 | 1,500,000 | 3,600 |
| `dried_flowers` | 365 | 0.35 | 1,200,000 | 5,800 |

No separate flower-specific wiring is missing: `rawInputProductId` maps
`cut_flowers` / `sunflower_flowers` to `flower`, `rawLotQuantityKg` converts
bunches through `flowerBunchesToPounds`, and `processValueAddedBatch` uses
`PROCESSING_LINES[line.kind]` directly.

Caveat: there are no `processed_*` rows in the product catalog
(`src/farmbench/catalog/data/`); `PROCESSING_LINES` is the provisional price
register and the code comment says so. This is documented in
`lat.md/flowers.md` ("value-added lines preserve quality and use engine-derived
prices") and is recorded as a low-severity data note, not a broken line.

Source symbols inspected:

- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (line 61)
- `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (line 211)
- `src/farmbench/engine/value-added-processing.ts#isProcessingLineId` (line 553)
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (line 945)
- `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (line 1299)
- `src/farmbench/engine/labor-system.ts` (`advanceProcessingNight` Night caller, line 565)
- `src/farmbench/tools/registry/value-added-processing.ts#build_processing_line` (line 94)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 (seed 2 identical)
- Outcome: **works** — `PROCESSING_LINES` flower lines are live and drive yield,
  cost, shelf life and sale price.

