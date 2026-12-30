# Gate 5 — Persistent

## Verdict

**Pass.** Persisted clocks, stamps, damage, grades, failed flags, liabilities and ledger rows survive phase, tick, snapshot and crop-year boundaries without silent reset. The only deliberate year-boundary reset is the `binPrepStampMatchesYear` prep multiplier becoming unprepped; the stamp itself is retained. Evidence class `source-verified`.

## Phase and tick persistence

| State | Persisted location | Phase/tick behaviour | Source (all `source-verified`) |
|---|---|---|---|
| Wet-holding clock | `inventory[].wetHoldingHours`, `wetHoldingLimitHours` | `advanceWetHoldingClocks` adds each phase window (6/5/4/9 h) and preserves the clock until drying/aeration clears it at/under profile safe moisture (`clearWetClockIfDry`). Never reset at day or year. | `market-system.ts`; `storage-logistics.ts#advanceWetHoldingClocks`; `drying.ts#clearWetClockIfDry` |
| Moisture / grade / value / quantity | `inventory[]` | Night shrink writes reduced quantity/value/grade/storageLossPct; `ageStoredGrainGradesNight` writes `lastMarketGradeAgeOrdinal` to prevent same-tick double ageing; `dry_batch`/`aerate` update in place. | `market-system.ts`; `crop-quality.ts#grainGradeAfterStorageDays`; `tools/registry/storage.ts#dryBatch` |
| Prep stamp + bait | `structures[].lastBinPrepYearIndex/Day`, `binBaited`, `pestPopulation`, `lastPestBait*` | `prepBin` refuses a second same-year prep; `binPrepSpoilageMultiplier` reads freshness; `baitStoragePests` stamps once per fresh window. | `storage.ts#prepBin`; `storage-logistics.ts#binPrepSpoilageMultiplier`, `#baitStoragePests` |
| Inspection + failure | `extendedSystems.infrastructure.assets[].lastInspected*`, `failed*`, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex` | `advanceInfrastructureNight` rolls failures after due day; failure notice at most once per asset per year; repair clears failed and condition to 100. | `infrastructure-assets.ts#advanceInfrastructureNight`, `#repairInfrastructureAsset`, `#clearLinkedStorageFailure` |
| Structure condition / storm / flood | `structures[].condition`, `resaleValueCents`, `stormDamagePct`, `lastStormDamageDay`, `cause`, `floodProtected*` | Storm/flood damage persists; flood protection expires via day absolute comparison; repair reduces stormDamagePct proportionally. | `infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure`; `machinery.ts#applyStructureConditionWrite` |
| Explosion/combustion history | `structures`, `assets`, `ledger`, `notices`, `safety.incidents`, `accounts_payable` | Condition loss, node of `failed`, lot `smoke_damaged`, 25,000¢ payable and incident count all persist. | `infrastructure-assets.ts#applyStorageExplosion`, `#applyStorageCombustionNight`; `safety.ts#recordSafetyIncident` |
| Aeration / equilibrium | `inventory[].lastAerationAir`, `aerationFanHoursOnDay/Day/YearIndex`, `aerationEquilibriumTargetPct`, `aerationEquilibriumStamp` | `expireAerationEquilibria` clears stale stamps after `AERATION_EQUILIBRIUM_VALID_DAYS = 14`; fan hours are day-keyed so a new day resets the counter but not the record. | `storage-logistics.ts#withAerationMetadata`, `#expireAerationEquilibria`; `drying.ts#aerateGrainLot` |
| Co-storage risk | `inventory[].coStoredMateRiskIndexes` | Recomputed each Night; invalidated on any membership move through `clearCoStorageStamps`; persists otherwise. | `drying.ts#applyCoStoredRiskIndexesNight`; `storage-logistics.ts#clearCoStorageStamps` |
| Heat-damage / drying-fee idempotency | `inventory[].heatDamageApplied`, `heatDamageShare`, `dryingFeePaidCents`; `dryingBatches` (max 24) | Stamps travel with the lot and block repeat haircut; fee idempotency keys `dryerBatchFeeOnceKey`/`dryerBatchOnceKey` live in the ledger. | `drying.ts#dryingHeatDamageApplies`; `tools/registry/storage.ts#dryBatch`; `ledger.ts#postOnceKeyedLedgerEntry` |
| Receivables / liabilities | `ledger` (`accounts_payable`, `losses`, `repairs`, `cash`), `finance.cashCents` | Posted through `postLedgerEntry`; `postOnceKeyedLedgerEntry` guards repeated batches; no phase reset. | `ledger.ts#postLedgerEntry`; `infrastructure-assets.ts#applyStorageExplosion` |

