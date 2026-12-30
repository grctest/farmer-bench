# Stage 1 — Orientation

## Objective

Do `buildObservation` and the processing reads expose finishing lines, raw
flower lots, output finished lots, inherited grades, shelf-life dates and the
finished-good sale tool?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe command (seed 1; seed 2 produced the same values):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
```

Observed on the dispatcher `get_observation` after building a bouquet line and
processing a 200-bunch, `florist_a` cut-flower lot:

- `valueAdded.lines` — `kind: "bouquet"`, `capacityKgPerDay: 160`,
  `yieldRatio: 0.92`, `shelfLifeDays: 10`, `salePriceCentsPerKg: 4200`,
  `inputProductId: "flower"`, `inputAliases: ["cut_flowers","sunflower_flowers"]`.
- `valueAdded.batches` — batch `VAL-BATCH-1`, `shelfLifeDays: 10`,
  `daysToExpiry: 10`, `sourceGrade: "florist_a"`, `ageDays: 0`.
- `valueAdded.finishedLots` — lot `VAL-LOT-VAL-bouquet-0-1-1-0-1-1`,
  `productId: "processed_bouquet"`, `quantity: 66.768`, `unit: "kg"`,
  `valueCents: 206929`, `grade: "florist_a"`, `registerPriceCentsPerKg: 4200`,
  `estimatedRevenueCents: 280426`.
- `alerts` (day 6 of the 10-day shelf life) contains
  `value_added:pending_expiry:VAL-BATCH-1` with `enablingTool: "sell_direct"`
  and message "sell through the direct channel before the haircut".
- A separate alert on the same lot (`flower_unit:...:NON_BUSHEL_LOT`) says
  "sell through the flower channel with `sell_product`".
- Raw flower lots are surfaced as ordinary `inventory` lots (observation and
  `get_inventory`), not as a separate flower-lot slice.
- Available tool surface includes `build_processing_line`,
  `process_value_added_batch`, `get_value_added_status`, `sell_product`,
  `sell_direct`, `get_food_safety_status`, `dispose_expired_finished_good`.

Source symbols inspected:

- `src/farmbench/engine/observe.ts#buildObservation` (line 5582)
- `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (line 2640)
- `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (line 2561)
- `src/farmbench/engine/observe-views.ts` finished-good quote branch (line ~1637)
- `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` (line 193)
- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (line 61)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 and seed 2 (identical)
- Outcome: **works, with alert misdirection** — lines, raw lots, finished lots,
  inherited grade, shelf-life countdown and register price are all exposed, but
  the pending-expiry alert points at `sell_direct`, which cannot sell a
  processed flower lot (see [stage 6](stage-6-sale-tool.md) and F-01).

