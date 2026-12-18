# Stage 3 — Wet bin

Question: does the wet-bin spoilage rate apply per hour when a damp lot enters storage?

Docs first: `lat.md/crops.md#Yield and harvest` (harvest moisture and grade),
`lat.md/crop-operations.md#Hauling and storage` (bin prep multipliers, `advanceWetHoldingClocks`,
capacity), `lat.md/finance.md#Night settlement` (single Night settlement phase).

Verdict: **RESOLVED** — the hourly rate is charged on accumulated wet hours at Night.

## What works (source-verified)

- `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` (line 610) and
  `#wetBinSpoilageBu` (lines 530–557) compound
  `quantity * (1 - (1 - rate)^hours) * prepMultiplier`, bounded and safe-integer.
- The wet clock is real and phase-driven: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`
  (lines 796–846) adds each phase's `elapsedHours` to `wetHoldingHours`, emits `limitsReached`,
  and is called in `src/farmbench/engine/market-system.ts` line 528 with
  `phaseWindow(clock.phase)` hours. `NOTICE-WET-LIMIT` is emitted at lines 532–547.
- The clock is stamped at harvest only for damp lots:
  `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest` (lines 1680–1713) requires moisture above
  the catalog `safe_storage_moisture_pct.max` and a positive `short_term_holding_hours.min`;
  `withWetHoldingClockAtHarvest` is called from
  `src/farmbench/engine/crop-completion-harvest.ts` lines 1603–1618. Dry lots stay clean.
- Night charges the hours actually held, not a flat single hour:
  `src/farmbench/engine/drying.ts#wetBinNightHours` (lines 636–640) returns
  `min(24, max(1, lot.wetHoldingHours))`, used by the wet branch of
  `#grainNightShrinkLossBase` (lines 671–682) with `WET_BIN_SPOILAGE_RATE_PER_HOUR` and the prep
  multiplier. At 24 h an unprepped wet lot loses ≈2.38%/night.
- Bin prep mitigates: `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`
  (lines 674–704) returns 0.6 prepped / 0.45 baited / 1.0 otherwise, with a 180-day freshness
  window; `manage_storage action=prep_bin` / `action=bait` expose it
  (`src/farmbench/tools/registry/storage.ts` lines 2357–2381).
- Recovery is real: `src/farmbench/engine/drying.ts#clearWetClockIfDry` (lines 435–456) removes the
  clock once moisture reaches the profile safe ceiling; `dryGrainLot` (lines 828–839) resets the
  persisted `storageLossPct`; aeration recomputes moisture and posts its fan cost
  (`drying.ts` lines 2200–2269).
- `store_grain` (`src/farmbench/tools/registry/storage.ts` lines 2407–2634) enforces bushel capacity,
  handling-class separation and the wet-into-dry mixing gate, and stamps `storageQuality` at bin
  entry — so "promptly binned" is a genuine action, not a no-op.

## What is broken or missing for an AI agent

1. **Precedence over staged exposure.** The wet branch is evaluated before `stagedOutdoor`
   (`drying.ts` lines 671 vs 683). A damp lot left outdoors is charged wet-bin spoilage and never
   the uncovered/vermin multipliers; `stagedOutdoor` is computed but unused for that lot. There is
   no combined "wet + staged" price and no branch label in the readout. (F4)
2. **Accumulated hours, not since-last-settlement hours.** The wet clock accumulates across all four
   phase windows and Night clamps to 24; a lot that dries mid-day still carries the earlier hours
   until a remedy clears the clock. The published `nextDaySpoilagePct` in `grainStorageRiskReadout`
   (drying.ts lines 1798–1809) is a flat 24-hour wet-bin estimate and ignores both prep and staging.
   (F2)
3. **Rate is unregistered.** `WET_BIN_SPOILAGE_RATE_PER_HOUR` has no `PROVISIONAL_REGISTER` row or
   calibration band (grep of `src/farmbench/catalog` returns no match). (F6)

## Exact fixes

- `src/farmbench/engine/drying.ts#grainNightShrinkLossBase`: return a `branch` discriminator
  (`'wet-bin'|'staged'|'bin-decay'|'bin-spoilage'|'root-unit'`) alongside `loss` so the Night notice
  and the readout can name the applied path; consider composing wet and staged terms when both hold.
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout`: price `nextDaySpoilagePct` from
  `grainNightShrinkLoss` on the lot's own `wetHoldingHours` and prep state instead of the flat
  24-hour call.
- Register `WET_BIN_SPOILAGE_RATE_PER_HOUR` in `src/farmbench/catalog/provisional.ts` with a source
  band; keep the existing numeric value if the band accepts it.
- Document the branch precedence in `lat.md/crop-operations.md#Hauling and storage` (docs change,
  to be done by the docs owner; this audit did not modify docs).

Evidence: source-verified. No runtime dispatcher probe was run.
