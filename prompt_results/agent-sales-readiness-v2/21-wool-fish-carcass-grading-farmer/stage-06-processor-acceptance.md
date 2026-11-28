# Stage — Processor acceptance

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Does rejection or yield dockage reduce cash?

## Sources consulted (re-run)

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`; `tools/registry/markets.ts:1288-1345`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — rejection returns `DELIVERY_REJECTED` before any receivable; accepted loads settle through transport and standing multipliers.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
