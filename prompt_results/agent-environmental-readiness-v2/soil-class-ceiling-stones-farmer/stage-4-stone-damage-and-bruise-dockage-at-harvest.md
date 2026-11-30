# Stage 4 — Stone damage and bruise dockage at harvest

Stones must damage work and dock harvest quality.

## What works
`stoneDamageProbability` and `stoneBruiseDockagePct` (`src/farmbench/engine/soil-grading.ts:240-246`) drive equipment damage and quality loss; `crop-completion-harvest.ts:226-259` charges stone repair cost/time and `:612-628` applies dockage via `stoneQualityFactor` (`soil-grading.ts:459`). Observation publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct` and `stoneAfterPick`/`stoneBruiseRiskAfterPickPct` (runtime probe). `stone_pick` is handled at `tools/registry-work-orders.ts:351`.

## What is broken or missing for an agent
There is no dedicated `pick_stones` tool; stone removal is a generic work-order operation. The agent sees the after-pick risk fields but must discover the operation from the work-order surface.

## Fix
Add a `pick_stones` alias tool or document the operation in `lat.md/tool-catalog.md#Field and animals` (`findings-and-fixes.md#F4`).

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is functional: `stoneDamageProbability`/`stoneBruiseDockagePct` (`soil-grading.ts:240-246,459`) drive real repair cost and quality dockage (`crop-completion-harvest.ts:226-259,612-628`). Only discoverability remains — no dedicated `pick_stones` tool (F3).
