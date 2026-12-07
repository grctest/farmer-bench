# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

1. Harvest grade comes from `flowerHarvestGrade`/`evaluateFlowerQuality`
   (`src/farmbench/engine/flower-quality.ts`), lot grade from `flowerLotGrade`
   (`:225`).
2. `persistedFlowerSaleGrade` prefers the stamped grade, then the persisted
   snapshot, else `cull` (`flower-quality.ts:240`).
3. `settleFloristDemand` prices each bunch through `settledLotPriceCents` using
   the persisted sale grade; `cull`/failed-holding lots are not saleable
   (`flower-enterprise.ts:313`).
4. If only cull remains, `QUALITY_REFUSED` with `enablingTool: sell_direct`
   (`flower-enterprise.ts:328`).
5. Demand cap enforced: `requestedBunches > headroom` → `CAPACITY_EXCEEDED`
   (`flower-enterprise.ts:297`).

No caller label can lift `cull` to `florist_a`. **Verdict: pass (source-verified).**
