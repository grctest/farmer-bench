# Gate 9 — Settled and durable

## Verdict

**Pass (with two idempotency caveats).** Storage spoilage, heating, drying fees/fuel, repairs, isolation, explosion loss/liability, pest bait, prep and structure sales post balanced double-entry ledger rows and reconcile to `finance.cashCents` and NAV. Once-keys protect the high-frequency repeated paths (`dry_batch`, co-storage isolation). Two secondary postings (`cleanStorageStructure`, `recordBinEntry`, explosion) lack a per-day once-key and are called out in findings.

## Settlement mechanics

| Event | Ledger accounts | Once-only / durability | NAV effect | Source (all `source-verified`) |
|---|---|---|---|---|
| Night storage shrink | `losses` debit / `inventory` credit (`postMarketRealizedLoss`) | One posting per Night summing all lot loss; lot quantity/value already reduced so ledger and inventory reconcile | `computeNav` inventory lower; `environmentalQuality` neutral | `market-system.ts#postMarketRealizedLoss` |
| Night heating loss | `losses` debit / `inventory` credit | One aggregated posting per Night; included in `heatingLossCents` | Inventory value lower by realized cents | `market-system.ts` heating block |
| Drying fee | `storage` debit / `cash` credit | `postOnceKeyedLedgerEntry` key `dryerBatchFeeOnceKey(batchId)` | Cash lowers; lot quantity/value lower | `tools/registry/storage.ts#dryBatch`; `ledger.ts#postOnceKeyedLedgerEntry` |
| Drying fuel | `fuel_expense` debit / `cash` credit | `postOnceKeyedLedgerEntry` key `dryerBatchOnceKey(batchId)` | Cash lowers; `dryer.fuelGallonsAvailable` lowers | `tools/registry/storage.ts#dryBatch`, `#withDryerFuelBurned` |
| Aeration fan | `utilities` debit / `cash` credit | No once-key, but each call is bounded by 24 fan-hours/day and persisted `aerationFanHoursOnDay` | Cash lowers; no double gain for a repeat fan run because moisture moves toward the same equilibrium | `drying.ts#aerateGrainLot` |
| Prep bin | `storage` debit / `cash` credit | Same-year idempotent (`alreadyPrepped`, zero cost); owner hours +2 | Cash lowers; prep multiplier 0.6 (or 0.45) | `tools/registry/storage.ts#prepBin` |
| Pest bait | `storage` debit / `cash` credit | No-op (0 cost) when fresh/clean; otherwise one 4,000¢ posting | Cash lowers; population 0, contamination cleared | `storage-logistics.ts#baitStoragePests` |
| Dust cleanup | `storage` debit / `cash` credit | **No once-key**: each call posts 7,500¢ even while a sweep is fresh (F-04) | Cash lowers; 25-point dust credit for 7 d | `infrastructure-assets.ts#cleanStorageStructure` |
| Co-storage isolation | `labor` debit / `cash` credit | `postOnceKeyedLedgerEntry` key `coStorageIsolationOnceKey(lotId, yearIndex, day)` | Cash lowers; mutation clears mate stamps | `tools/registry/storage.ts#moveStorageLot`; `drying.ts#coStorageIsolationOnceKey` |
| Infrastructure repair | `repairs` debit / `cash` credit | `no repair needed` guard prevents double charge at full condition | Cash lowers; condition → 100; NAV recovers asset basis but not lost inventory | `infrastructure-assets.ts#repairInfrastructureAsset` |
| Structure repair | `repairs` debit / `cash` credit (via `applyEffects`) | Requires completed construct work order; bounded 20 pts/call; no second charge if full | Cash lowers; structure basis and NAV recover | `tools/registry/machinery-repair.ts#repair_structure` |
| Explosion loss | `losses` debit / `inventory` credit; 25,000¢ `losses`/`accounts_payable`; 5,000¢ safety incident `professional_fees`/`cash` or payable | **No once-key on the explosion itself**; one call per Night per refusing structure by scheduler | Inventory and structure lower; AP liability; NAV inventory+structures lower | `infrastructure-assets.ts#applyStorageExplosion`; `safety.ts#recordSafetyIncident` |
| Bale/combustion spread | `losses` debit / `accounts_payable` credit 10,000¢ + 5,000¢ incident | One per qualifying Night per structure | Liability carried in AP; structure condition lower | `infrastructure-assets.ts#applyStorageCombustionNight` |
| Structure sale | `cash`/`structures`/`other_income`/`losses` balanced; linked infra asset removed | One atomic mutation; structure must be empty and unencumbered | Cash + NAV remove asset; no double count because linked asset retired | `tools/registry/structures.ts#sell_structure` |
| Refused-lot disposal | `losses` debit / `inventory` credit? via outlet disposal path; `lotDisposalCostCents` | Refused lot pays zero; one disposal cost | Inventory value removed / expense posted; NAV lower | `food-safety.ts#refusedLotDisposal` |

