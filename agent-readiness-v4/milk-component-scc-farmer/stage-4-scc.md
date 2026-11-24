# Stage 4 — SCC (v4)

**Intended behavior (lat.md).** High SCC should be testable, discounted and rejectable through one calibrated threshold table, with diagnostic testing feeding a treatment decision (`lat.md/livestock-systems.md`, `lat.md/livestock.md#Dairy and processing`).

**Works now.** The calibrated band table exists in `src/farmbench/engine/calibrated-livestock.ts:131-135,191-224` (premium ≤100k, penalty 350–500k, reject ≥750k), and `milkSettlementMultiplier` consumes it through `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:513-523`). Withdrawal gates on treated milkers are enforced in collect (`registry-livestock.ts:687-720`) and in settlement/processor paths.

**Broken / missing.** Two v3 findings survive unchanged. (1) `run_herd_diagnostic kind=scc` is still a random reading: `herd-health-programme.ts:162-167` draws `result` from `uniform(...)` and never touches `herd.scc`; the seed-1 probe returned `0.71` with no SCC change. (2) The live dump gate is still `sccLimit: 400` in both `milkAndBlock` calls (`registry-livestock.ts:731-744`, `registry-livestock-sales.ts:496-507`), so the calibrated 500k penalty end and 750k rejection never fire on the real path. `milkSccDiscountFactor` (`dairy-operations.ts:441-447`) remains advisory-only with one caller at `src/farmbench/engine/livestock-depth.ts:320`.

**Exact fixes.** M2: draw a noisy reading around `herd.scc`, return the band and a treatment enabling-tool, add a tracking regression. M5: use the 750k calibrated rejection as the dump limit, delegate/remove `milkSccDiscountFactor`, add a 100/200/350/400/500/750k boundary test.
