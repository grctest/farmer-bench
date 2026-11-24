# 07 — Profit (v4, seed 1)

**Still-open (F-07, advisory/external).** Vigilance prevents collapse, which is rewarded in kind (surviving head), but condition still does not change sale value: `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead:94-116` prices on weight, and `src/farmbench/engine/livestock-depth.ts#contractQualityGrade` remains unwired to auction settlement. There is no per-herd profit-attribution tool.

**Baseline note.** The scripted reference was rebalanced after v3 (`docs/reference/scripted-year-baseline.json`, seed 1 `profitCents:-478835`, `profitable:false`), but fixed-cost/yield calibration and a condition-linked price remain external-data/product decisions per `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`. Do not invent constants locally.

**Fix.** Add a BCS/condition multiplier to auction/processor pricing, surface a herd profit-attribution view, and publish a fixed-seed condition-watcher reference run after external calibration lands. Source+doc verified, runtime not re-probed for a full-season comparison.
