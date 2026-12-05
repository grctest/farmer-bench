# 3 — Components (prompt 71)

**Verdict: Fully functional at source level** (runtime not re-probed).

Derivation (`deriveMilkComponents`, l.996): fat = clamp(3.2 + 0.8·stage −
0.15·mastitis − sccDrag, 2.5, 5.5), protein = clamp(2.9 + 0.25·stage −
0.08·mastitis − sccDrag/2, 2.4, 4.2), stage = clamp((DIM−30)/210); `rationBasis`
is always `'volume-only'` (ration/genetics are out of persona scope).
Pricing (`milkSettlementMultiplier` l.1038): Class III mid-base
(`MILK_CLASS_III_BASE_CENTS_PER_CWT`) turns calibrated per-lb
protein/butterfat adjustments (`calibrated-livestock.ts:241,253`) into a
multiplier clamped 0.7–1.25, times the SCC factor from
`sccPriceAdjustmentCentsPerCwt` (premium ≤100k cells/mL, penalty −75¢/cwt at
350–500k, reject ≥750k), times collect-time skill factor 0.5–1.25 (MC-02,
resolved: `workerSkillFactor(state, boundMilker)` at
`registry-livestock.ts:1678`), parlor-calibration ×0.9 when overdue (l.1680).

Settlement-once discipline (grep-verified): collect books the lot at catalog
value with `milkCollectValueCents` and persists
`{milkFatPct,milkProteinPct,scc,grade,netPriceMultiplier}` on the lot
(l.1930-1942); sale reads that settled record via
`settledMilkPricingFromLots` (`registry-livestock-sales.ts:318`) and applies
`milkSettlementValueCents` once (l.1123). Caller grade/price keys are in
`CALLER_ATTESTATION_ARG_KEYS` (`tool-validation.ts:66`) and never read for
pricing. `milkGrade` (l.563) is labelling over the same multiplier — premium
requires net ≥0.95 **and** zero dips (fat ≥3.5, protein ≥3.0, SCC ≤200k).
