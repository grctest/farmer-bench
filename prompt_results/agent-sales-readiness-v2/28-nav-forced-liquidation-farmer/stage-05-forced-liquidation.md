# Stage — Forced liquidation

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Are haircuts applied to real proceeds?

## Sources consulted (re-run)

`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:778`, `#forcedLiquidationNav:949`; `engine/facade.ts:379`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

FAIL for realization — the table feeds NAV/scoring only; `sell_machine`, `sell_structure` and `sell_land` use catalog/resale/quote prices, not the haircut table.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Document haircuts as scoring-only or derive liquidation quotes from the same table.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
