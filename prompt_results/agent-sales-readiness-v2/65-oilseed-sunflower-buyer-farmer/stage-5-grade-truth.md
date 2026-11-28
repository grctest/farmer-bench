# Stage 5 — Grade truth

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with an ornamental grade label on an oilseed lot; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source shows `settledLotPriceCents` reads the lot's stored grade and caps payable price at the graded engine quote; committed proxy delta 13,948c seed 3 is **committed-artifact**.
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`, grade read `:208-211`), `#qualityAdjustedPriceCents` (`:158-166`); `engine/grade-discounts.ts#GRADE_DISCOUNTS` (`:21-65`, no ornamental grade applied to oilseed lots); `tools/registry/market-channels.ts:497-535`.

The oilseed lot's stored grade prices the sale; an ornamental grade cannot leak into the oil quote through the live path.
