# Stage 5 — Mycotoxin and spoilage

**Verdict: works.** Damp grain really spoils nightly and crosses a shared sample-grade gate at sale. **[source-verified]**

**Design intent.** `lat.md/crops.md` and `lat.md/compliance-trade.md` expect damp storage to dock value rather than produce advisory scores.

**Current source trace.**
- `drying.ts#wetBinSpoilageBu` (202+) with `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` and a 1.25 storage-sensitive multiplier; applied in nightly shrink (`grainNightShrinkLoss`) consumed by `market-system.ts`, and as an advisory readout (`grainStorageRiskReadout`); `aerateGrainLot:1312-1319` reports `spoilageAvoidedBu` when crossing ≤14%.
- `drying.ts#mycotoxinRiskIndex` (751) feeds `effectiveGradeForLot` (803-818), which returns `sample` at the 50 threshold. Live sale callers: `engine/markets.ts:742,853`, `tools/registry/markets-tool-sell-spot.ts:501`, `tools/registry/logistics.ts:1591`, `tools/registry/market-channels.ts:120`.
- `grade-discounts.ts#GRADE_DISCOUNTS` prices `sample` at 0.15 and `smoke_damaged` at 0.35.

**Runtime probe.** `wetBinSpoilageBu(1000,24,0.001) = 24` bu; `mycotoxinRiskIndex(20,20,24) = 28.8` and `(20,20,42) = 50.4`. **[runtime-probed]**

**What works / gaps.** Spoilage and sample grading are real and settled. The 24 h claim in the module comment remains inaccurate (see stage 2); a short hot spell can spoil bushels without tripping the grade gate.

**Fix (Medium).** Align the documented onset with the runtime curve; no wiring change is needed.
