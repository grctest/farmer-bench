# 01 — Orientation: do market reads expose buyer basis, freight and occupancy before a sale?

## Verdict

**Partial.** The shared elevator's occupancy and the freight rate are exposed in `get_observation`, and a dedicated read tool (`get_elevator_matrix`) exposes the full per-buyer ranking (basis, premium, freight, queue, remaining capacity). The default observation does **not** expose per-buyer basis, premium or net-revenue ranking; an agent must know to call `get_elevator_matrix`.

- Evidence class: `runtime-probed` (`run/probe-matrix.out.json`) for the observation shape and matrix payload; `source-verified` for the underlying slice builder.

## What is exposed

`get_observation` (`src/farmbench/engine/observe.ts#buildObservation`, slice built by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, line 1574) returns a `sales` object with four keys:

- `saleableLots` — per-lot grade, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`.
- `gradeDiscountLadder`
- `assetSales`
- `elevator` — shared receiving slots (`Slot-0-001` …), `capacityUnits`, `bookedUnits`, per-owner `bookedUnits`, `queueWaitHours`, `operatingHoursPerDay`, `deliverySlots`, `handlingCentsPerBu`, `freightCentsPerKm`, `queueCostCentsPerHour`, `enablingTool: get_elevator_slots`.

Probe (`probe-matrix.out.json`):

```json
"observation": {
  "salesKeys": ["saleableLots", "gradeDiscountLadder", "assetSales", "elevator"],
  "hasBuyerTerms": false,
  "hasFreight": true,
  "hasOccupancy": true
}
```

`hasBuyerTerms` is false: there is no per-buyer basis, premium, net-revenue or remaining-capacity field in the default observation. `hasFreight` is true only as a scalar cents/km rate, not a per-buyer transport cost.

## What the ranking tool exposes

`get_elevator_matrix` (`order 54.25`, `readOnly: true`, `src/farmbench/tools/registry/logistics.ts:849`) is live and reachable through the dispatcher (`code: 'OK'`). It returns `destinations[]` with `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu`, plus `receivingDestinations` and `ticketLines`.

Probe (`probe-matrix.out.json`, 1,000 bu corn at 14% moisture, day 200):

```json
"ordering": {
  "rankedBuyerId": "coop_contract",
  "marketQuoteCentsPerBu": 460,
  "sortedByNet": true,
  "destinations": [
    {"buyerId": "coop_contract", "netRevenueCents": 467446, "premiumCentsPerBu": 9,
     "basisCentsPerBu": 0, "transportCostCents": 1554, "queueWaitHours": 0},
    {"buyerId": "spot_elevator", "netRevenueCents": 453340, "premiumCentsPerBu": 0,
     "basisCentsPerBu": 0, "transportCostCents": 6660, "queueWaitHours": 0}
  ]
}
```

## What is missing for an AI agent

- The default observation never surfaces the ranked alternatives or per-buyer terms. An agent that only calls `get_observation` sees one elevator meter and cannot tell that `coop_contract` nets 14,106c more than `spot_elevator`.
- Occupancy exposed in `observation.sales.elevator` is the shared elevator only; `remainingReceivingBu` (`logistics.ts:160`) subtracts the NPC queue only for the shared keys, so non-elevator buyers' occupancy is not visible there at all.
- There is no engine regional basis in the catalog: `deriveBuyerTerms` (`logistics.ts:405`) derives basis only as `(counterpartyStanding[channel] − 70) × 2`, which is absent at opening → basis is 0 for every buyer.

## Fix

- Add a compact `buyerRanking` slice to `buildSalesObservationSlices` when a saleable grain lot exists: top buyer, its `netRevenueCents`, `basisCentsPerBu`/`premiumCentsPerBu`, `remainingCapacityBu`, and `enablingTool: 'get_elevator_matrix'`.
- Surface the per-buyer `remainingReceivingBu` in `observation.sales.elevator` rather than only the shared slots.
- Add a catalog-backed basis quote per elevator buyer (or document that basis is standing-only) so the "engine basis" the docs describe actually exists.
