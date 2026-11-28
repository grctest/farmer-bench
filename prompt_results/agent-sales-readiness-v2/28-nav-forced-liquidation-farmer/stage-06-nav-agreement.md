# Stage — NAV agreement

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Do `computeNav` and `forcedLiquidationNav` use consistent buckets?

## Sources consulted (re-run)

`scoring.ts#navCore`, `computeNav:757`, `forcedLiquidationNav:949`, `assembleNav`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

WORKS — one `navCore` fold and one haircut application per bucket; reconciliation drift stays under a cent.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
