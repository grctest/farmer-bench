# Stage — Orientation

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does `buildObservation` expose stone load, rock-risk zones and machine condition before fieldwork?

## Sources consulted (re-run)

`src/farmbench/engine/observe-views.ts:1736-1738`; `src/farmbench/engine/observe.ts:756-758`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

PARTIAL — `stoneBruiseRiskPct` and `stoneBruiseRiskAfterPickPct` are now published on the field view (an improvement since the prior audit), but trap engagement has no observation field.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01), [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Add trap state and the realized dockage share to the field/lot view.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
