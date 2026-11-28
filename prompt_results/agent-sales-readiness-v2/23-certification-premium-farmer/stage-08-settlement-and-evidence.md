# Stage — Settlement and evidence

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 23, seed 3, deltaCents 13948); `lifecycle-drivers-environmental.ts:1184-1190`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

PARTIAL — committed lens is `marketLens('market.corn premium',560,300)`; the mechanic is source-verified but this lens is a synthetic corn premium.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Drive the lane from `apply_certification` → `resolveCertificationSale` and publish the seed-1 delta.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
