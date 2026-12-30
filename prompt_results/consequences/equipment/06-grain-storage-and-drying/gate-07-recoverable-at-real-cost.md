# Gate 7 — Recoverable at real cost

## Verdict

**Partial.** Aerate, re-dry, move/isolate, prep, bait, clean, inspect, repair, refuel and commercial-equivalent dryness recoveries are reachable and charged in integer cents, generally without free restoration. `serviceDryer` / `dryerServiceAdjustedBatch` are not reachable through any tool, so a worn/broken dryer has no paid service path; the recovery set is complete except for that prompt-named seam.

## Recovery matrix

| Action | Public call | Cost / effect | Once-only / bound | Source (all `source-verified`) |
|---|---|---|---|---|
| Prep bin | `manage_storage action=prep_bin structureId` | 2,500¢ `storage` debit + 2 owner hours; sets 0.6 (baited 0.45) multiplier for 180 d in the same year | Same-year idempotent (`alreadyPrepped`, 0 cost); requires empty-ish bin (≤2% capacity) | `tools/registry/storage.ts#prepBin`; `storage-logistics.ts#BIN_PREP_COST_CENTS`, `#BIN_PREP_MULTIPLIER_PREPPED` |
| Bait | `manage_storage action=bait structureId` | 4,000¢ `storage` debit; population 0, fresh 90 d, clears `pestContaminated` | No-op (0 cost) when population 0 and bait fresh; no free reset otherwise | `storage-logistics.ts#baitStoragePests`, `#STORAGE_PEST_BAIT_COST_CENTS` |
| Clean dust | `manage_storage action=clean_bin structureId` | 7,500¢ `storage` debit; stamps sweep, credits 25 dust points for 7 d | No benefit after credit; repeat call still charges (F-04) | `infrastructure-assets.ts#cleanStorageStructure`, `#STORAGE_DUST_CLEANUP_COST_CENTS` |
| Aerate | `manage_storage action=aerate lotId airflowHours` | 120¢/h `utilities` debit; equilibrium moisture movement, air source weather; 24 h/day cap, exchange 0.1/h | Daily fan-hour cap persisted; refuses rewetting air (holds moisture, still charges) | `drying.ts#aerateGrainLot`, `#AERATION_FAN_COST_CENTS_PER_HOUR`, `#AERATION_EXCHANGE_RATE_PER_HOUR` |
| Re-dry | `manage_storage action=dry lotId targetMoisturePct` | Catalog drying fee midpoint (corn 6¢/bu) + fuel at delivered fuel price; dry-matter shrink; clears wet clock when ≤ safe max; resets storage-loss share on real removal | Batch once-keys block duplicate fee/fuel; `ALREADY_DRY` for no-op; accepted ≤ 5,000 bu/call | `tools/registry/storage.ts#dryBatch`; `drying.ts#estimateDrying`, `#dryGrainLot`, `#MAX_DRYER_BUSHELS_PER_CALL` |
| Refuel dryer | `manage_storage action=refuel_dryer amountCents` | Delivered fuel price (`fuelDeliveryCostCents`), tops tank to budget | Only when `state.dryer` exists; fails `NO_DRYER_FUEL` for missing tank | `tools/registry/storage.ts#refuelDryer` |
| Isolate / move | `manage_storage action=move lotId structureId` | 500¢ `labor` debit when mate risk stamps exist (one per lot/year/day); capacity + mixing gates; clears co-storage stamps | `coStorageIsolationOnceKey`; same-day repeat does not recharge; move is free when not isolating | `tools/registry/storage.ts#moveStorageLot`; `drying.ts#CO_STORAGE_ISOLATION_COST_CENTS` |
| Inspect | `inspect_infrastructure_asset assetId` | Free deterministic failure roll; sets last-inspected stamps; may set failed + −15 condition | Requires run seed; cannot re-fail a failed asset (no double penalty) | `infrastructure-assets.ts#inspectInfrastructureAsset` |
| Repair asset | `repair_infrastructure_asset assetId` | `repairCostCents` 71,250¢ (`repairs`/`cash`), condition → 100, failed false | `NO_REPAIR_NEEDED` at full condition; no second charge | `infrastructure-assets.ts#repairInfrastructureAsset`; `tools/registry/infrastructure.ts` |
| Repair structure | `repair_structure structureId` (after loader work order) | Max 20 condition pts per call at `full_condition_basis * gain / 100`; no free restore; clears linked asset failure at 100 | Requires completed `construct_structure` work order + eligible loader; `STRUCTURE_AT_FULL_CONDITION` no-op | `tools/registry/machinery-repair.ts#repair_structure`; `infrastructure-assets.ts#clearLinkedStorageFailure` |
| Flood protection | `protect_flood_assets assetId` | 25,000¢ sandbagging only when no active flood; protection consumed by one qualifying flood night | Per-asset dot; expires by `throughDay` | `infrastructure-assets.ts#protectAssetsFromFlood`, `#SANDBAGGING_COST_CENTS` |
| Dispose refused lot | `dispose_refused_lot` paths from outlets | `lotDisposalCostCents` 2,500¢ floor, 5¢/unit, 50,000¢ cap | Refused lot yields zero payable | `food-safety.ts#refusedLotDisposal`, `#lotDisposalCostCents` |
| Dryer service | `serviceDryer` | 15,000¢ `repairs` debit | **Unreachable** — no tool/action dispatches it (F-01) | `infrastructure-assets.ts#serviceDryer`, `#DRYER_SERVICE_COST_CENTS` |

