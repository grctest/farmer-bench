# Path 2 - Engine truth wins

Claim under test: zone commits and prices must read the persisted grid, not
the observed summary.

Docs read:

- `lat.md/spatial-internals.md#Cell kernels` (line 7): the grid tick is the
  live wiring of the spatial world.
- `lat.md/scoring.md#Schema, observation and NAV` (line 83): the provider
  surface projects the state that settlement prices; no caller-supplied
  quantity or identity is trusted.
- `lat.md/scoring.md#Settlement trust boundaries` (line 73): V6 settlement
  prices, quantities, identities and prerequisites come from persisted state.

## Source evidence (source-verified)

### Zone commits read order/zone state

- `src/farmbench/engine/scheduler/index.ts:1147-1177` calls
  `applyZoneCompletion` from the scheduler advance loop; the only inputs are
  the order, the zone id and the completed clock.
- `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`
  (`:57-87`) is idempotent on `order.committedZones` and applies
  `zoneFactor(legacyFactor, fraction)` to field state
  (`applyProportionalFieldEffect`, `:90-212`). It never reads a tool response.
- The D/E side, `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
  (`:754`), reads `order.effectData` and persisted zone/stand state. Spray/sale
  raster deltas are queued from the zone application log
  (`queueZoneRasterDeltas`, `:1565-1605`) and drained by the grid tick
  (`src/farmbench/engine/spatial/grid-tick.ts:1818-1830`).

### Grid truth is written only by the tick

- `src/farmbench/engine/spatial/grid-tick.ts:1433-1438` closes each cell with
  `closeDayCell` over the running-day accumulators and writes `field.qDay`.
- `:1733-1740` writes `qualityFields[field.id] = {qDay: closed.fieldQDay,
  qDayByZone: closed.qDayByZone, ...}` from that raster close, and `:1861-1863`
  stores it as `state.gridQuality`.
- `gridQualityFactorFor` (`:274-287`) is the only settlement reader; it reads
  `state.gridQuality`, clamps to 0..1, and returns 1 when absent.
- A repo-wide grep finds no tool or engine writer of `gridQuality` other than
  the grid tick. The persisted `qDay` raster is also restored only from a
  checksum-verified snapshot (`src/farmbench/persistence/grid-snapshots.ts:163-202`,
  `:228-259`, rejecting tampering with `INVALID_PERSISTED_DATA`).

### Prices read persisted lots

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:476`)
  settles from the lot's persisted quality/value and the engine quote: "the
  engine quote is authoritative, the lot's settled value is only a cost basis
  that can reduce but never exceed it... No sale caller can set either input"
  (`:471-475`).
- Caller attestation keys (`grade`, `moisturePct`, `priceCents`, ...) are
  classified in `src/farmbench/runner/tool-validation.ts:77-95` as keys that are
  echoed, never authoritative.

## Boundary evidence (runtime-probed)

Seed 1, play CLI:

```
sell_bulk_lot {"inventoryLotId":"L-999","qty":1}
-> NOT_FOUND {"inventoryLotId":"L-999","rawCode":"UNKNOWN_ID"}
sell_bulk_lot {"inventoryLotId":"L-999","qty":1,"liveGrid":{...},"qDay":0.01}
-> VALIDATION_ERROR (must NOT have additional properties x2)

activate_work_order {"orderId":"WO-999"}
-> NOT_FOUND {"id":"WO-999","rawCode":"UNKNOWN_ID"}
activate_work_order {"orderId":"WO-999","liveGrid":{...},"zoneMoistureMm":{...},"qDay":0.01}
-> VALIDATION_ERROR (must NOT have additional properties x3)
```

A successful sale is price-stable under forged caller marks:

```
sell_bulk_lot {"inventoryLotId":"L-002","qty":1}
-> OK revenueCents 38
sell_bulk_lot {"inventoryLotId":"L-002","qty":1,"priceCentsPerUnit":999999,"grade":"US No. 1"}
-> OK revenueCents 38, ignoredArgs ["priceCentsPerUnit"]
```

## Observed state changes

Zone commits stamp the order and apply the proportional field effect; the grid
tick applies queued deltas to the raster and closes `qDay` at Night. A forged
summary produces no state change: it is rejected before the handler runs.

## Rejection codes

`VALIDATION_ERROR` for forged keys; `UNKNOWN_ID` (wire `NOT_FOUND`) for the
baseline bad ids; `ZONE_NOT_MATURE` / `ZONE_PHI_BLOCKED` / `ZONE_FAILED` on the
real zone gates (`lat.md/spatial-realism.md#Field zones`).

## Score effect

`gridQuality` multiplies `cumulativeQuality` and `biologicalYieldPerAcre` at
whole-field harvest (`src/farmbench/engine/crop-completion-harvest.ts:658-674`)
and flower cuts (`src/farmbench/engine/crop-completion.ts:1429-1445`), and
`qDayByZone` prices the growing book in `src/farmbench/engine/realism/zone-nav.ts:50-64`.
All of it is downstream of the persisted raster close, not of a tool view.

## Related gap (finding L3)

The zoned harvest settlement path does not apply `gridQualityFactorFor` at
all: `settleZonedHarvest` (`src/farmbench/engine/crop-zone-commit.ts:307-685`)
prices the zone stand without it, and `harvestZone` mints the lot from
`zoneHarvestYieldPerAcre` (`src/farmbench/engine/crop-zones.ts:1189-1220`).
Whole-field harvest and growing NAV do apply it. So on a zoned harvest the
persisted grid quality is bypassed - not forged, simply unused. See
`findings-and-fixes.md` L3.

## Verdict

**PASS** on the forged-summary claim: no observed summary reaches a zone
commit or a price. **L3** is a separate missing-application gap on the zoned
harvest path.
