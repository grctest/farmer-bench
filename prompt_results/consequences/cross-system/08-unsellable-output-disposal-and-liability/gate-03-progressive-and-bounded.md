# Gate 3 - Progressive and bounded

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Bounded: `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents` clamps to the per-tick cap; `#deadStockConditionSeverity` is 0..1; spoil/waste state is bounded by invariants (`src/farmbench/engine/state/invariants-waste.ts`); insurance payouts are capped by policy limits (`src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `#coinsurancePenaltyFactor`).
- **Gap F-08-01 (Medium)**: the Night spill liability is stamped once per spill per crop year (`#wasteLiabilityStamp(spill.id, yearIndex)`) and `alreadyPostedCents` is hard-coded `0` in `#advanceWasteNightTick`, so the cap is charged once and the remainder never accrues, despite the comment describing accrual "across ticks".
- Progressive decay: uncollected carcasses keep attracting predation and disease (`src/farmbench/engine/predation.ts`, committed-artifact) and dead-stock deadlines escalate.
- No unbounded integer was found.
