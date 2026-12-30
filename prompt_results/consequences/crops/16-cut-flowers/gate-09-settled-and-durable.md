# Gate 9 — Settled and durable

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `harvest_field`, `hold_flowers`, `settle_florist_demand`, `sell_direct`, `disposeFlowerLot`, `end_phase` |
| Registration / availability predicate | All in the merged registry; `settle_florist_demand` refuses a second settlement on the same `${year}:${crop}:${day}` key |
| Handler | `applyFlowerHarvestCompletion`, `crop-zone-commit.ts` harvest branch, `settleFloristDemand`, `disposeFlowerLot` |
| Engine mutation | Lot creation with integer bunch quantity; `valueCents`; `flowerDemand.settlements[]`; ledger postings; `harvestSummaries` upsert |
| Scheduler / Night caller | `postFlowerCoolerOperatingCost`; `advanceStoredCropQuality`; `advanceFlowerEnterpriseNight` |
| Persisted state | `ledger.postings[]` (with `onceKey` where used), `finance.cashCents = accountBalanceCents(ledger,'cash')`, `inventory[]`, `extendedSystems.flowerDemand`, `harvestSummaries[]` |
| Observation / alert | `FLOWER_SETTLEMENT` notice keyed `${yearIndex}:${cropId}:${day}` |
| Recovery action | `disposeFlowerLot` (single costed exit) |
| Buyer / disposal gate | `settle_florist_demand` (`ALREADY_SETTLED`, `CAPACITY_EXCEEDED`, `QUALITY_REFUSED`); `sell_direct` (channel capacity, unit, grade) |
| Ledger / NAV settlement | `postLedgerEntry` balanced debit/credit pairs; cash re-derived from the ledger; `computeNav` reads inventory `valueCents` + cash − liabilities |
| Exact source symbol | `postLedgerEntry` (`ledger.ts`), `accountBalanceCents`, `settleFloristDemand`, `disposeFlowerLot`, `advanceFlowerEnterpriseNight` |
| Evidence class | `source-verified` |

## Settlement invariants checked in source

1. **Double-cut completion.** `flowerCutPostingKey(cropId, yearIndex, cut, scope)`
   dedupes the cut labour posting; `flowerHarvestReady` re-checks the counter at
   completion, so a repeated completion of the same order is outside the cycle or
   a duplicate id. `withFieldHistoryOncePerCropYear` writes the history row once.
2. **Duplicate demand settlement.** The `onceKey = ${yearIndex}:${cropId}:${day}`
   rejects a second call (`ALREADY_SETTLED`) before any inventory or ledger
   mutation.
3. **Cooler re-entry.** `holdFlowers` with the same `structureId` skips the
   capacity check (`alreadyHeld`), does not re-add to `heldBunches` and does not
   create a second `storedYearIndex` (only sets it when undefined).
4. **Reflection replay.** `lastFlowerDecayOrdinal` prevents a second decay for the
   same ordinal; `flowerCoolerOperatingOnceKey` prevents a second daily cost
   posting; `recordNightNotice` updates by id instead of appending.
5. **Year rollover.** `flowerDemand.settlements` is keyed by `yearIndex` and is
   never pruned; `flowerDemandRolloverSnapshot` pins the counters and keys.
6. **Round-trip cash.** Every flower sale/disposal posts a balanced entry and
   recomputes `finance.cashCents` from the ledger; no path adjusts cash directly.

## Settlement gaps

- **Nutrient export omitted on the zoned path (F-02)** — the zone soil N/P/K
  debit is never posted, so the "exactly once" export ledger is zero.
- **Ordinary flower lots are never cleared from the cooler**
  (`flowerCoolerLoadBunches` sums every lot stamped to the structure): after a
  sale removes a lot the load falls, which is correct, but a partially sold lot
  keeps its `storageStructureId` and its culled remainder keeps occupying bunch
  capacity until disposed (F-11 interacts).