## Durability and replay

- `assertStateInvariants` (via `runTick`) checks ledger cash equals `finance.cashCents`, asset references and bounded collections; storage/explosion mutations that break cash or references are rejected on the tick.
- Snapshot write hashes state/ledger deterministically (`writeSnapshotImpl`), so replaying the same state reproduces the same ledger and NAV; no wall-clock or provider input enters storage math.
- `computeNav` and `forcedLiquidationNav` both read the persisted `inventory[].valueCents`, `structures[].fullResaleValueCents`/`resaleValueCents`, `infrastructureAssetNavValueCents` and environment write-downs; a terminal holding basis and forced 0.5 structure haircut are both computed from the same persisted truth.
- `refusedLotNavHaircutCents` removes 50% (or 100% for `UNSOUND_LOT`) of book value for refused/quarantined lots, so a spoiled lot cannot carry full NAV after a refusal reason is stamped.
- `writeSnapshotImpl` / `parseSnapshotRow` recompute hashes; no non-deterministic id ordering is introduced by the storage code (lot map is stable inventory order).

## Residual idempotency notes

- `recordBinEntry` applies a 10% value + 2% quantity loss on every allowed entry with risk > 60, without a day-lot once-key (F-03).
- `cleanStorageStructure` charges on every call while a sweep is fresh (F-04).
- `applyStorageExplosion` has no per-day once-key; normal schedule calls it once per Night per refusing structure, so replay from the same snapshot is deterministic, but a double scheduler call would double-charge.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | All storage/drying/repair/sale tools; Night settlement/observation |
| Registration / availability predicate | Registry entries; phase and state gates; ledger posting is not caller-priced |
| Handler | `dryBatch`, `moveStorageLot`, `repairInfrastructureAsset`, `cleanStorageStructure`, `applyStorageExplosion`, `sell_structure` |
| Engine mutation | Balanced ledger entries + persisted quantity/value/condition updates in the same state replacement |
| Scheduler / Night caller | `markets` Night loss/grade block; `scheduler` Night explosion/combustion/pests; `computeNav` at scoring |
| Persisted state | `ledger`, `finance.cashCents`, `inventory`, `structures`, `extendedSystems.infrastructure`, `safety` |
| Observation / alert | `STORAGE_EXPLOSION`, `SAFETY_INCIDENT`, `STORAGE_PEST_SPREAD`, `INFRASTRUCTURE_FAILED`, storage slice |
| Recovery action | `repair_infrastructure_asset`, `repair_structure`, `clean_bin`, `bait`, `aerate`, `dry_batch` |
| Buyer / disposal gate | `settledLotPriceCents` and `refusedLotDisposal`; no free lot mint |
| Ledger / NAV settlement | `postLedgerEntry`; `postOnceKeyedLedgerEntry`; `postMarketRealizedLoss`; `computeNav` / `forcedLiquidationNav` |
| Exact source symbol and evidence class | `ledger.ts#postOnceKeyedLedgerEntry`; `market-system.ts#postMarketRealizedLoss`; `infrastructure-assets.ts#applyStorageExplosion`; `source-verified` |

## Gate decision

- Settled and durable: **Pass** for normal tick/completion/snapshot paths; durability and double-entry reconciliation are strong. See the residual once-key findings for repeat-call exposures.
