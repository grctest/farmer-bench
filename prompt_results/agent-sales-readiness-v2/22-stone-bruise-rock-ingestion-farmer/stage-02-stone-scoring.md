# Stage — Stone scoring

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Is a stony field's dockage computed and stored on the lot?

## Sources consulted (re-run)

`src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct:240`; `crop-completion.ts:127,1739`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

PARTIAL — `stoneBruiseDockagePct(stoneLoad)` is computed at harvest, but no `stoneBruiseDockagePct` lot field is written.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Stamp the computed share on the harvested lot.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
