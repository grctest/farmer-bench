# 18 - The milk-components-scc-farmer

Audit of FarmBench through the narrow sales lens **components, SCC tiers and cold-chain breaks decide saleable milk value**, for an AI agent playing a full 365-day season on the public tool surface.

- Scenario: `agent-sales-readiness-v2` (re-run).
- Seed convention: fixed seed, `--seed 1` where a probe needed a run.
- Ruleset: the single `realism_v1` mode (1 m grid, individual livestock), as pinned by `lat.md/architecture.md` and `lat.md/simulation.md`.
- Evidence rule: every finding cites a file/symbol pair with its live-caller chain, or a fixed-input/fixed-seed probe. No test suite was run (operator constraint).

## Verdict

**Partially ready - the milk cash path is real, but the spoilage half of the cold-chain story and the season-scale evidence are not.**

What is genuinely live: herd SCC and milk components are derived from persisted state every Night, `milkSettlementMultiplier` (which calls `sccPriceAdjustmentCentsPerCwt`, `butterfatPriceAdjustmentCentsPerCwt` and `proteinPriceAdjustmentCentsPerCwt`) is persisted on each collected lot, and `sellLivestockProduct` settles that multiplier into a real cash or receivable posting. Caller-supplied prices are rejected. Tank warmth is priced too, through the dump share and the Night full-dump loss.

What is not real: the documented cold-chain spoilage term cannot reduce cash on any sale that the same handler admits; milk grade is a display label with no settlement effect; the catalog milk price (42c/lb = $42/cwt) contradicts the calibrated Class III base ($18.50/cwt) that every component/SCC adjustment is normalised against; raw milk in inventory never ages; and the only "dairy" lifecycle driver calls `manage_livestock inspect` and never milks or sells, so no fixed-seed 365-day dairy evidence exists.

## Stage documents

1. [01-orientation.md](./01-orientation.md) - what the agent can see before sale: components, SCC, grade, cold chain.
2. [02-component-pricing.md](./02-component-pricing.md) - `milkComponentPricing`: do butterfat/protein change the payable amount?
3. [03-scc-adjustment.md](./03-scc-adjustment.md) - `sccPriceAdjustmentCentsPerCwt` callers and whether an SCC tier changes cash.
4. [04-milk-grade.md](./04-milk-grade.md) - `milkGrade` / `milkSettlementMultiplier`: are grades applied at settlement?
5. [05-spoilage.md](./05-spoilage.md) - `milkSpoilageShare`: does a cold-chain break become lost volume and money?
6. [06-product-sale.md](./06-product-sale.md) - `sellLivestockProduct`: engine quote used, caller prices rejected.
7. [07-milk-and-block.md](./07-milk-and-block.md) - `milkAndBlock`: milk output and block reasons, and whether both settle.
8. [08-settlement-and-evidence.md](./08-settlement-and-evidence.md) - does value land in cash, receivables, NAV or buyer standing over a year?

Cross-stage severity ranking and exact fixes: [findings-and-fixes.md](./findings-and-fixes.md).

## Probes recorded in this run

- **P1** - fixed-seed registry probe (`seed: '1'`, `createRun` + `availableToolsForState`): `sell_product` is available on the opening farm, **not** available with a raw milk lot and no herds, and available again with a `processed_*` lot. See [findings-and-fixes.md](./findings-and-fixes.md#probes).
- **P2** - fixed-input pure-function probe of `milkSettlementMultiplier`, `milkGrade`, `milkSpoilageShare`, `milkAndBlock`: components/SCC move the multiplier, and spoilage is only positive at tank temperatures the sale gate refuses.
- **P3** - fixed-input probe of the payable cap: `milkSettlementMultiplier` returns 1.277 while `milkOutletBlock` publishes a 1.25 ceiling.
