# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

1. Grade: `flowerHarvestGrade`/`evaluateFlowerQuality`; lot grade `flowerLotGrade`
   (`flower-quality.ts:225`).
2. Sale grade: `persistedFlowerSaleGrade` → stamped, snapshot, else `cull`
   (`flower-quality.ts:240`).
3. Settlement: `settleFloristDemand` prices each bunch via `settledLotPriceCents`
   on the persisted grade (`flower-enterprise.ts:313`); cull/failed-holding excluded.
4. Only-cull: `QUALITY_REFUSED`, `enablingTool: sell_direct` (`flower-enterprise.ts:328`).
5. Cap: `CAPACITY_EXCEEDED` beyond headroom (`flower-enterprise.ts:297`).
6. **No oilseed conversion:** bunch-only unit (`flower-contract.ts:46`); no bushel/test-weight path on a bunch lot.

**Verdict: pass (source-verified).**