## Year-boundary assertions

1. `advancePhase` rolls `yearIndex + 1, day 1, phase 'morning'`; it does not rebuild `FarmState`. Wet clocks, lot moisture/grade, storageQuality, failed assets, explosion/combustion history, notices, ledger and payables remain on the same state.
2. `binPrepStampMatchesYear` returns false across years (it requires equal `yearIndex`) so the prep multiplier reverts to 1.0 at rollover despite `BIN_PREP_FRESH_DAYS = 180`; the persisted stamp remains visible in `bin_prep_status` and observation. This is a designed economics boundary, not a state reset.
3. `infrastructureOverdueDays` computes absolute elapsed days from `lastInspectedYearIndex`; a year-0 inspection produces a fresh day-160/210 due clock in year 1.
4. `infrastructureAssetNavValueCents` and `computeNav` carry the year-end condition/failure state; no year-specific valuation reset exists.
5. `wetHoldingHours` is monotonic across the boundary, so a lot carried into year 1 at 500 h stays wet/at risk and keeps paying shrink until dried.
6. `ageStoredGrainGradesNight` compares absolute ordinals (`year*365+day`), so a lot stored day 350 is aged correctly on day 10 of the next year rather than being reset to zero.

## Snapshot / replay durability

- Canonical state hashes include all persisted fields above; optional keys are omitted when absent and recomputed deterministically.
- Night mutations are deterministic from persisted state plus seed; the explosion/combustion/failure draws use fixed channel names (`storage-explosion:<id>`, `bale-spread:<id>`, `infrastructure-night:<year>:<id>`), so a replay from the same snapshot reproduces the same state rather than drifting.
- Ledger once-keys (`dryerBatchOnceKey`, `dryerBatchFeeOnceKey`, `coStorageIsolationOnceKey`) survive snapshots and stop duplicated cash posting.
- Explosion and `recordBinEntry` carry no per-day once-key; F-03 and the residual explosion-replay note in `findings-and-fixes.md` cover the remaining exposure.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | All storage mutators; passive `runTick`/`advancePhase`; `get_storage_status` |
| Registration / availability predicate | `storage.ts#storageToolEntries`; `observability.ts`; phase locks and active domains |
| Handler | Storage handlers plus Night systems |
| Engine mutation | Persisted state writers in `storage-logistics.ts`, `drying.ts`, `infrastructure-assets.ts`, `market-system.ts`, `crop-quality.ts` |
| Scheduler / Night caller | `runTick` → `markets`, `scheduler`, `events`; `clock.ts#advancePhase` |
| Persisted state | `inventory`, `structures`, `extendedSystems.infrastructure`, `binEntries`, `dryer`, `ledger`, `safety`, `notices` |
| Observation / alert | Storage slice and `get_storage_status`; persistent notices |
| Recovery action | `manage_storage` recovery actions; `repair_*`; `inspect_*` |
| Buyer / disposal gate | Persisted grade/moisture/contamination read by outlets; `refusedLotDisposal` |
| Ledger / NAV settlement | Snapshot hashes; `computeNav`; `assertStateInvariants` |
| Exact source symbol and evidence class | `clock.ts#advancePhase`; `storage-logistics.ts#binPrepStampMatchesYear`; `market-system.ts#ageStoredGrainGradesNight`; `source-verified` |

## Gate decision

- Persistent: **Pass** — no silent reset of wet clocks, moisture/grade, prep/inspection stamps, spoilage, failed flags, aeration metadata or receivables across tick/phase/year boundaries.
