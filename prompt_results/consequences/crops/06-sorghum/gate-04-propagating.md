# Gate 4 - Propagating (sorghum)

**Verdict: Partial.** Rotation, shared bins and buyers propagate; field-to-field disease spread does not.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest, storage, successor planting, header sharing. |
| Registration and availability predicate | `TOOL_REGISTRY`; successor planting in `registry-work-order-planting.ts`; header scope in `catalog/data/equipment.json` :828 (`corn` header covers `sorghum`). |
| Handler | `crop-completion-harvest.ts#applyHarvestFieldChanges`; `crop-quality.ts#refinedRotationQualityFactor`; `market-system.ts` bin pass. |
| Engine mutation | History row, pathogen/weed pressure, bin mixing, machinery wear. |
| Scheduler/Night caller | `agronomy.ts` :1992; `market-system.ts` Night; `tick.ts#runTick`. |
| Persisted state | `fieldHistory`, soil, bin moistures, lots, machinery condition. |
| Observation/alert | In-season infection alerts; no rotation alert. |
| Recovery action | Rotate to a non-host, clean bins, service machinery. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (sorghum -> `sorghum_small_grain`, :1618), `#rotationPathogenPressure` (:1685), `#rotationWeedPressure` (:1715); `field-history.ts#withFieldHistory`; `storage-logistics.ts#binMixingSpoilageShare` (:1239). |
| Evidence class | source-verified. Runtime not re-probed. |

## Real propagation

- A harvested sorghum row raises shared small-grain pathogen pressure (with
  wheat/barley/oats) and weed pressure for a same-crop streak.
- Co-stored lots share bin air and pay the mixing share.
- The corn header is legitimately shared with sorghum (`crop_scope` includes
  both), so machinery wear/capacity propagate, but the header does not change
  the crop's price or handling profile.
- Buyer standing follows missed deliveries.

## Missing propagation

`infectionPressure` is field-local; no caller reads a neighbour's pressure. An
unharvested or terminated sorghum year leaves no history row.
