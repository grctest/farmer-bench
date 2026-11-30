# Stage 5 — Consequence

**Stage verdict:** Functional (economic not probed)
**Findings:** F-D2
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Trafficability | `tile-drainage.ts 413, 750-756` | source-verified |
| WFPS/leaching | `tile-drainage.ts 220, 306, 369` | source-verified |
| Observation | `observe-views.ts 1595-1605` | source-verified |

## Complete trace

- **Exposed:** work windows and yield read persisted soil/trafficability
- **Reachable:** drained field with standing crop
- **Executed:** soil-water pool drives WFPS/denitrification/leaching and trafficability gain
- **Effective:** retained water changes work windows and yield factors
- **Observable:** `buildObservation` discloses `outletBlocked`/`outletControl`
- **Settled:** one flux post per tick
- **Repeatable:** no fixed-seed season run

## Fix / next step

Run an authorized fixed-seed season to quantify yield/work-window value.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-D2 no fixed-seed controlled-vs-free comparison**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `computeNav (no fixed-seed comparison)`. No dispatcher probe, live provider, `bun test` or full suite was run.
