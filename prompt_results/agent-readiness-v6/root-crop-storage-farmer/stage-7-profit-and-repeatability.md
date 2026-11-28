# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Planting, tending, harvest, storage and sale tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second lot/cycle is reachable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night shrink, grade and sale settlement run from live callers. | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality | source-verified | Pass |
| Effective | Structure/inventory valuation and NAV are computed; F24-01 can suppress spoilage cost and inflate margin. | src/farmbench/engine/scoring.ts#computeDetailedNav / #scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Holding-window alert and enabling sale tool are published. | src/farmbench/engine/observe-views.ts | source-verified | Pass |
| Settled / durable | Invariants validated at commit; long-storage year boundary not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the loop is wired, but the free protection setting (F24-01) distorts storability economics and no runtime economics were probed.

## Findings touching this stage

- **F24-01 (High)** distorts realized spoilage and margin.

See [findings-and-fixes.md](findings-and-fixes.md).
