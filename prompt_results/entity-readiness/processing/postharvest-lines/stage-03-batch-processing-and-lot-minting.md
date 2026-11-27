# Stage 3 — Batch processing and lot minting (postharvest lines)

Verdict: **partially functional** (PH-01). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Real raw lot | Looks up `state.inventory` by `lotId`; rejects missing/zero lots | `engine/postharvest.ts#processHarvestLot` lines 410–415 |
| Graded yield | `keptKg = round(consumedKg × (1 − trimLossPct))`; integer `keptUnits` via `kgToLotUnit` | lines 455–460 |
| Lot mint | Unique `<lotId>-GRADED[…]` with collision suffix loop; integer quantity | lines 475–505 |
| Caller proof | Handler reads only `lotId`/`lineId`; grade/price/quantity keys are never read | `tools/registry/crop-animal-expansion.ts:104–111` |
| Capitalization | `processedValue` from persisted `lot.valueCents/kg × keptKg × (1+premiumPct)`; cost from `POSTHARVEST_LABOUR_CENTS_PER_MINUTE=30` and profile energy | lines 444–471 |
| PH-01 | Premium part of `processedValue` is not debited to any ledger account | lines 461–471 vs single cost posting 520–529 |
| Capacity | Per-line `processedKg` day-key clamped by `profile.capacityKgPerDay` | lines 425–439, 547–557 |

## Complete trace

- **Tool/schema**: `process_harvest_lot { lotId, lineId }`; no grade, price, quantity or value arguments exist.
- **Reachable**: requires an installed line, a live inventory lot, safe-integer quantity, supported unit (`lotQuantityKg` lines 184–216), positive cash for labour+energy, and remaining daily capacity.
- **Executed → engine mutation**: consumes `consumedUnits` from the raw lot (partial intake leaves the remainder alive), mints a `-GRADED` lot, stamps `gradedAtYearIndex/Day`, `gradedShelfLifeDays`, `gradedSpoiled:false`, and records the processed kg map.
- **Scheduler/Night**: capacity is a synchronous per-day counter; Night aging is stage 4.
- **Persisted state/invariants**: `inventory`, `extendedSystems.postharvest.processedKg`, ledger and cash; `pruneProcessedDays` bounds the map to three keys.
- **Observation/alert**: OK returns `lotId`, `costCents`, `premiumCents`; `get_postharvest_status` lists the graded lot and age.
- **Ledger/NAV settlement**: one `postLedgerEntry` debits `labor`/`utilities` and credits `cash` by cost only (lines 520–529); inventory asset rises by `processedValue` without a balancing entry (PH-01). `computeNav` reads lot values, so NAV reflects the premium while the ledger does not.
- **Evidence limitation**: no runtime probe; the premium imbalance is a source-derived arithmetic finding, not a claimed observed crash.

All functional gates pass except ledger reconciliation (PH-01, High).
