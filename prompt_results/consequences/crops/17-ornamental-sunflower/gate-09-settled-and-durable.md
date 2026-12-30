# Gate 9 — Settled and durable

Gate question: do hive, seed, labour, cooler energy, lot removal, cash, receivables and NAV post
once and survive snapshots, replay and year rollover?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `sell_direct`; `settle_florist_demand`; `harvest_field`; `build_structure`; `manage_storage action=hold_flowers`; `sell_product` |
| Registration / availability predicate | per-tool phase gates; `settle_florist_demand` once key; `flowerCutPostingKey` per field/cut; cooler operating once key |
| Handler | `settleFloristDemand`, `applyFlowerHarvestCompletion`, `postFlowerCutLabour`, `postFlowerCoolerOperatingCost`, `disposeFlowerLot`, `postLedgerEntry` (`ledger.ts`) |
| Engine mutation | `ledger.postings`, `finance.cashCents`, `inventory` quantity removal, `extendedSystems.flowerDemand.settlements`, `extendedSystems.flowerCutLabour.postings`, `harvestSummaries` |
| Scheduler / Night caller | `market-system.ts:572` cooler cost nightly; `labor-system.ts:566` flower notices; replay-safe `recordNightNotice` |
| Persisted state | postings with `onceKey`; settlement row `key`; cut labour `key`; lot removal; `flowerDemandRolloverSnapshot` |
| Observation / alert | `FLOWER_SETTLEMENT`; budget `revenuePostingIds` link to ledger; refusal codes |
| Recovery action | retries are refused on same key; `disposeFlowerLot` for cull |
| Buyer / disposal gate | settlement and direct channel both check cooling + persisted grade; no double-sale |
| Ledger / NAV settlement | `postLedgerEntry`; cash debit / `crop_sales` credit (sale); `labor`/`cash` (cut labour); `utilities`/`storage`/`cash` (cooler); `losses`/`cash` (disposal); `finance.cashCents = accountBalanceCents(ledger,'cash')`; NAV recomputed from ledger/inventory |
| Exact source symbols | `settleFloristDemand` (`flower-enterprise.ts:478`), `postLedgerEntry` (`ledger.ts`), `postFlowerCutLabour` (`labor.ts:249`), `flowerCutPostingKey` (`labor.ts:220`), `postFlowerCoolerOperatingCost` (`infrastructure-assets.ts:835`), `flowerCoolerOperatingOnceKey` (`:828`), `flowerDemandRolloverSnapshot` (`flower-enterprise.ts:780`), `disposeFlowerLot` (`:695`), `scoreFarmRun` (`scoring.ts`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Once-only / durability proof

| Posting | Guard | Replay/duplicate result |
|---|---|---|
| Florist sale | `settleFloristDemand` onceKey `${yearIndex}:${cropId}:${day}` | repeat call → `ALREADY_SETTLED`, no second posting |
| Direct channel sale | `directSales` day-scoped counter; lot quantity consumed; channel daily cap | repeat request cannot exceed cap; sold quantity no longer in inventory |
| Cut labour | `flowerCutPostingKey(crop, year, cut, field[:zone])`; `flowerCutLabourPosting` lookup | duplicate cut completion sees existing posting; counter/readiness blocks a second settlement |
| Cooler energy/handling | `flowerCoolerOperatingOnceKey(structure, clock)`; ledger checks `posting.onceKey` | one posting per structure per day; nightly replay no-op |
| Cooler build | duplicate-kind refusal; one construction posting | build→sale cannot mint (recorded sale basis capped at cost) |
| Cull disposal | quantity removed from lot via `consumeInventoryQuantity`; missing lot → `NO_SUCH_LOT` | no second charge |
| Harvest summary | `upsertHarvestSummary` per field/crop/year | repeat cut aggregates rather than appending a second row |
| Year rollover | `flowerDemand.settlements` keyed by `yearIndex`; `flowerCutCycleForYear` normalises by persisted `cycleStartYearIndex`; `flowerDemandRolloverSnapshot` pins counters | old-year settlement not reused; new-year headroom seeded independently |

## Gaps / caveats

- **F-07**: an annual flower stand can be kept and re-cut in year 2, so the "once" cut accounting over
  730 days is per crop-year, not per planting/stand life.
- **F-08**: a `florist_direct` sale does not create a `flowerDemand.settlements` row, so the seeded
  demand ledger never reconciles with channel cash.
- **F-09**: partial settlement rewrites leftover grade to cull (still one posting, but inventory
  value loses grade).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — ledger once-only guards and replay are sound, but F-07 carries
  cut counting across stand life and F-08 keeps the direct channel outside the demand ledger.
