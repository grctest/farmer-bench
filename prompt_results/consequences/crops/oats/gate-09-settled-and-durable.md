# Gate 9 — Settled and durable (oats)

**Gate requirement:** seed bushels, N, fuel, drying, inventory, straw,
receivables, liabilities and NAV post once and survive replay/year rollover.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `end_day`, `get_nav_breakdown` |
| Registration and availability predicate | As Gate 1; NAV read phase `*` `[source-verified]` |
| Handler | Scheduler seed settlement; crop completion; storage settlement; scoring fold `[source-verified]` |
| Engine mutation | Ledger postings, inventory lots, work-order terminal stamps, harvest summaries `[source-verified]` |
| Scheduler/Night caller | `runScheduler` (seed), `applyCropWorkOrderCompletion` (harvest), `createMarketSystem` Night (storage/drying), finance Night (obligations) `[source-verified]` |
| Persisted state | Ledger + `finance.cashCents`, inventory, `dryingBatches`, `harvestSummaries`, obligations `[source-verified]` |
| Observation/alert | `get_nav_breakdown`, balance sheet reads (Gate 6) |
| Recovery action | Not applicable |
| Buyer/disposal gate | Sale consumes the lot once `[source-verified]` |
| Ledger/NAV settlement | See below |
| Evidence class | source-verified (no replay executed) |

## Once-only evidence

- **Seed.** The expense is posted only when a queued plant order first binds,
  and the order is stamped `seedSettled: true` in the same pass. Seed
  consumption is also recorded in
  `extendedSystems.inputMarketSeedConsumption.workOrderIds`, and a second
  consume returns `ALREADY_CONSUMED`
  `[source-verified: src/farmbench/engine/scheduler/index.ts:1440-1504;
  src/farmbench/engine/input-market.ts:1489-1548]`.
- **Harvest.** One grain lot `L-<order.id>` and at most one straw lot
  `L-<order.id>-STRAW` per completed order; the stand is cleared, so a second
  harvest of the same stand is impossible
  `[source-verified: src/farmbench/engine/crop-completion-harvest.ts:1407-1408,
  :574-585, :1635-1666]`.
- **Harvest summary.** Keyed `fieldId:cropId:yearIndex`; a replay by the same
  order returns the series unchanged, and a different completion aggregates
  instead of appending a duplicate
  `[source-verified: lat.md/crops.md:68;
  src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary]`.
- **Drying.** Fuel and the commercial fee post behind `dryerBatchOnceKey`;
  `assertDryingBatchState` rejects duplicate batch ids on restore
  `[source-verified: lat.md/persistence.md:33;
  src/farmbench/engine/drying.ts#recordFinishedDryingBatch]`.
- **Ledger integrity.** The invariant hub requires `finance.cashCents` to equal
  the ledger cash balance and term loans to match, so a double post or dropped
  post fails the tick rather than silently skewing NAV
  `[source-verified: lat.md/invariants.md:15;
  src/farmbench/engine/state/invariants.ts#assertStateInvariants]`.
- **NAV once.** A harvested field has no standing stand, so grain enters NAV as
  inventory once; growing-crop value and inventory cannot count the same crop.
  Straw is a separate inventory lot. Receivables and obligations are separate
  NAV buckets
  `[source-verified: lat.md/scoring.md:13, :29-43;
  src/farmbench/engine/scoring.ts#computeNav, #computeDetailedNav]`.

## Oats-specific arithmetic

- Seed bushels: for a 40-acre field at 2.5 bu/ac, 100 bu. At the `seed-oats`
  catalog price of 45 ¢/bu the inventory debit is 4,500 ¢; without seed
  inventory the provisional cost is
  `90 × 400 × 40 × 1.0 × 0.10 = 144,000 ¢`
  `[committed-artifact: src/farmbench/catalog/data/products/seed.json#seed-oats;
  source-verified: src/farmbench/engine/crop-valuation.ts:21-38]`. The two
  values differ by 32×, so which seed source is used changes cash materially.
  This is a catalog-pricing observation, not a proven bug.
- Straw: `straw_yielding` mints `recoveredStrawKg × 12 ¢/kg` of inventory
  value at harvest `[source-verified:
  src/farmbench/engine/crop-completion-harvest.ts:574-585;
  src/farmbench/engine/crop-operations.ts:123-124]`.

## Durability

Ledger, inventory, obligations and summaries are persisted state verified by
content hash on read; day-365 rollover only advances the clock. Replay from a
snapshot recomputes the same deterministic state
`[source-verified: lat.md/persistence.md:7-9, :23-31;
src/farmbench/engine/clock.ts:99-131]`. This is a structural proof only: no
replay was executed in this audit.

## Verdict

**Pass (source-derived).** The once-only guards exist at every posting seam
audited for oats, and NAV counts each asset bucket once. Replay and
year-boundary durability were not executed.
