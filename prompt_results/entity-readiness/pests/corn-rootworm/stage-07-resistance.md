# Stage 7 — Resistance across seasons

## Scope

`resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`; `projectResistanceTrajectory` stays advisory; repeated same-mode sprays on corn/corn_early persist a real penalty.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix `+0.05` | `application-constraints.ts:1800-1835` | `source-verified` |
| Live reconstruction | `fieldMoaResistanceDetail` replays completed `spray_field` orders (prior-year and current-year) through `resistanceFactorAfterSpray`, resetting the same-mode streak at year boundaries, relieving on mechanical weed passes | `agronomy.ts:627-756` | `source-verified` |
| Live penalty | `Math.min(0.5, fieldMoaResistance(...))` passed into `fieldPestQuality` as `sprayResistance`, lowering spray reset efficacy and the pest-quality ceiling | `agronomy.ts:1748, 2267, 1099-1113` | `source-verified` |
| Live gate | `RESISTANCE_SPRAY_GATE = 0.9` blocks another pass with `RESISTANCE_LIMIT` (via `sprayThresholdBlock`/`sprayResistanceDecision`) | `application-constraints.ts:1812`; `field-work-resistance.ts:32-36, 227-235` | `source-verified` |
| Spatial path | zone completion bumps `resistanceByMoa[moa]` with `resistanceFactorAfterSpray` | `spatial-nutrients-spray-health.ts:866-878` | `source-verified` |
| Carryover | `priorYearSpraysByMode` reads completed orders from every prior year; work orders persist in state; `assertFieldChemicalState` bounds resistance 0..1 | `agronomy.ts:535-571`; `invariants.ts:745-768` | `source-verified` |
| Advisory-only | `get_spray_stop_status` publishes a 3-season `resistanceTrajectory` (`projectResistanceTrajectory`) | `observability.ts:3031` | `source-verified` |

## Trace

1. Spray completes (`status='complete'`, `lastProgressTick` set) with mode of action recorded by `withRecordedSprayMode` (`field-work-resistance.ts:44-68`).
2. Next tick `fieldMoaResistanceDetail` rebuilds per-MoA resistance, counting same-mode streak; a second same-mode pass increases resistance by `+0.1`, under-dose by `+0.15`, tank-mix conflict by `+0.05`.
3. Resistance feeds `fieldPestQuality` (reduces spray reset efficacy) and the booking gate (`RESISTANCE_LIMIT` at ≥ 0.9).
4. `assertFieldChemicalState` throws if resistance falls outside 0..1.
5. Advisory projection visible via `get_spray_stop_status`; `projectResistanceTrajectory` has no settlement caller.

## Verdict

**Functional (source-verified).** Repeated same-mode sprays persist a real penalty across seasons; the projection helper is advisory.

## Findings

- None open in this stage.
