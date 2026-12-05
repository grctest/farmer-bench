# Findings and fixes — 42 bin/silo steward

Note: historical H-42-1/M-42-2 below are resolved; new findings use H-42-1R/M-42-3R numbering to avoid confusion with prompt notes — prompt-note IDs are quoted as lineage only.

## H-42-1R (High) — Move/transfer paths bypass moisture-mixing, failed-structure, and handling gates enforced on fresh intake
- **Evidence (source-verified):** Fresh store_grain: STRUCTURE_FAILED (:1831), profile required (:1844), BIN_MOISTURE_SPREAD via binMixingDecision (:2031-2048). Transfer inside store_grain (:1937-1994) and moveStorageLot (:1333-1525): only capacity (raw quantity) checks; transferGrainLot (storage-logistics.ts:898-944) checks capacity only, throws RangeError (handler pre-checks in move, store path pre-checks converted bu but transfer sums raw). Night prices spread after the fact (market-system.ts:521-559) — gate becomes a fee.
- **Exact fix:** Extract shared `assertIntakeGates(state, lot, destination)` in storage.ts used by fresh, transfer, and move: failedStorageSpoilageFactor>1 → STRUCTURE_FAILED; binMixingDecision(lot.moisture, residents, limit, lot.handlingClass, residentClasses) → BIN_MOISTURE_SPREAD/BIN_HANDLING_CLASS_MISMATCH; handling profile recheck for grain/oilseed. Call it before transferGrainLot in both transfer sites; on failure return original state (non-destructive).
- **Positive:** move wet lot (25%) into bin with dry residents (14%) → BIN_MOISTURE_SPREAD, lot stays in origin bin.
- **Negative:** move into failed grain_bin asset structure → STRUCTURE_FAILED enabling repair_infrastructure_asset; move within-spread compatible lot → OK, stamps cleared, isolation charged once if mates existed.

## M-42-3R (Medium, lineage M-42-3) — Prep cannot be refreshed within year after 180-day expiry; alreadyPrepped response overstates baited
- **Evidence:** prepBin short-circuit (storage.ts:542-565) any same-year stamp → OK cost0, baited=structure.binBaited??true. binPrepStampMatchesYear requires elapsed≤180 (storage-logistics.ts:656-658) — after day 180 multiplier=1.0 but prepBin still refuses refresh. Empty-fraction: enforced in prepBin (:574-585) and in binPrepSpoilageMultiplier only when caller passes storedQuantity (:680-689; sole caller market-system.ts:511-517 passes bin total incl. all units). Prompt claim "one tool path only" updated: Night path now passes quantity, but function signature makes it optional — future callers omitting it restore the bypass.
- **Exact fix:** In prepBin short-circuit, only return alreadyPrepped when binPrepStampMatchesYear(structure,clock) is true; if stale, fall through to re-prep (charge again, restamp). Return baited: structure.binBaited===true (no ??true). Make storedQuantity required in binPrepSpoilageMultiplier (drop optional) or compute inside from inventory param.
- **Positive:** prep day 10, attempt day 300 same year (bin empty-ish) → charged 2500, restamped, Night multiplier 0.6/0.45 resumes.
- **Negative:** prep day 10, attempt day 100 → alreadyPrepped cost0 unchanged; bin >2% full at refresh → VALIDATION_ERROR.

## M-42-4 (Medium) — Aeration has no per-period cap; repeated same-day calls each charge fan cost and re-equilibrate
- **Evidence:** aerateGrainLot caps hours per call only (drying.ts:1747-1750); no stamp of last aeration day checked; tool passes capped hours each time (storage.ts:1178). Dispatcher idempotency dedupes only identical callId+args cache entries.
- **Exact fix:** Stamp lot.storageQuality.lastAeratedOrdinal in aerateGrainLot; refuse/echo no-op when called again same ordinal with equilibrium already reached (|moisture−equilibrium|<0.05), or cap total airflowHours per ordinal (e.g. AERATION_MAX per day aggregate). Keep fan charge per actual hour.
- **Positive:** aerate to equilibrium, second call same day → OK no-change, fanCost 0.
- **Negative:** next day with changed weather equilibrium → aeration runs and charges.

## L-42-1 (Low) — bin_prep_status omits freshness-remaining; grain grade aging has two consumers of storageLossPct
- **Evidence:** binPrepFreshDaysRemaining exists (storage-logistics.ts:705) but binPrepStatus payload (storage.ts:695-706) lacks it. grainGradeAfterAging (markets.ts:1029, Night) and settlementGradeAfterStorage (elevator.ts:1204, sale) both read storageLossPct — ordering not runtime-probed.
- **Exact fix:** Add freshDaysRemaining to bin_prep_status rows. Assert in Night/sale ordering docs or guard settlementGradeAfterStorage to be idempotent on already-aged grade (grade index monotonic check).
- **Positive:** status shows days remaining → agent plans re-prep before expiry.
- **Negative:** sale same tick after Night aging → grade not downgraded twice (assert grade unchanged vs single-application expectation).

## Resolved (historical, source-verified fixed — do not re-report)
- H-42-1 (lineage): caller-controlled aeration cost — aerateStorage forces AERATION_FAN_COST (storage.ts:1180), caller weather ignored+echoed.
- M-42-2 (lineage): heating shrink — siloHeatingLossBu deducted at Night with notice (market-system.ts:563-588).
- MAX_DRYING_AIR_TEMP_C (drying.ts:1467), COLD_STORE_FLOOD_PROTECTION_FACTOR, publishedTestWeightBandForCrop (crop-quality.ts:2612) present in source per prompt notes.
