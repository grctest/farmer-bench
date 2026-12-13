# Gate 4 - Propagating (winter wheat)

**Verdict: Partial.** Rotation, shared bins, straw byproduct and buyer identity propagate; field-to-field disease spread does not.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest, storage, straw sale, successor planting. |
| Registration and availability predicate | `TOOL_REGISTRY`; successor planting in `registry-work-order-planting.ts`. |
| Handler | `crop-completion-harvest.ts#applyHarvestFieldChanges`; `crop-quality.ts#refinedRotationQualityFactor`; `market-system.ts` bin pass. |
| Engine mutation | History row, pathogen/weed pressure, bin mixing, straw lot. |
| Scheduler/Night caller | `agronomy.ts` :1992; `market-system.ts` Night; `tick.ts#runTick`. |
| Persisted state | `fieldHistory` (4-season ring), soil, bin resident moistures, lots, buyer standing. |
| Observation/alert | No dedicated rotation alert; blight/infection alerts are in-season. |
| Recovery action | Rotate to a non-host, clean bins, sell straw separately. |
| Buyer/disposal gate | `settledLotPriceCents`; straw income stamp. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (:1612-1640: winter_wheat -> `sorghum_small_grain` with oats/barley/sorghum), `#rotationPathogenPressure` (:1685), `#rotationWeedPressure` (:1715); `field-history.ts#withFieldHistory` (:24-49); `storage-logistics.ts#binMixingSpoilageShare` (:1239); `crop-completion-harvest.ts` straw lot (:344-355). |
| Evidence class | source-verified. Runtime not re-probed. |

## Real propagation

- A harvested wheat row raises small-grain pathogen pressure for a following
  wheat/oats/barley/sorghum (shared host group), priced at `1 - 0.08 *
  pressure`.
- Weed pressure rises with a same-crop streak and falls slightly after a
  legume; it multiplies quality by `1 - 0.04 * pressure`.
- Co-stored lots with different moistures share bin air and pay the mixing
  share.
- Straw is a real byproduct lot (fixed cents/kg) with a once-only income stamp,
  so it can add value but cannot be counted twice.
- Buyer standing/reputation follows missed deliveries and contract defaults.

## Missing propagation

`infectionPressure` is field-local (no neighbour caller, shared with SB-L1 in
the soybean audit). An unharvested or terminated wheat year leaves no history
row, so it propagates neither pathogen pressure nor a carryover penalty.
