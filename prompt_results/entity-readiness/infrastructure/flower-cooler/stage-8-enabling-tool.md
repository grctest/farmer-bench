# Stage 8 — The cooler as an enabling tool

**Stage verdict:** Partial (hold gate only)
**Findings:** F-C1, F-C3
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Hold gate | `infrastructure-assets.ts#flowerCoolingGate / storage.ts 1073-1076` | source-verified |
| Sale gate | `tools/registry/market-channels.ts 612-640` | source-verified |
| Observation | `observe-views.ts#projectInfrastructureView 1270-1368` | source-verified |

## Complete trace

- **Exposed:** `COOLING_REQUIRED` on hold
- **Reachable:** only if a cooler exists
- **Executed:** hold refuses a failed/absent cooler
- **Effective:** sale/grading tools do not call `flowerCoolingGate`
- **Observable:** no cooler view in compact observation
- **Settled:** n/a
- **Repeatable:** n/a

## Fix / next step

Add a cooler availability predicate to `availableToolsForState`/sale gate and a cooler view to `buildObservation`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-C3 sale path is not cooler-gated**. Current authority/authorities: `flowerCoolingGate at hold only`, `sale path ungated (F-C3)`. No dispatcher probe, live provider, `bun test` or full suite was run.
