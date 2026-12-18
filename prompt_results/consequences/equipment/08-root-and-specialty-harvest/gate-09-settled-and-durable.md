# Gate 9 - Settled and durable

Scope: lot creation/removal, cull, fees, fuel, repair, cash, receivables,
liabilities and NAV must post exactly once under dual hooks/replay and survive
the year boundary.

## Once-only authorities

| Settlement | Guard | Source symbol |
|---|---|---|
| Harvest summary row | key `fieldId:cropId:yearIndex`; same order returns unchanged, other order aggregates | `upsertHarvestSummary` (`harvest-summary.ts`) |
| Flower cut labour | `flowerCutPostingKey(cropId, yearIndex, cut, scope)` | `postFlowerCutLabour` (`labor.ts:269-276`) |
| Machine repair | `repairCompletionKey(machineId, tick, gain)` + `lastRepairKey` | `machinery.ts:2553-2595` |
| Fire cash loss | `machine-fire-loss:<fireEventId>` | `settleMachineFireLoss` (`machinery-system.ts:1777-1790`) |
| Fire cleanup | `machineFireCleanupOnceKey(fireEventId)` | `settleMachineFireCleanup` (`emergency-response.ts:844-868`) |
| Spill cleanup | `spill-cleanup:<machineId>:<onsetTick>` | `settleMachineSpills` (`machinery-system.ts:2099-2124`) |
| Cooler build | duplicate structure/asset id refused before posting | `buildFlowerCoolerStructure` (`infrastructure-assets.ts:584-591`) |
| Clamp protection | already-protected refused; one ledger posting | `storage.ts:315-375` |
| Flower disposal | once-keyed integer-cent loss | `disposeFlowerLot` (`flower-enterprise.ts:680`) |
| Florist settlement | `${yearIndex}:${cropId}:${day}` key | `settleFloristDemand` (`flower-enterprise.ts:496-500`) |
| Root storage shrink | single writer: agronomy Night; market Night explicitly skips root weight units | `agronomy.ts:2194-2201`, `market-system.ts:602-611` |
| Auction listing/settlement | listing status + engine fees; failed reserve leaves cash untouched | `machinery-auction.ts` |

## Dual-hook / replay

- Whole-field harvest settles once through the scheduler completion hook; zoned
  D/E orders settle per zone at `ZONE_COMPLETE` and the legacy whole-field call
  is skipped when `deGated && deZoned` (`scheduler/index.ts:2644-2678`).
- A completion settlement fault is caught and recorded as
  `settlementFailedReason` plus one deduplicated `CROP_SETTLEMENT_FAILED`
  notice instead of an illegal complete->failed transition
  (`scheduler/index.ts:2697-2704`).
- Harvest lot identity is deterministic (`L-<orderId>`, `FL-<orderId>`), and
  the stand is cleared/reset in the same settlement, so replaying from a
  pre-completion snapshot reproduces the same lot rather than minting a second.
- Repair, fire, spill and clamp postings check the journal before cash or
  condition writes (`hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`,
  `ledger.ts`), so a retry across hooks cannot double-post.
- NAV reads the same persisted resale/grade through `computeNav` and
  `forcedLiquidationNav` (`scoring.ts`), with the forced basis applying the
  published haircuts (machinery 0.75, inventory 0.85, structures 0.5).

## Year boundary

Ledger postings, machine records, lot grade/storage quality and settlements are
plain farm state and are never rebuilt from scratch at rollover. `POST-`
sequence ids are monotonic and survive replay (`ledger.ts`), and harvest
summaries keep four years. No reset of receivables, payables or machine debt was
found in the root/specialty paths.

## Gate verdict

**Passes.** Every cash-moving root/specialty settlement I traced has a persisted
once key or a structural single-writer guard, and the root shrink has exactly
one Night writer. This is a source-derived conclusion; no replay was executed
(see `verification.md`).
