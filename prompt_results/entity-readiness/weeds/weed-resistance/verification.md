# Verification record — Weed-tool ladder and resistance

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`). Claims `source-verified` unless labelled.

## Docs read

`lat.md/crops.md#Soil`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md#Pest pressure` (explicitly documents the live `projectResistanceTrajectory` chain at line 47), `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, current-map docs and root `README.md`/`CHANGELOG.md`. Excluded tests/cache/plans/deferred.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `resistanceFactorAfterSpray` | `application-constraints.ts:1516-1543`; `agronomy.ts:392`, `spatial-nutrients-spray-health.ts:861` | two live callers; trip 2, underdose +0.15, tank-mix +0.05 |
| `projectResistanceTrajectory` | `pests.ts:815`; `agronomy.ts:332` | live settlement seed (WD-02) |
| `fieldMoaResistance` | `agronomy.ts:300-338`, consumed `:1146` | capped 0.5 yield penalty + spray gate |
| `WEED_TOOL_ECONOMICS` | `application-constraints.ts:1428-1451` | engine constants (WD-04) |
| `plantBackMet` / `spray_plant_back` | `application-constraints.ts:259`; `compliance.ts:732,757` | label-based only (WD-01) |
| `projectWeedSeedbank` | `soil.ts:1159`; `observability.ts:427` | advisory reader (WD-03) |

## Trace chain

`TOOL_REGISTRY` (`spray_field`, weeding tools, `scout_field`) → work order → `runTick` → `agronomy.ts#fieldMoaResistance`/`weedCompletionCharges` → settlement + spray gate → `buildObservation` → `postLedgerEntry` → invariants.

## Evidence classes / not probed

`source-verified` for symbols above; `committed-artifact` for root baseline/prior packs; `historical` for stale advisory premises; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/spatial-nutrients-spray-health.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 3 prior finding(s) resolved, 2 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
