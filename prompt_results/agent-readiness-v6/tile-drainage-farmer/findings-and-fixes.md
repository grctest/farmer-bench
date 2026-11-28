# Findings and fixes — tile-drainage-farmer

Current-source snapshot; fixes and regressions are proposed, not applied or executed. Every claimed gap was re-verified against current source.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| M-63-1 | Medium | 4 | A storm blowout auto-creates an unbound `construct` work order with `effectData.kind: 'repair_tile'` (no machine/operator) and no `repair_tile` activation alias. The direct `repair_tile` tool is the only actionable path, and the pending order suppresses further blowout rolls while leaving drainage throttled. | src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil (lines 131-195); src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder; src/farmbench/tools/registry-work-order-activation.ts (no repair_tile alias); src/farmbench/tools/registry/infrastructure.ts#repair_tile | Bind a state-derived machine/owner when creating the repair order, or add a `repair_tile` activation alias that brings an unbound order to `active` and charges the engine-derived cost once. | A blowout order auto-binds an owner and reaches completion with one debit. | With no free machine the order stays `proposed` with an enabling tool and no cash is charged; duplicate orders are not created. |
| M-63-2 | Medium | 6, 7 | No drainage workable-days or persona NAV counterfactual is published; the reference baseline is dated evidence and seed 1 is unprofitable, so trafficability economics are unmeasured. | src/farmbench/runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS (no drainage lens); docs/reference/scripted-year-baseline.json (committed-artifact) | Add a paired tiled-vs-control lens with workable-day and NAV deltas on a profitable seed and a reviewed floor. | A tiled arm shows a positive workable-days/NAV delta. | A blocked-outlet arm shows a non-positive delta and the check fails closed. |

Severity tally: Medium 2. Total 2.

## Now fixed / resolved since the prior deliverable (verified in current source)

- **L-63-1 (Low → resolved):** `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (used by `buildObservationContext`) now populates `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` from `field.drainage`. The prior "declared but never filled" gap is closed.
- **TD-01 (unbounded design):** `install_tile` validates against `TILE_DESIGN_BOUNDS` (spacing/depth/coefficient) — remains closed.
- **TD-03 (dead Night helpers):** `drainageNightEffects` is called from `src/farmbench/engine/automation.ts#runNightAutomations` (line 212) — remains closed.
