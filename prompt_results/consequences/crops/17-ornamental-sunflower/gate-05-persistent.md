# Gate 5 — Persistent

**Verdict: Partially functional.** Cut counter, rotation history, failed stand, cull grade,
settlements and cooler state survive their documented ticks/phases/years — with two deliberate
design seams and one missing assertion: the annual cut allowance renews at the year boundary on a
one-year stand (F11), the unharvested-carry marker has no writer for this crop (F9), and the
rollover snapshot helper has no caller (F13).

## Persistence inventory

| State | Survives | Writer / normalizer | Boundary behaviour | Exact symbol | Evidence |
|---|---|---|---|---|---|
| `flowerCutting.cutsThisYear` | every cut within a year; resets only at new crop year | `applyFlowerHarvestCompletion` stores incremented counter; `flowerCutCycleForYear` resets when `yearIndex > cycleStartYearIndex`; day-365 Night normalizer pre-sets next year | `cutsThisYear:0`, `cycleStartYearIndex = year+1`, `cycleStartDay = 1` | `phenology.ts#flowerCutCycleForYear:381-393`, `crop-completion.ts:1883-1895,1641` | source-verified |
| Failed stand | `stage:'failed'` persists across ticks; harvest returns `CROP_FAILED` until terminate | `evaluateCropKillGates` sets kill cause; no auto-revive for annuals | survives day 365 (only perennials expire) | `crop-kill-gates.ts#evaluateCropKillGates`, `crop-completion.ts:1871-1879`, `registry-work-order-harvest.ts:268-277` | source-verified |
| Rotation / field history | `fieldHistory` rows survive rollover; `rotationPathogenPressure` reads prior years | `withFieldHistoryOncePerCropYear` at final cut; no row for a fully missed season | F9: no `sunflower_flowers` unharvested marker; `withPlantingHistoryQuality` has no caller | `crop-completion.ts:1616-1625`, `field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693`, `#withPlantingHistoryQuality:663` | source-verified |
| Cull grade | `grade:'cull'` and `flowerQuality.grade:'cull'` persist; decay monotonic; all outlets read `persistedFlowerSaleGrade` | `advanceFlowerQuality` forces cull at 0 vase/75 % damage; `settleFloristDemand` leftover relabel | remains cull through Night, sale, disposal | `flower-quality.ts#advanceFlowerQuality:189-205`, `#persistedFlowerSaleGrade:235-250` | source-verified |
| Demand settlements | `extendedSystems.flowerDemand.settlements` persists across days and years; once-key `${year}:${cropId}:${day}` | `settleFloristDemand` appends; `flowerDemandHeadroom` sums by crop/year | one settlement per crop/year/day; `flowerDemandRolloverSnapshot` reads but has no caller (F13) | `flower-enterprise.ts#settleFloristDemand:496-500,642-658`, `#flowerDemandRolloverSnapshot:765-790` | source-verified |
| Cooler state | structure condition, infrastructure asset `failed`/`conditionPct`, `storageStructureId` on lots persist across Nights | `buildFlowerCoolerStructure`, `flowerLotHoldingFailed`, `postFlowerCoolerOperatingCost` with once-key | failed cooler blocks sale via `QUALITY_REFUSED`; repair restores | `infrastructure-assets.ts#buildFlowerCoolerStructure:578-642`, `#flowerLotHoldingFailed:554-574`, `#postFlowerCoolerOperatingCost:683-693` | source-verified |
| Lot vase life / decay stamp | `lastFlowerDecayOrdinal` prevents double decay within an ordinal; decayed `flowerQuality` persists | `advanceStoredCropQuality` writes `lastFlowerDecayOrdinal = currentOrdinal` | replay of same Night is a no-op | `crop-quality.ts#advanceStoredCropQuality:1286-1295,1357-1362` | source-verified |
| Notices | `NOTICE-FLOWER-EXPIRY-<lot.id>` / `NOTICE-FLOWER-SETTLEMENT-<key>` stable ids; repeated Night updates one row | `recordNightNotice` | no duplicate on replay | `flower-enterprise.ts#advanceFlowerEnterpriseNight:980-1035`, `value-added-processing.ts#recordNightNotice` | source-verified |

## Year-boundary (day 365/730, source-derived, not executed)

At day 365 Night, `advanceCropStandTick` at `crop-completion.ts:1883-1895` calls
`flowerCutCycleForYear(stand.flowerCutting, yearIndex+1, 1)`, so a surviving flower stand starts
year 1 with `cutsThisYear:0`. Only stands with `valuation.kind === 'perennial'` are cleared at
that boundary — so a 1-year `sunflower_flowers` stand is **not** cleared and can cut a second
season from one seed (F11). `crop-zones.ts#assertFlowerCutRolloverReplay` (line 1137, module-local)
asserts the normalized cycle on each zoned cut, but `flowerDemandRolloverSnapshot` — which would
pin settlement keys/cull totals across the boundary — has no caller (F13).

## Gate tuple

- **Public tool/action + schema:** `end_day`/`reflect`, `end_phase` (dispatcher clock); no direct cut-counter mutation tool exists.
- **Registration/availability:** clock tools orders 78–80; dispatcher owns transition.
- **Handler:** `advanceCropStandTick`, `advanceStoredCropQuality`, `settleFloristDemand`, `advanceFlowerEnterpriseNight`.
- **Engine mutation:** counter normalization, decay stamp, settlement append, notice upsert.
- **Scheduler/Night caller:** Night agronomy and enterprise passes.
- **Persisted state:** as tabulated.
- **Observation/alert:** notice ids stable across replay; no explicit rollover snapshot published (F13).
- **Recovery action:** terminate/replant a surviving stand; repair cooler; dispose cull.
- **Buyer/disposal gate:** grade and cap truth persist into the next year.
- **Ledger/NAV settlement:** settlement keys prevent double cash posting across replay/year rollover.
- **Exact symbol:** `phenology.ts#flowerCutCycleForYear`, `crop-completion.ts#advanceCropStandTick`, `flower-enterprise.ts#flowerDemandRolloverSnapshot`.
- **Evidence:** source-verified.

**Conclusion:** Persistence is technically present but F9, F11 and F13 leave documented
year-boundary claims incomplete.
