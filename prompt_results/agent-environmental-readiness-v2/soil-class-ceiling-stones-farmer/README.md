# Soil class ceiling stones farmer - agentic readiness audit

Overall verdict: **READY-WITH-CAVEATS** (source-verified; no runtime probe was authorized, so
runtime behavior is *not re-probed*). One High correctness finding (zoned stands bypass the
class ceiling).

Technical result: inherent soil grading is live and settlement-bearing on the whole-field path.
The class yield ceiling scales planting yield potential
(`src/farmbench/engine/crop-completion.ts:808`, `:1037`), wet-ground passes persist compaction
(`crop-completion.ts:1185`, `src/farmbench/engine/crop-operations.ts:1826`) that is priced at
harvest (`crop-completion-harvest.ts:700`), stone load drives harvester damage and bruise
dockage (`crop-completion-harvest.ts:269`, `:697`), and stale lime retains a 3% yield drag at
harvest (`soil-grading.ts:508`, `crop-completion-harvest.ts:714`).

Economic result: the levers reach NAV, but the persona's published lens never exercises class
ceiling or stale lime (`src/farmbench/runner/lifecycle-drivers-environmental.ts:817`), and the
scripted reference year is unprofitable on every published seed (`README.md:3`). Profit from
grading-aware management is not demonstrated.

Fixed setup for any future runtime probe (not run here): seed 1, current ruleset, canonical
opening, 365-day horizon, public tool surface only, no live model provider.

## Index

- [01-soil-class-orientation.md](01-soil-class-orientation.md) - stage 1: does the agent see class and the implied ceiling?
- [02-class-yield-ceiling.md](02-class-yield-ceiling.md) - stage 2: does the cap apply to settled yields?
- [03-wet-ground-compaction.md](03-wet-ground-compaction.md) - stage 3: wet work raises compaction and drags yield.
- [04-stone-damage-dockage.md](04-stone-damage-dockage.md) - stage 4: stones damage work and dock quality.
- [05-stale-lime-drag.md](05-stale-lime-drag.md) - stage 5: stale lime retains ceiling drag.
- [06-profit.md](06-profit.md) - stage 6: is grading consequential and does it pay?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact fixes and regression scenarios.

## Design anchors

- `lat.md/enterprise-economics.md#Varieties and soil grading` - class table, compaction, stones, lime.
- `lat.md/crops.md#Soil` - soil grading, compaction, lime, residues.
- `lat.md/precision-agronomy.md#Variable rate` - lime prescriptions, management zones.
- `lat.md/land-water.md#Crop history and rotation` and `#Drainage` - wet ground and history.
- `lat.md/tool-domains.md#Work-order tools`, `lat.md/tool-catalog.md#Field and animals`.

## Prompt-note reconciliation

- "Former H-1 (stale-lime drag unreachable) and class-ceiling provenance in `get_soil_report`
  are resolved; lime state reaches yield" - **verified**: `get_soil_report` publishes
  `soilClassYieldMultiplier` and `soilClassCeilingProvenance`
  (`src/farmbench/tools/registry/observability.ts:1085`-`1089`) plus lime staleness
  (`:1102`+), and `soilGradingQualityFactor` applies `limeStalenessYieldFactor`
  (`src/farmbench/engine/soil-grading.ts:557`).
- "[Medium] `buildObservation` still publishes bare `soilClass` and the lens never exercises
  class ceiling or stale lime" - **partly stale**: the observation now publishes
  `soilClass`, `soilClassMultiplier` and `evidenceStatus: 'provisional'` together
  (`src/farmbench/engine/observe-views.ts:2864`-`2866`). It still publishes only the raw
  `limeStatus` (`:3029`-`3031`), and the persona lens still prices `stoneLoad + N` rather than
  class or lime (`lifecycle-drivers-environmental.ts:817`-`822`).

## Scope and method

Source-only audit of `/workspace/farmer-bench` at HEAD. No app, dispatcher probe, model provider
or test suite was run. Every finding cites `file:line` and is source-verified.
