# Gate 9 — Settled and durable (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Settlement is once-keyed and the
harvest summary reconciles, but NAV durability is weakened by the culled remainder keeping its
premium book value (F7) and by the flower cooler being counted twice (F8); the rollover
snapshot helper is not called (F13).

## Trace tuple

- **Public tool/action and schema.** `harvest_field` (three cuts), `settle_florist_demand`,
  `sell_direct`, `manage_storage action=hold_flowers`, `end_day`.
- **Registration/availability predicate.** Core tools, `M/A/E`.
- **Handler.** `registry-work-order-harvest.ts`, `diversification.ts` (136.6),
  `market-channels.ts`, `storage.ts` (25).
- **Engine mutation.** Bunch lot mint; cut labour posting/ledger line; florist cash posting;
  direct-sale cash posting; disposal losses posting; harvest summary upsert.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` (completion and settlement),
  `labor-system.ts:534` (notices), `market-system.ts:551` (cooler operating cost).
- **Persisted state.** `flowerCutLabour.postings` (key `crop:year:cut[:scope]`),
  `flowerDemand.settlements` (key `year:crop:day`), ledger postings, `harvestSummaries`,
  inventory lots, structures/assets.
- **Observation/alert.** `FLOWER_SETTLEMENT` notice keyed by the settlement key; budget
  revenue posting ids; harvest summary readout via `manage_harvest status`.
- **Recovery action.** Not applicable after settlement; replay is refused with `ALREADY_SETTLED`
  or `NO_SUCH_LOT`.
- **Buyer/disposal gate.** Florist/cull channels and paid disposal.
- **Ledger/NAV settlement.** `postLedgerEntry`; `computeNav` from `rawNavSums`.
- **Exact source symbols.** `flower-enterprise.ts#settleFloristDemand` (470-671),
  `#disposeFlowerLot` (680-745), `#flowerDemandRolloverSnapshot` (765);
  `harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`;
  `crop-zones.ts#assertFlowerCutRolloverReplay` (1137);
  `scoring.ts#rawNavSums` (770-796), `#computeNav`.
- **Evidence class.** source-verified; committed-artifact (`tests/unit/engine/enh-flower-cut-settlement.test.ts`,
  `tests/unit/engine/enh-flower-cost-stack.test.ts`, `tests/flower-demand.test.ts`).

## Once-key inventory (source-derived)

| Effect | Key / guard | Duplicate result |
|---|---|---|
| Cut labour | `flowerCutPostingKey(cropId, yearIndex, cut, scope)` | existing posting returned, no second charge |
| Florist settlement | `${yearIndex}:${cropId}:${day}` | `ALREADY_SETTLED`, state unchanged |
| Direct channel sale | `marketSalePaths.directSales[channel:crop:unit]` + daily capacity | `CAPACITY_EXCEEDED` |
| Disposal | lot removal in `consumeInventoryQuantity` | `NO_SUCH_LOT`, no second charge |
| Harvest summary | `fieldId:cropId:yearIndex` upsert | aggregates, no duplicate row |
| Cooler operating cost | `flower-cooler-operating:<id>:<year>:<day>` onceKey | skipped on replay |
| Cooler build | duplicate structure/asset id | `RangeError`/`DUPLICATE_STRUCTURE` |

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes — labour once |
| Bunch lot | Yes | Yes | Partial | Yes | Yes | Yes | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes | Yes | Yes | Yes — once key |

## Durability notes

- `harvestSummaries` are keyed `fieldId:cropId:yearIndex`, aggregate repeat cuts, reconcile
  `netCents = revenueCents − costCents`, keep four years, and are asserted by
  `assertStateInvariants`; a December cut still reads after rollover.
- Demand settlements are plain retained state. `flowerDemandRolloverSnapshot` returns a
  replay-stable view but has no caller, so it does not itself preserve anything (F13).
- `assertFlowerCutRolloverReplay` pins the zoned day-365/730 reset shape (counter, plan, cull
  settlement key). The whole-field path has no equivalent explicit pin; it relies on the
  terminal work-order status and the `FL-${order.id}` lot id.
