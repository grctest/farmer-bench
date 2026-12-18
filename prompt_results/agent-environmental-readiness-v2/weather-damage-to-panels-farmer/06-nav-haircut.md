# Stage 6 — NAV haircut

Question: does structure damage actually lower asset value and NAV, or is it cosmetic?

Status vs previous audit: the core answer is **working**; per-structure visibility is still
partial.

## What works

- **source-verified** `applyStructureWeatherDamage` lowers condition and resale together
  through `applyStructureConditionWrite`
  (`src/farmbench/engine/infrastructure-assets.ts:1338-1365`;
  `src/farmbench/engine/machinery.ts:540-552`) and returns `writeDownCents`.
- **source-verified** scoring prices the full-condition basis and applies exactly that
  condition write-down (`src/farmbench/engine/scoring.ts:426-458`), so net structures NAV
  equals the recorded resale. The `structures` bucket is collected once
  (`scoring.ts:784-796`) and carried into both bases.
- **source-verified** forced liquidation applies `structures: 0.5`
  (`scoring.ts:1047-1057`), and `get_nav_breakdown` now shows holding and forced components
  side by side (`src/farmbench/tools/registry/observability.ts:1437-1521`).
- **source-verified** a damaged structure is visible as degraded/blocked in the asset watch at
  or below `STRUCTURE_FAILED_CONDITION_PCT = 20`
  (`src/farmbench/engine/observe-views.ts:2570-2587`;
  `src/farmbench/engine/infrastructure-service.ts:27`).
- **source-verified** the `structure_condition` environmental lens proves a NAV delta between
  condition 100 and 10 (`src/farmbench/runner/lifecycle-drivers-environmental.ts:44-66,128-146`).

## Gaps

- **source-verified** The energy structure is a plain `StructureState`, not an
  `InfrastructureAssetState`, so `failedAssetStamp` and infrastructure service derates never
  apply to it; at condition 0 it is only derated in settlement and NAV. The asset watch does
  mark it blocked (condition <= 20), so this is an inconsistency between two status paths
  rather than an invisible failure.
- **source-verified** `get_nav_breakdown` reports the structures bucket but no per-structure
  line (condition-scaled resale, forced haircut, net), so an agent cannot see which panel or
  building drives the change without `get_structure_status`.
- **F5 [Medium]** The `structure_condition` lens is not part of the committed 120-lens
  artifact; the only committed panel lens is the synthetic power patch
  (`docs/reference/scripted-year-baseline.json:746`).

## Fix

- Publish a `structureNavBreakdown` (per structure: full basis, condition write-down,
  holding value, forced haircut, net) in `get_nav_breakdown`'s structures section.
- Either register energy structures as infrastructure assets or give them the same failed
  stamp used by `failedAssetStamp`.
