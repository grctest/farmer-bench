# Orientation

## Scope

Do `buildObservation` and compliance tools expose spray intervals, wet-held lots and residue status before a sale?

## What the docs promise

- `lat.md/compliance-trade.md` ("Food safety") says residue tests, withdrawal periods and lot traceability gate animal and crop sales, and that evidence is persisted rather than inferred.
- `lat.md/crops.md` ("Yield and harvest") says harvest grade/moisture come from `harvestGrade`, `drydownMoisture` and `harvestToInventory`, and that `spotQuoteForLot` is the single pre-sale quote chain.
- `lat.md/catalog-domains.md` says the canonical grade table is one identity-checked object, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`.

## What the source exposes

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) is the main read. Its sales slice is built by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574), which publishes `SaleableLotObservation` rows with `grade`, `gradeDiscountRate`, `phiViolated`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours` and `traceable`.
- That slice takes `saleable = [...state.inventory].filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` (`observe-views.ts:1597-1602`) with `SALES_SLICE_LIMIT = 4` (`src/farmbench/engine/observe-views-slices.ts:109`).
- `get_inventory` (`src/farmbench/tools/registry/observe.ts:478`) returns raw lots including `grade` and `harvestReport.phiViolated` (it is not capped at four).
- `get_storage_status` (`src/farmbench/tools/registry/observability.ts:247`) returns per-lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected` and `status` (`wet_limit_exceeded` when over the holding limit).
- `get_food_safety_status` (`src/farmbench/tools/registry/w3-read-tools.ts:404`) is scoped to `residueTestRequired` lots, so it never lists grain lots.
- Spray intervals are published by `get_crop_protection_label` (`src/farmbench/tools/registry/w3-read-tools.ts:225`) from `CROP_PROTECTION_LABELS` (`src/farmbench/engine/application-constraints.ts`), including `phiDays` per product.

## Runtime probe (seed 1) — `runtime-probed`

After a synthetic-but-engine-shaped harvest of a 40-acre corn field (mature stand, day 250, `herbicide-broadleaf` sprayed day 249), `get_observation` was called on a session whose inventory held the 4 opening lots plus the new `L-WO-ORIENT-HARVEST`:

```text
harvested lot: { id: "L-WO-ORIENT-HARVEST", grade: "sample", phi: true, qty: 7200 }
OBS saleable:  [{"lotId":"L-001","cropId":"diesel","grade":null,"phi":false,"myco":null}]
```

The harvested, PHI-downgraded lot is absent from `sales.saleableLots` because the four opening lots sort before it (`L-001`..`L-004`) and the slice is capped at 4.

The same session's other reads did expose the state:

- `get_inventory` listed `L-WO-ORIENT-HARVEST` with `grade: "sample"` and `harvestReport.phiViolated: true`.
- `get_storage_status` with a wet lot `A-WET-STORE` (20% moisture, 48h held, 25 °C) returned `{ "mycotoxinRiskIndex": 86.4, "sampleGradeSuspected": true, "status": "wet_limit_exceeded", "wetHoldingLimitHours": 24 }`.
- Top-level `storage.structures[].riskSummary` reported `{ heating: false, sampleGradeSuspected: true, wetHolding: true }`.

## Verdict for this stage

**Partially exposed.**

- Works: spray intervals are available via `get_crop_protection_label`; wet-held risk and sample-grade suspicion are available via `get_storage_status` and the structure `riskSummary`; `get_inventory` carries `grade` and the persisted `phiViolated` flag.
- Broken / misleading: the primary `get_observation.sales.saleableLots` view silently truncates to four lots sorted by id, hiding freshly harvested / downgraded lots once the farm holds more than four inventory lots. There is no `saleableLotCount` or "truncated" flag telling the agent a lot was hidden.

## Suggested fix

- Remove the `slice(0, SALES_SLICE_LIMIT)` cap on `saleableLots` or rank by risk and recent harvest instead of id, and publish `saleableLotCount` plus `saleableLotsTruncated` so an agent knows to call `get_inventory`.
- Until then, document in `lat.md/compliance-trade.md` that `get_storage_status` and `get_inventory` are the lossless reads for lot-level PHI/mycotoxin state.
