# Gate 4 - Propagating (oats)

**Verdict: Partial.** Rotation, shared bins, straw and buyer paths propagate; field-to-field disease spread does not.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest, storage, straw sale, successor planting, companion termination. |
| Registration and availability predicate | `TOOL_REGISTRY`; successor planting in `registry-work-order-planting.ts`. |
| Handler | `crop-completion-harvest.ts#applyHarvestFieldChanges`; `crop-quality.ts#refinedRotationQualityFactor`; `market-system.ts` bin pass; `intercropping.ts#terminateIntercrop`. |
| Engine mutation | History row, pathogen/weed pressure, bin mixing, straw lot, cover N. |
| Scheduler/Night caller | `agronomy.ts` :1992; `market-system.ts` Night; `tick.ts#runTick`. |
| Persisted state | `fieldHistory`, soil, bin moistures, lots. |
| Observation/alert | In-season infection alerts; no rotation alert. |
| Recovery action | Rotate to a non-host, clean bins, graze/terminate companion. |
| Buyer/disposal gate | `settledLotPriceCents`; straw income stamp. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (oats -> `sorghum_small_grain`, :1622), `#rotationPathogenPressure` (:1685), `#rotationWeedPressure` (:1715); `field-history.ts#withFieldHistory`; `storage-logistics.ts#binMixingSpoilageShare` (:1239); `intercropping.ts#terminateIntercrop`. |
| Evidence class | source-verified. Runtime not re-probed. |

## Real propagation

- A harvested oats row raises small-grain pathogen pressure for a following
  wheat/barley/sorghum/oats and weed pressure for a same-crop streak.
- Co-stored lots share bin air and pay the mixing share.
- Straw is a real byproduct lot with a once-only income stamp.
- An oats nurse companion terminated into a following crop returns its 20
  kg/ha N credit and leaves residue; it is not a grain lot.

## Missing propagation

`infectionPressure` is field-local; no neighbour caller exists. An
unharvested or terminated oats year leaves no history row, so nothing carries
to the next season.
