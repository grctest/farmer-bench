# 34 - Forward HTA min-price farmer

Sales/valuation audit of the forward-contract lens: **four contract variants settle at locked, spot, spread or floor price with moisture gates and shortfall buybacks**.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The four variants are real and settle differently: `forward` pays the stored offer price, an unpriced `hta` floats at delivery spot while a priced HTA pays its locked price, `basis` pays delivery spot plus the bounded basis, and `min_price` pays the better of its floor and delivery spot (`src/farmbench/engine/marketing-contracts.ts:1120-1133`). `contractPricingType` resolves the stored variant (`src/farmbench/engine/markets.ts:248-252`), `priceHtaContract` is exposed as `price_hta` (`src/farmbench/tools/registry/markets.ts:669-686`), and settlement posts real cash or a receivable (`marketing-contracts.ts:853-1021`, `:1260-1497`).
- The defects are that some published fee bands are never charged, the shortfall payable/lien evidence is partly cosmetic, and moisture rejection can corrupt the contract's delivered bookkeeping.
- Totals: **0 High, 5 Medium, 4 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Signing | [stage-02-signing.md](stage-02-signing.md) |
| 3 Fees | [stage-03-fees.md](stage-03-fees.md) |
| 4 Variant pricing | [stage-04-variant-pricing.md](stage-04-variant-pricing.md) |
| 5 Moisture gates | [stage-05-moisture-gates.md](stage-05-moisture-gates.md) |
| 6 Settlement | [stage-06-settlement.md](stage-06-settlement.md) |
| 7 Shortfall | [stage-07-shortfall.md](stage-07-shortfall.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no probe was run and no runtime result is claimed**. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