## Once-only and no-free-restoration checks

- `prepBin`, `baitStoragePests`, `repairInfrastructureAsset`, `serviceDryer` (helper) and `dry_batch` all have explicit no-op or once-key guards.
- `cleanStorageStructure` posts every call (F-04) and `recordBinEntry` posts per allowed high-risk entry (F-03), so those two cost paths lack a same-day guard.
- Repairs restore condition but never restore lost bushels, mycotoxin risk, grade, or explosion-destroyed quantity; `dry_batch` never restores pre-shrink quantity.
- `aerate` and `dry_batch` can lower moisture and avoid further loss, but the accumulated quantity shrink and any `heat_damaged`/`smoke_damaged` grade remain.
- `sell_structure` is only allowed when the structure is empty (`structureInUse`) and cannot exceed recorded cost basis; an empty failed bin cannot be sold for full value while failed, since NAV carries `repairCostCents` write-down.
- `coStorageIsolation` posts without a cash precheck (ledger can go negative); this is a real liability, not a free action.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` (`prep_bin`, `bait`, `clean_bin`, `aerate`, `dry_batch`, `move`, `refuel_dryer`, `set_drying_temp`); `inspect_infrastructure_asset`; `repair_infrastructure_asset`; `repair_structure`; `protect_flood_assets` |
| Registration / availability predicate | `storage.ts#storageToolEntries`; `infrastructure.ts`; `machinery-repair.ts`; phase M/A/E; active domains |
| Handler | `prepBin`, `baitStoragePests`, `cleanBin`, `aerateStorage`, `dryBatch`, `moveStorageLot`, `refuelDryer`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `repair_structure` |
| Engine mutation | Cost posting + bounded effect in the same call; once-keys for dry batches/isolation |
| Scheduler / Night caller | Night recovery effect: `air` equilibrium expiry, inspection due; no auto-repair |
| Persisted state | Prep/sweep/bait stamps, condition, failed=false, fuel, moisture, storageQuality, ledger |
| Observation / alert | `get_storage_status`, `get_bin_safety_status`, `get_infrastructure_status`, `get_structure_status` |
| Recovery action | All listed in matrix; `serviceDryer` unreachable (F-01) |
| Buyer / disposal gate | Recovery raises grade/removes refusal; disposal remains for zero-payable lots |
| Ledger / NAV settlement | `storage`, `utilities`, `repairs`, `labor`, `fuel_expense` debits → `cash`; NAV recovers condition only |
| Exact source symbol and evidence class | `storage.ts#prepBin`, `#cleanBin`, `#moveStorageLot`; `drying.ts#aerateGrainLot`; `infrastructure-assets.ts#serviceDryer` (uncalled); `source-verified` |

## Gate decision

- Recoverable at real cost: **Partial** — all named recovery paths except dryer service exist and are charged; F-01 blocks the dryer service path and F-04 is a repeat-charge defect.
