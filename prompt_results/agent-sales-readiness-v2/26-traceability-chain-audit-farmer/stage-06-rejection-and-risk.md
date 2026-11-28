# Stage — Rejection and risk

Audit lens: Lot lineage and custody records should reduce sale risk and rejection.

## What this stage checks

Does a traced lot differ from an untraced lot in rejection/cash?

## Sources consulted (re-run)

`food-safety.ts:254,310,334`; `registry-livestock-sales.ts#residueTestAcrossLots:631`

Design intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

## Verified result

WORKS at source level — failed tests post fines and dock buyer standing; no fresh dispatcher comparison was possible this run.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
