# Findings and fixes — output-feeds enterprise farmer (current source)

Severity: MEDIUM = reconciliation/robustness gap; LOW = framing/doc mismatch.
No HIGH finding remains on the mint-once path.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | `consumeInventoryQuantity` throws instead of a typed tool code | source-verified |
| 2 | LOW | Field-to-energy "input consumed once" framing mismatch | source-verified + committed-artifact |

## MEDIUM-1 — Over-consumption throws
`storage-logistics.ts#consumeInventoryQuantity:481-512` throws `RangeError` at 487-497 on
missing lot, bad quantity or quantity above balance. Tool handlers must pre-guard or the
agent sees `HARNESS_ERROR`.
**Fix:** add `tryConsumeInventoryQuantity` returning
`{ok:false, code:'INSUFFICIENT_QUANTITY'}` and migrate sale/digestate/value-added handlers.

## LOW-1 — Energy framing
`diversified-enterprises.ts#convertFieldToEnergy:559` is a field conversion (`energyUse`
seam, capital/liability postings, NAV structure), not inventory consumption; no phantom
lot is created. `lat.md/enterprise-economics.md#Final energy settlement guards` marks
`creditStandalonePowerSurplus` advisory-only.
**Fix:** correct the prompt/doc phrasing; no source change needed unless a true
harvest-lot→energy sink tool is wanted.

## Now fixed (removed from active findings)
- **HIGH — double-mint from one source lineage:** guard is now unconditional
  (`value-added-processing.ts:592-597`); seed-1 engine probe of a second pass returned
  `DUPLICATE_BATCH`. *source-verified + runtime-probed.*
- **MEDIUM — processing lineage not in Observation:** `Observation.lineage` and
  `observationLineage` now exist (`observe.ts:1721,1747,2337,2386,2543`). *source-verified.*

## Non-findings (verified working)
- `processHarvestLot` rejects zero raw quantity and mints collision-checked positive graded lots.
- `applyDigestate` consumes a real digestate lot once (`diversified-enterprises.ts:1144`).
- Full consumption removes the lot — no zero-quantity residue (`storage-logistics.ts:499-501`).
- All four cited tool handlers are registered and routed (source-verified).
