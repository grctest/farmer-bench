# 01 — Orientation

**Stage question:** are lot moisture, dockage and defect flags visible in observation before a haul is booked?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## What the design intends

`lat.md/events-markets.md` says quotes are state-derived and can be re-read by
observation, tools and settlement without recomputation drift; `lat.md/compliance-trade.md`
says perception schemas expose the gates settlement enforces. The agent is
supposed to see a lot's quality before booking a haul and a delivery slot.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` publishes two lot views:
  `storage.lots` from `grainStorageView` and `sales.saleableLots` from
  `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts`).
- `sales.saleableLots` is the only view that carries the settlement dockage
  fields — `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`,
  `inspectionRecommended`, `gradeDiscountRate`, `netQuoteCentsPerUnit`,
  `buyerStandingMultiplier` (`observe-views.ts:1790-1815`). `elevatorDockagePreview`
  (`observe-views-slices.ts:742`) is the pre-delivery dockage preview.
- `storage.lots` carries `moisturePct`, `grade`, `wetHoldingHours`,
  `mycotoxinRiskIndex` and `sampleGradeSuspected` (`observe-views-slices.ts`
  grain-storage readout) but not cracked grain, bin mixing, dockage or
  `inspectionRecommended`.
- `quote_elevator_inspection` (`src/farmbench/tools/registry/logistics.ts:2410`)
  is a read-only pre-delivery inspection quote publishing `defectRate`,
  `dockageShare` and `expectedDockageCents`.
- `src/farmbench/tools/input-schema-fallbacks.ts` declares only one
  `settle_elevator` handler key (`enforceDelivery`, line 477); it does not
  provide any additional sale-opportunity / grade / buyer-terms surface.
  Those must come from `buildObservation`'s `sales` slice, which is what the
  budget prunes.

## Runtime probe (seed 1)

A harvested-looking corn lot `L-ZORIENT` (17 % moisture, grade US No. 2,
`crackedGrainPct: 0.12`, `wetHoldingHours: 72`) was added to the default farm's
inventory and `get_observation` was called
(`run/probe-elevator-loop.ts` → `orientation`):

```json
{
  "budgetedSalesKeys": ["assetSales", "elevator", "gradeDiscountLadder", "saleableLots"],
  "budgetedLotIds": ["L-001"],
  "unbudgetedSalesKeys": ["assetSales", "buyerStanding", "buyerTerms", "credentials", "elevator", "gradeDiscountLadder", "saleableLots"],
  "unbudgetedLotIds": ["L-001", "L-002", "L-003", "L-004"],
  "probeInBudgeted": false,
  "probeInUnbudgeted": false,
  "storageLotIds": ["L-001", "L-ZORIENT"],
  "storageCornRow": {
    "lotId": "L-ZORIENT", "moisturePct": 17, "grade": "US No. 2",
    "wetHoldingHours": 72, "mycotoxinRiskIndex": 64.8, "sampleGradeSuspected": true
  },
  "elevatorOpportunity": {
    "id": "settle_elevator", "tool": "settle_elevator", "enablingTool": "haul_load"
  }
}
```

The added corn lot is **not in `sales.saleableLots` at all** — neither in the
budgeted observation nor in the unbudgeted builder. It is only visible in
`storage.lots`, and there only with moisture/grade/heat/mycotoxin — not
cracked grain, bin-mixing spread, dockage or `inspectionRecommended`.

Two separate limits cause this:

1. `SALES_SLICE_LIMIT = 4` (`observe-views-slices.ts:109`) sorts inventory by id
   and slices to four rows **before** the budget. The default farm's four
   non-grain lots (`L-001` diesel, `L-002` layer-ration, `L-003` straw-bedding,
   `L-004` spare-parts) fill all four slots, so any harvested grain lot with a
   later id never appears.
2. `SALES_SLICE_CHAR_BUDGET = 900` (`observe-views-slices.ts:117`) trims even
   those rows to one and prunes `buyerTerms` (275 chars), `buyerStanding`
   (1,279 chars) and `credentials` (2,616 chars). The surviving slice is still
   ~5,000 chars because `elevator` (2,167 chars), `assetSales` and
   `gradeDiscountLadder` are floor / non-pruneable.

## Verdict

**Broken for orientation.** An agent can see a lot's moisture and grade in
`storage.lots`, and can call `quote_elevator_inspection` if it already knows
the lot id, but it cannot see `crackedGrainPct` / `dockagePct` /
`inspectionRecommended` / buyer terms through the normal observation, and the
actual saleable grain lot is dropped from `sales.saleableLots` entirely.

## Fixes

- In `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, filter
  the saleable inventory to grain lots that actually have a settlement quote
  (or sort saleable grain ahead of byproducts) before applying
  `SALES_SLICE_LIMIT`, so a harvested corn lot is never displaced by diesel /
  ration / bedding.
- In `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`, keep a
  single `saleableLots` row for the most valuable / most recent grain lot
  instead of `pop()`ping the tail, and budget the `elevator` slot data
  separately so `buyerTerms` and `buyerStanding` survive the 900-char budget.
- Add `crackedGrainPct`, `binMixingDockagePct`, `dockagePct` and
  `inspectionRecommended` to the `grainStorageView` lot rows so the defect
  flags are visible even when the sales slice is pruned.

