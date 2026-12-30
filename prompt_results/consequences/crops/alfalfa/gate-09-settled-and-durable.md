# Gate 9 — Settled and durable

**Verdict: Functional (source-verified).**

Every alfalfa settlement path uses one ledger posting per order or lot id
(`postLedgerEntry`, `pay`, `sellSpotLot`), stores the result in persisted state,
and survives replay and year rollover. No duplicate completion hook, reflection
retry or replay was found that can double-post seed, cutting, baling, freight,
sale, receivable or NAV.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `plant_field`, `manage_forage`, `harvest_field`, `sell_forage`, `terminate_crop` |
| Registration / availability predicate | phase `M/A/E` (harvest `*`), no state predicate |
| Handler | `applyCropWorkOrderCompletion`; `applyForageWorkOrderCompletion` (`beginForageCut` + `baleForage`); `sell_forage` |
| Engine mutation | ledger entries; cash balance via `accountBalanceCents(ledger, 'cash')`; inventory quantity/value |
| Scheduler / Night caller | `completeWorkOrder` (returns unchanged when already `complete`); `advanceForageNight` |
| Persisted state | `ledger`, `finance.cashCents`, `inventory`, `extendedSystems.forage.lots`, `notices` |
| Observation / alert | postings in `buildObservation`; NAV in `computeNav` |
| Recovery action | n/a |
| Buyer / disposal gate | `sell_forage`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | balanced double entry; `computeNav` includes hay at book value and `perennialStandValueCents` |
| Exact source symbol | `postLedgerEntry` (`engine/ledger.ts`), `pay` (`engine/forage.ts`), `sellSpotLot` (`engine/market-sale-paths.ts`), `completeWorkOrder` (`engine/scheduler/work-orders.ts:1558`), `computeNav` (`engine/scoring.ts`) |
| Evidence class | source-verified |

## Settlement events and posting keys

| Event | Posting | Idempotency guard |
|---|---|---|
| Seeding | seed cost + fuel/labour via work-order settlement | `order.id` effect application; `completeWorkOrder` no-op on complete |
| Mow | work-order fuel/labour | same order-id guard |
| Baling | `pay(... 'storage')` for storage cost; inventory created once | work-order completion once; lot id from monotonic `lotSequence` |
| Night spoilage | `losses` debit / `inventory` credit | lot `quantityKg` decremented; `advanceForageNight` once per night |
| Night combustion | `losses` / `inventory`; `FORAGE_COMBUSTION` notice | unique notice id keyed by year/day/lot; `combustionRiskPct` unchanged after depletion |
| Unsafe forage disposal | shared waste duty | `chargeUnsafeForageDisposalOnce` with `unsafe_forage_disposal:<lotId>:<yearIndex>` stamp |
| Forage sale | `sellSpotLot` credits `crop_sales`/`cash` once | inventory quantity moved; `incomePostedStamp` where applicable |
| Termination | work-order settlement; soil N credit (non-cash) | `coverTerminationEligible`; `withFieldHistoryOncePerCropYear` |

## Replay and rollover assertions (source-derived)

- `completeWorkOrder` returns the order unchanged when `status === 'complete'`,
  so a duplicate scheduler completion cannot re-apply `beginForageCut` or
  `baleForage`.
- `advanceForageNight` reads the persisted lot quantity each night and decrements
  it, so the same night replayed from the same state yields the same result.
- `sell_forage` reduces `inventory[].quantity`; a second sale of the same kg is
  refused with `INVENTORY_SHORT`.
- Rollover does not clear `ledger`, `inventory`, `extendedSystems.forage` or
  `cropStand`; `perennialStandValueCents` declines by remaining life each year.
- `assertStateInvariants` (`engine/state/invariants.ts`) runs from the tick and
  checks inventory/ledger reconciliation.

## Gaps

- None found in the settlement durability path itself. The gaps are in
  behaviour (F-01–F-21), not double-posting.
