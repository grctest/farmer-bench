# Gate 7 — Recoverable at real cost (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Re-dry/aerate: `dry_batch` rewrites moisture and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Regrade to feed: the malting grade is lost permanently once protein/DON/germination fails (`maltingBarleyQuality`, `donAdjustedMycotoxinRisk`); a feed outlet accepts the lot at a lower price. No free premium restoration.
- Contract fallback: without a buyer, settlement uses the 0.8 fallback (`CONTRACT_FALLBACK_FACTOR`, `src/farmbench/engine/timing-curves.ts:1111`).
- Replant: paid and only on a failed stand (`replantTriggered`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Corrective spray: public with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`).

Evidence: source-verified.
