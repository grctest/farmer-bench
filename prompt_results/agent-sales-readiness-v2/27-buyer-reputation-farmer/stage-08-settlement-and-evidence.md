# Stage — Settlement and evidence

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 27, seed 3, deltaCents 224000); `lifecycle-drivers-environmental.ts:1210-1213`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

PARTIAL — committed lens is `neighbourLens('neighbour standing',95,15)`, not counterparty reputation; reputation mechanics are source-verified only.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Drive the lane from `COUNTERPARTY` scores and a default/blacklist event.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
