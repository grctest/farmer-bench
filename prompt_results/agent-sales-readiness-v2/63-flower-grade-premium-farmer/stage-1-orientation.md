# Stage 1 — Orientation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy cash delta 8,947c on seed 3 is **committed-artifact**, not a grade-split sale.
- Source symbols inspected: `engine/observe.ts#buildObservation` (`:2377`); `engine/flower-quality.ts#evaluateFlowerQuality` (`:~100-115`) exposes grade/turgor/vase life; `engine/grade-discounts.ts#GRADE_DISCOUNTS` (`:61-64`); `engine/direct-channels.ts#directPremiumPct` (`:92`); `tools/registry/market-channels.ts#sell_direct` (`:335`).

Stored grade, haircuts, standing and sale terms are available before a sale. The cited settlement comment is stale (F-01).
