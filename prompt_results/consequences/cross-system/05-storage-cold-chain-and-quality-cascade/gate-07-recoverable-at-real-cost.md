# Gate 7 — Recoverable at real cost

**Gate result: Passes (source-verified), with one broken cure (F-02).** Every recovery
action is priced and bounded; history is retained.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `manage_storage` actions `dry_batch`/`aerate`/`clean_bin`/`bait`/`refuel_dryer`/`protect_clamp`; `process_harvest_lot`; `repair_infrastructure_asset`; `repair_structure`; `dispose_refused_lot`; `dispose_contaminated_eggs`; `dispose_expired_finished_good`; `sell_forage` |
| Registration / availability | `storageToolEntries`, `cropAnimalExpansionToolEntries`, `registry/infrastructure.ts`, `registry/species-husbandry.ts`, `registry/value-added-processing.ts`, `marketsToolEntries` |
| Handler | `registry/storage.ts#dryBatch`/`#aerateStorage`/`#cleanBin`/`#prepBin`; `registry/crop-animal-expansion.ts`; `registry/species-husbandry.ts`; `registry/value-added-processing.ts` |
| Engine mutation | `drying.ts#dryGrainLot`, `#aerateGrainLot`, `#estimateDrying`, `#storageValueCents`; `postharvest.ts#processHarvestLot`, `#disposeExpiredGradedLot`; `food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs`, `#lotDisposalCostCents` |
| Scheduler / Night caller | none for recovery; recovery is a direct tool call. The Night shrink then prices the remaining condition |
| Persisted state | `dryingFeePaidCents`, `heatDamageApplied`, `heatDamageShare`, `lastAerationAir`, `aerationFanHoursOnDay`; dryer fuel (`dryer.fuelGallonsAvailable`); `storageQuality.storageLossPct` (reset only on a real dry); `storageQuality.storedDay` (re-dated on drying); `gradedSpoiled`; lot removal on disposal |
| Observation / alert | `BIN_ENTRY_REQUIRED`, `NO_DRYER_FUEL` (with `enablingAction: 'refuel_dryer'`), `DRYER_BROKEN` (with `repair_infrastructure_asset`), `WET_BAILING_COMBUSTION_RISK` |
| Recovery action | see above; the dryer has a persisted fuel stock and a paid refuel path |
| Buyer / disposal gate | recovered lot is re-graded at `effectiveGradeForLot`; `LOT_DISPOSAL_COST_CENTS`/`LOT_DISPOSAL_CENTS_PER_UNIT`/`LOT_DISPOSAL_MAX_CENTS` |
| Ledger / NAV | `postOnceKeyedLedgerEntry` for dryer fee and fuel; `postLedgerEntry` for aeration `utilities`/`cash`; disposal `losses`/`cash`; `computeNav` |
| Evidence class | `source-verified` |

## Priced recovery mechanisms verified

- **Drying:** `dry_batch` computes `estimateDrying` (moisture shrink, fuel gallons,
  drying hours, cents/bu from the catalog grain-handling profile midpoint). It debits
  `storage`/`cash` for the fee and posts the fuel draw through the persisted dryer. The
  dryer is capacity-limited (`MAX_DRYER_BUSHELS_PER_CALL`), capped by `availableHours`
  (default 10 h), refuses `ALREADY_DRY`, refuses `NO_DRYER_FUEL`, and refuses a
  capacity/unsafe destination. Caller `rateCentsPerBu`/`dryingTempC`/`capacityBuPerHour`
  are echoed as `ignoredArgs`.
- **Heat damage (bounded gain):** over-temperature drying on `dry_bean` applies a clamped
  `heatDamageShare` and a one-time `heatDamageApplied` stamp; a re-dry does not re-dock
  the same lot below the clamp (`clampDryBeanHeatRecovery`).
- **Aeration:** `aerate` resolves air from persisted weather
  (`storageAirForDay({}, weather, clock.phase)`), charges
  `AERATION_FAN_COST_CENTS_PER_HOUR` (120 c/h) via `utilities`/`cash`, is capped at 24
  fan-hours/day and 24 h/call, refuses a serviced-fan/out-of-service-store failure, and
  holds (does not apply) moisture when the air would re-wet.
- **Cleanout / bait:** `clean_bin` pays a priced dust sweep; `prep_bin`/`bait` write a
  fresh prep record that reduces `binPrepSpoilageMultiplier` for subsequent Nights.
- **Post-harvest recovery:** `process_harvest_lot` charges labour (`POSTHARVEST_LABOUR_CENTS_PER_MINUTE`)
  and energy, applies `trimLossPct`, stamps a dated shelf life, and refuses a lot that
  was already graded (`ALREADY_GRADED`) and a pledged lot.
- **Forage:** `sell_forage` recovers value at the catalog price adjusted for RFV and
  `storageQuality.storageLossPct` (clamped 0.95); wet bales are refused.
- **Disposal:** `disposeRefusedLot` and `disposeContaminatedEggs` charge a once-keyed
  `losses`/`cash` cost (floor 2,500 c, up to 50,000 c) and remove the lot;
  `disposeExpiredGradedLot` writes off the value plus `LOT_DISPOSAL_COST_CENTS`.

## Recovery defect

- **F-02 (High):** `disposeContaminatedEggs` is the advertised cure for a contaminated
  egg lot, but a manually collected contaminated lot does not carry the
  `eggContaminationPct` field that the function requires, so the cure returns
  `LOT_NOT_CONTAMINATED`. The lot can still be removed through the generic
  `disposeRefusedLot` (or forced-sale disposal), so it is not unrecoverable, but the
  dedicated paid cure and its `enablingTool` (`dispose_contaminated_eggs`) are broken.
