# Stage 5 — Mycotoxin and spoilage

**Verdict: Works.** Damp grain really spoils nightly and crosses a shared sample-grade gate at sale.

**Design intent.** `lat.md/crops.md` and `lat.md/compliance-trade.md` expect damp storage to dock value rather than produce advisory scores.

**Source-verified trace (S).**
- `drying.ts#wetBinSpoilageBu` (`:202-231`) with `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` (`:273`) and `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25` (`:281`); applied in `grainNightShrinkLossBase`/`grainNightShrinkLoss` (`:298-374`) consumed by `market-system.ts:419`, and in `grainStorageRiskReadout` (`:920-979`) as an advisory readout. `aerateGrainLot:1312-1319` reports `spoilageAvoidedBu` when aeration brings moisture ≤14%.
- `drying.ts#mycotoxinRiskIndex` (`:751`) feeds `effectiveGradeForLot` (`:803-830`), which returns `'sample'` at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (`:689`). Live sale callers: `engine/markets.ts:742,853`, `tools/registry/markets-tool-sell-spot.ts:518`, `tools/registry/logistics.ts:1611`, `tools/registry/market-channels.ts:129`.
- `grade-discounts.ts#GRADE_DISCOUNTS` prices `sample` at 0.15 and `smoke_damaged` at 0.35 (`:45`, `:43`).

**Runtime probe (R).** `wetBinSpoilageBu(1000,24,0.001) = 24` bu; `mycotoxinRiskIndex(20,20,24) = 28.8` (below 50), `mycotoxinRiskIndex(15,20,2) = 0.4`.

**What works / gaps.** Spoilage and sample grading are real and settled through sale paths. Gap: the 48-hour holding threshold needed to reach 50 at 20%/20 °C means a short hot spell may spoil bushels without triggering the grade gate — plausible, but the module comment oversells the 24 h case (see stage 2).

**Fix.** Align the `mycotoxinRiskIndex` doc comment and any published 24 h claim with the runtime curve; no wiring change needed.
