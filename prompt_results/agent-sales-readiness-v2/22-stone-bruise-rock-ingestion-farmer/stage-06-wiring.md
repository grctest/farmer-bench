# Stage — Wiring

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Are the stone and rock helpers called at harvest, not just exported?

## Sources consulted (re-run)

`src/farmbench/engine/crop-completion.ts:1739,1897,1907,2447,2497`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

WORKS — the suspected dead wiring is stale: both helpers are live at harvest with quantity, ledger and machine-state effects.

## Findings

No open finding at this stage.

## Fix pointer

No change; keep regression coverage.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
