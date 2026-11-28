# Stage — Orientation

Audit lens: Lot lineage and custody records should reduce sale risk and rejection.

## What this stage checks

Does `buildObservation` expose lot lineage, custody gaps and audit status?

## Sources consulted (re-run)

`src/farmbench/engine/observe-views.ts:678-679,960`; `observe.ts:1432,1747`

Design intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

## Verified result

FIXED / WORKS — `saleableLots` now populates `traceable` from `traceabilityComplete(lot)` and `provenanceLotId` from `traceabilityLotId(lot)`; chain records and lineage are surfaced. The former F-03 is resolved.

## Findings

No open finding at this stage.

## Fix pointer

No change; retain the population assertions.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
