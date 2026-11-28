# Stage — Settlement and evidence

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 24, seed 3, deltaCents 14449); `lifecycle-drivers-environmental.ts:1191-1194`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

PARTIAL — committed lens is `marketLens('market.corn premium',555,300)`, a synthetic corn premium; welfare mechanics are source-verified only.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Replace with a herd-welfare counterfactual that calls `get_welfare_report` and a priced sale.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
