# Verification

## Fixed evidence setup

- Seed 42 (brief); prompt persona suggests `--seed 1`.
- Current ruleset `realism_v1`, livestock detail `individual`, standard diversified farm, 365 days.
- No harness, `bun test` or lat CLI was run. Runtime behaviour is **not re-probed**.

## Verified in source

- `milkSettlementMultiplier` → `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:1116`).
- `milkComponentPricing` wrapper (`dairy-operations.ts:1204-1246`).
- Sale applies net multiplier and spoilage (`registry-livestock-sales.ts:1113-1152`).
- `milkAndBlock` gate and reason mapping (`dairy-operations.ts:643-697`;
  `registry-livestock-sales.ts:889-924`).
- Caller price rejection and quality-arg ignoring (`registry-livestock-sales.ts:411-447`).
- SCC bands (`calibrated-livestock.ts:221-226, 282-316`).
- Observation: `observe.ts:557-560`, `observe-views.ts:2653/2676`.

## Could not verify

- Actual 365-day cash/NAV from milk sales (no run).
- Whether a warm tank in a real season produces a large enough spoilage share to change decisions.

## Queries

- `grep milkComponentPricing|milkSettlementMultiplier|milkGrade|milkSpoilageShare|milkAndBlock|sccPriceAdjustmentCentsPerCwt|sellLivestockProduct`
- `grep milk` (observation), `grep milkOutletBlock`
- Reads of `dairy-operations.ts`, `registry-livestock-sales.ts`, `calibrated-livestock.ts`,
  `market-channels.ts`, `observe.ts`.
