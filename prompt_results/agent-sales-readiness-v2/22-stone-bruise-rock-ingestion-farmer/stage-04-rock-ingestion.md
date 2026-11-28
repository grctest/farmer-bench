# Stage — Rock ingestion

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does hitting rock without a trap cause real damage and repair cost?

## Sources consulted (re-run)

`src/farmbench/engine/harvest.ts#rockIngestionOutcome:414`; `crop-completion.ts:1898-1901,2446-2480,2494-2503`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

WORKS — untrapped rock rolls damage and posts a real repair entry; `trapEngaged` short-circuits damage.

## Findings

Linked findings: [F-01 (mitigation)](findings-and-fixes.md#f-01 (mitigation))

## Fix pointer

No change to damage path; add a public trap writer.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
