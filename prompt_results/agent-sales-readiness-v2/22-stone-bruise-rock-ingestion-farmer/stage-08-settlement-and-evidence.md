# Stage — Settlement and evidence

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 22, seed 3, deltaCents 418333); `lifecycle-drivers-environmental.ts:1177-1183`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

PARTIAL — the committed lens is `herdLens(HEALTHY, WEAK)`, a herd-health proxy unrelated to stone/rock; the real harvest mechanics are source-verified but not dispatcher-observed.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Replace with a stony-field harvest counterfactual; mark remaining proxies `proxy:true`.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
