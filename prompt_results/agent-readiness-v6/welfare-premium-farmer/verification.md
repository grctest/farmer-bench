# Verification - welfare-premium-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `welfarePremiumMultiplier` is applied on four sale/processing paths | source-verified |
| `farmMeetsWelfareStandard` gates certification and readouts, not every sale outlet | source-verified |
| Stale bedding is charged for every species and additionally for poultry | source-verified |
| `livestockSaleGate` runs before mutation at sale outlets | source-verified |
| Care feed requires a real lot and posts a balanced entry | source-verified |

## Not proved

- Dispatcher success of each husbandry/sale action (runtime).
- Whether the poultry double charge is intentional balance or a bug (needs owner confirmation).
- Profitability of welfare premiums on any seed.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: two identical herds, one cared for on schedule and one neglected; record welfare score, premium at sale, care cost and NAV over 365 days. Separately compare a layer and a cow with bedding aged 10 days to confirm the 0.25 vs 0.5 health debit.
