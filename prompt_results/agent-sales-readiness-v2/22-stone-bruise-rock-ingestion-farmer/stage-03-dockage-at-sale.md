# Stage — Dockage at sale

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does the bruise dockage reduce the price actually paid?

## Sources consulted (re-run)

`src/farmbench/engine/crop-completion.ts:1739,~2214`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

PARTIAL — the dockage reduces delivered quantity (hence cash), but no sale receipt echoes the dockage percentage, so the agent cannot verify the deduction.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Echo the dockage share and docked quantity in the sale payload.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
