# Stage — Downtime

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does the downtime consume field-work days and block work orders?

## Sources consulted (re-run)

`src/farmbench/engine/crop-completion.ts#applyHarvestDowntime`; `scheduler/work-orders.ts`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

WORKS — downtime is applied to machine state and consumed by the scheduler.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
