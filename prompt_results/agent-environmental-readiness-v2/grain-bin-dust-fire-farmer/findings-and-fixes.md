# Findings and fixes — grain-bin-dust-fire-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### Medium — No spontaneous Night dust-fire event [source-verified]
recordBinEntry (bin-entry.ts:270-358) applies the 10% value / 2% bushel / smoke_damaged consequence only when the agent performs a bin_entry. binDustFireRisk (:143) appears in bin entry, alerts and observation only; no Night loop draws a dust-fire for hot humid grain. An agent that avoids entering a hot bin is never charged for the hazard.

**Fix:** Add a seeded Night dust-fire draw for lots with risk > BIN_DUST_FIRE_LOSS_THRESHOLD using a dedicated stream and a bounded loss share, wired from the shared labor-system.ts Night passes and mirroring forage.ts#advanceForageNight.

**Positive regression:** A hot humid lot left unentered overnight at seed 1 loses bushels/value at Night with a smoke_damaged mark; the agent sees the same risk score it was charged on.

**Negative regression:** A cool dry lot never fires; a forged caller risk flag cannot trigger a loss; the ledger posts the loss exactly once per night.

### Medium — Mycotoxin onset documentation/calibration mismatch [source-verified]
drying.ts:683 documents that a 20% moisture lot at 20 C reaches the >=50 sample-grade threshold within 24-48 h, but the coefficient at :687 (MYCOTOXIN_RISK_COEFFICIENT=0.02) crosses 50 at roughly 42 h; short hot spells spoil bushels without docking grade.

**Fix:** Correct the comment to the ~42 h crossing, or retune MYCOTOXIN_RISK_COEFFICIENT with a matching golden/reference review.

**Positive regression:** A 20/20 lot graded at the documented crossing matches the comment; a cool dry bin stays below threshold over the same window.

**Negative regression:** Lowering moisture or temperature delays the crossing monotonically; the grade gate still ignores any caller label.

### Low — Status view and settled entry can use different temperatures [source-verified]
binSafetyStatus (bin-entry.ts:220-266) takes grain temperature/RH from caller arguments, while performBinEntry (:182-189) prefers persisted lot.grainTemperatureC/grainHumidityPct. The displayed risk can differ from the settled risk; a prior runtime probe was not repeated this pass.

**Fix:** Share one persisted-lot air resolver between binSafetyStatus and performBinEntry so display and settlement read identical state.

**Positive regression:** Status risk equals the risk used at settlement for the same lot and day.

**Negative regression:** A forged caller temperature cannot lower a displayed or charged risk; a lot with no persisted air state uses one documented fallback in both paths.

### Low — Caller-controlled crusting flag suppresses a denial [source-verified]
resolveBinEntrySafety (bin-entry.ts:56, crustedGrain read at :91) accepts crusting from the caller while oxygen, harness and observer are state-derived with ignoredArgs. Crusting is a self-declaration that can suppress a hard safety denial.

**Fix:** Derive crusting from persisted wet-holding/storage state in resolveBinEntrySafety, or require a work-order confirmation instead of a free-form argument.

**Positive regression:** A wet, long-held lot is denied entry regardless of the caller's crusting argument.

**Negative regression:** A dry, aerated lot is not spuriously denied; unknown/omitted crusting input defaults to the conservative state-derived value.

## Resolved since the prior audit

- **Smoke damage grade can be overwritten — RESOLVED.** crop-quality.ts#grainGradeAfterDrying (:1928) returns non-high_moisture grades unchanged; drying.ts#effectiveGradeForLot (:805) reads lot.grade at sale, so the smoke_damaged mark and the ledger loss persist together. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- bin-entry.ts#binDustFireRisk (:143), #resolveBinEntrySafety (:56), #performBinEntry (:160-190), #recordBinEntry (:270-358, 10% value / 2% bushel / smoke_damaged) **[source-verified]**
- BIN_DUST_FIRE_LOSS_THRESHOLD=60 (:128), BIN_DUST_FIRE_LOSS_SHARE=0.1 (:133) **[source-verified]**
- drying.ts#mycotoxinRiskIndex (:751), #wetBinSpoilageBu (:202), #effectiveGradeForLot (:805), #binEntryAllowed (:1006), MAX_DRYING_AIR_TEMP_C=60 (:1036) **[source-verified]**
- crop-quality.ts#grainGradeAfterDrying (:1928) and grade-discounts.ts:43 (smoke_damaged 0.35) **[source-verified]**
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); lender.ts#warehouseReceiptKey (:146) **[source-verified]**

