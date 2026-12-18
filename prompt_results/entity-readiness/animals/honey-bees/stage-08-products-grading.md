# Stage 8 - Products and quality grading

**Verdict: partial.** Honey grade and the 1.0/0.9/0.72/0.4 multipliers are computed from persisted honey state and consumed at harvest and sale, and smoke taint at onset ≥55 does downgrade (not just warn). But smoke mitigation is applied twice (HB-07) and the `storage` action charges carryover cost without moving or revaluing anything (HB-16).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Grade authority | `src/farmbench/engine/apiary-quality.ts#honeyGrade` | source-verified | A ≤18.6% moisture & ≥90% purity & not crystallized; B ≤20% & ≥80%; C ≤22%; else processing; residue violation → processing; taint ≥25% → processing, >8 → C, >0 → B (from A) |
| Hive-state grade | `apiary-quality.ts#honeyGradeFromHiveState` | source-verified | health penalty below 70 health on purity; reads persisted moisture/purity/taint/residue
| Multipliers | `honeyGrade` multipliers `{A:1,B:0.9,C:0.72,processing:0.4}`; sale uses `market-sale-paths.ts#gradeMultiplier` over `grade-discounts.ts#GRADE_DISCOUNTS` (A 0, B 0.1, C 0.28, processing 0.6) | source-verified | identical 1/0.9/0.72/0.4
| Harvest grade | `registry-apiary-harvest.ts#harvestApiaryHoney` - worst of per-colony honey grades and storage-quality grades; value = lb × 500¢ × worst multiplier | source-verified | lot minted with grade
| Sale grade | `registry-livestock-sales.ts#honeyStateGrade` (worst of declared and state per colony) fed to `settledLotPriceCents` | source-verified | caller grade can only lower
| Smoke taint | `SMOKE_TAINT_ONSET_INDEX:55`; `smokeHoneyTaintRisk`; `bees-winter-storage.ts:90-106` | source-verified | taint accrues only above onset; health extra debit
| Mitigation | `bees.ts#SMOKE_TAINT_MITIGATION_PCT:25`; `manageBeesCleanStorage` reduces immediately and stamps `smokeTaintMitigationPct`; Night subtracts it again | source-verified | 50 points removed per action (HB-07)
| Storage climate | `apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`, `honeyStorageTempC` | source-hedged | Night-only advance; persisted temp/humidity/days
| Storage action | `manageBeesStorage` - `honeyStorageEconomics`, `revaluedLots: 0` | source-verified | charges carryover, changes no lot (HB-16)
| Buyer standing | `apiary-quality.ts#buyerStanding`, `#buyerChannelGate`, `BUYER_BAND_PREMIUM_PCT` (preferred +6, reliable +2, watch 0, suspended -15) | source-verified | channel caps 2000/500/100 lb; suspended blocked
| Products | `animals.json` bees `products:["honey_extracted","pollination"]`; `honey_extracted` 500¢/lb; bee supplies `sugar-syrup` 120¢/kg, `mite-treatment` 800¢/dose, `requeening` 4,500¢, `colony-split` 6,000¢ | committed-artifact | catalogued
| Pollen/pollination fee | `apiary.json` `pollination_fee_cents_per_colony:5000` (superseded by calibrated 6,500-9,000¢ band) | committed-artifact | dead field (HB-12)

## Complete trace

- **Tool/schema.** Harvest: `manage_bees action=harvest` (evening only). Sale: `sell_product product=honey_extracted` (channel spot/auction/processor), plus `manage_bees` grade/standing/storage reads.
- **Handler.** `harvestApiaryHoney`; `sellLivestockProduct`; `manageBeesGrade` (read-only, rejects caller grade labels); `manageBeesStorage`.
- **Engine mutation.** Harvest removes a proportional share of honey from every live non-rented colony, stamps `lastHoneyHarvestYearIndex/Day`, stores `honeyGrade`/moisture/purity/storedGrade/loss/standing/chainAudit, appends a `HNY-...` inventory lot with `lotHoldUntilTick`, and posts inventory/livestock_sales/labour/cash.
- **Scheduler/Night caller.** Apiary system persists moisture/purity/storage each tick; harvest is agent-driven.
- **Persisted state/invariants.** Honey-grade enum, moisture/purity 0..100, buyer band enum, chain audit ≤64 unique ids (`invariants-livestock.ts:662-759`); lot hold read by `food-safety.ts#lotGradeHoldQuarantineBlock`.
- **Observation.** `get_apiary_quality`, apiary block (`storedGrade`, `storageLossPct`, taint/hold alerts at `observe-alerts.ts#apiaryStorageAlerts`).
- **Ledger/NAV.** Harvest income to `livestock_sales`; sale posts cash/inventory margin through `livestock-value.ts#livestockSaleBookValueEntries`; honey-grade NAV bucket `environmentalQualityBreakdown` (`scoring.ts:662-667`, book basis 20,000¢/colony).

## Stage findings

- **HB-07 (Medium):** one clean-store action removes 25 immediately and 25 again at Night.
- **HB-16 (Low):** `storage` charges money but `revaluedLots: 0`; it has no once key and does not store honey.
- **HB-12 (Low):** the 5,000¢ pollination fee catalog field is superseded and unused.
