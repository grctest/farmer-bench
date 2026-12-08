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

## Enhancement pass

### Re-verified (source-verified)

- `milkSettlementMultiplier` calls `sccPriceAdjustmentCentsPerCwt`: `dairy-operations.ts:1108-1133`.
- SCC limits: `MILK_SCC_THRESHOLDS` at `dairy-operations.ts:1029-1033`; hard-coded `400` at
  `registry-livestock-sales.ts:900` and `registry-livestock.ts:1663`.
- SCC band fall-through (500k-750k -> zero adjustment): `calibrated-livestock.ts:282-316`.
- Grade as label: `dairy-operations.ts:614-637`; `registry-livestock-sales.ts:1092-1099`,
  `:1113-1117`, `:1466-1472`.
- Spoilage: `dairy-operations.ts:579-595`; sole caller `registry-livestock-sales.ts:1139-1152`.
- `milkAndBlock`: `dairy-operations.ts:643-697`; sale caller `registry-livestock-sales.ts:889-924`;
  Night caller `livestock-cohorts.ts:1097-1118`.
- Channel route: `market-channels.ts:924-929`.

### Invalidated

- F18-5: `skillFactor` is supplied at collection (`registry-livestock.ts:1714`) and persisted on
  the lot (`:1985`), and the sale consumes the lot truth (`registry-livestock-sales.ts:1046-1058`,
  `:309-335`).

### What could not be re-verified

- Actual 365-day cash/NAV from milk sales and realistic spoilage magnitudes: runtime not
  re-probed (no dispatcher probe is authorized; fixed setup would be seed 42, current ruleset,
  "standard diversified farm", 365 days).

### Queries used

- `grep skillFactor`
- `grep milkSpoilageShare|tankDumpShare\(|sccLimit:`
- `grep settledMilkPricingFromLots`
- Reads of `dairy-operations.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`,
  `calibrated-livestock.ts`, `livestock-cohorts.ts`, `market-channels.ts`.

### Evidence-class summary

- Source-verified: F18-1 through F18-4 and the F18-5 invalidation.
- Committed-artifact: none used.
- Runtime-probed: none.
- Historical: none.
- Stale references: none; every cited file and symbol still exists at or near the cited line.
