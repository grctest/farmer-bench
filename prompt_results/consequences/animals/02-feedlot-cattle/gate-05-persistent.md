# Gate 5 — Persistent

**Verdict: Pass.**

No feedlot consequence is silently reset at a tick, phase or year boundary.

| State | Survives tick / phase | Survives year rollover | Symbol | Evidence |
|---|---|---|---|---|
| Health / condition / weight | Yes (`herdSufficiency` clamps, `updateLivestock`) | Yes; no reset in `advanceHerdForTick`; `conditionScore`/`avgWeightKg` persist | `advanceHerdForTick`, `updateLivestock` | `source-verified` |
| Disease + quarantine | Yes, `daysRemaining` decrements; `quarantined: true` | Yes; cleared only when `daysRemaining` reaches 0 or `clearHerdDisease` via `callVetLivestock` | `advanceHerdDisease`, `callVetLivestock` | `source-verified` |
| Treatment withdrawal | Yes, `withdrawalTicksRemaining` from absolute tick | Yes; tick arithmetic is monotonic across 365-day rollover (`clock.ticks`) | `withdrawalTicksRemaining`, `checkLivestockSaleAllowed` | `source-verified` |
| Pen condition / manure | Yes, `manureKg` and `predation.beddingConditionPct` persist | Yes; `advancePredationNight` decay has a floor of 40 | `penConditionBand`, `ammoniaPpmForHerd` | `source-verified` |
| Ration composition | Yes, `feedLot.components` persists per herd | Yes; `lastRationChange*` absolute yearIndex/day survives | `herdDiscipline`, `rationSwitchPenalty` | `source-verified` |
| Test results / lot provenance | `lotWithdrawalProbe` uses lineage source herd id; `livestockResidueTest` seeded by product/day | Yes; provenance stamped on `graded-carcass` lot via `processedLotProvenance` | `livestockResidueTest`, `processedLotProvenance` | `source-verified` |
| Removal history | `movements[]` accumulates sale/death/transfer rows | Yes, append-only | `recordHerdMovementInState` | `source-verified` |
| Herd id high-water | `extendedSystems.herdIdHighWater` | Yes | `allocateHerdId` | `source-verified` |

## Year-boundary checks

- `advanceHerdForTick` increments `daysSinceBirth` (capped) but never zeroes `healthPct`,
  `conditionScore`, `avgWeightKg`, `disease`, `treatments`, `quarantineUntilDay`,
  `manureKg`, `feedLot` or `movements`.
- A new feedlot batch bought onto a retired herd id inherits the retired stamps:
  `migrateRetiredHerdStamps` is called when a retired herd is replaced in
  `buyLivestockFromSales`, so an active quarantine/withdrawal cannot be shed by buying a
  fresh batch.
- Rolling a year does not clear pending receivables or liabilities from the processor
  `scheduled[]` rows; `PROCESSING-MISSED-PICKUP:${item.id}` write-off is once-keyed.
- `processorSlotLedger` and `processorDeliveryUsage` are keyed by year+day, so the ledger
  does not carry a stale slot across the boundary, but the *evidence* of yesterday's
  delivery remains in the journal and movement history.

## Caveat

- Pen condition only persists meaningfully after a `manage_predation` opt-in; the default
  `beddingConditionPct = 90` returns `clean` forever otherwise (F-03).
