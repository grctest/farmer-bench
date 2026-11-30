# Verification record — Weed seedbank

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`). All claims `source-verified` direct reads unless labelled.

## Docs read

`lat.md/crops.md#Soil` (weed seedbank, carryover, advisory projection), `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, plus current-map docs and root `README.md`/`CHANGELOG.md`. Excluded tests/cache/plans/deferred.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `advanceWeedSeedbank` | `soil.ts:1135-1157`; `agronomy.ts:956` | live writer; (0.06/0.01)×days −0.18 −0.05×days, clamped 0..1 |
| `projectWeedSeedbank` | `soil.ts:1159-1206`; `observability.ts:427` | advisory reader only; no settlement write (WD-03) |
| `decayHerbicideCarryover` | `soil.ts:1210-1225`; `agronomy.ts:968` | live Night writer |
| `resistanceFactorAfterSpray` | `application-constraints.ts:1516-1543`; `agronomy.ts:392`, `spatial-nutrients-spray-health.ts:861` | two production callers |
| `projectResistanceTrajectory` | `pests.ts:815`; `agronomy.ts:332` | live settlement seed (WD-02) |
| `WEED_TOOL_ECONOMICS` | `application-constraints.ts:1428-1451` | engine constants (WD-04) |
| `fieldMoaResistance` | `agronomy.ts:300-338` | consumed at `:1146` (capped 0.5) and spray gate |
| invariants | `state/invariants.ts`, `invariants-extra.ts` | weed state validated |

## Trace chain

`TOOL_REGISTRY` (`scout_field`, spray tools) → `invokeTool` → work order → `runTick` → `agronomy.ts` Night pass (`advanceWeedSeedbank`, `decayHerbicideCarryover`, `fieldMoaResistance`, `weedCompletionCharges`) → `buildObservation` (`weedRiskView`) → `postLedgerEntry` → `assertStateInvariants` → year boundary persistence.

## Evidence classes / not probed

`source-verified` for symbols above; `committed-artifact` for root baseline/prior packs; `historical` for stale 'advisory-only'/'no caller' premises; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/spatial-nutrients-spray-health.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 2 prior finding(s) resolved, 2 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
