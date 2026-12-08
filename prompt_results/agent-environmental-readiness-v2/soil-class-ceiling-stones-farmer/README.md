# Soil-class ceiling stones farmer readiness audit

Narrow-lens audit of FarmBench agentic readiness: inherent soil grading - class yield ceilings, wet compaction, stone damage and stale lime - sets a production ceiling no management can erase, over a full 365-day season through the public tool surface.

- Seed: `--seed 1` (fixed-seed reasoning; no live model provider invoked).
- Scope: inherent soil grading only. No irrigation hardware, pest control, grain marketing or livestock.
- Docs read: `README.md`, `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/land-water.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Verdict

**Partial -> Partial.** The class table is catalog-backed and applied at whole-field planting, compaction and stone dockage reach harvest settlement, and lime staleness is tracked. But zoned planting hardcodes `soilClassMultiplier: 1`, and harvest grading passes `soilClass: undefined`, so on the zoned fields every realism run opens with, the class ceiling is bypassed. The enhancement pass confirmed the zoned bypass and found that zoned harvest applies no soil-grading factor at all and zoned planting applies no compaction uplift; the earlier observation gap (M-2) was invalidated.

## Finding counts

- Original: Critical 0 - High 1 - Medium 2 - Low 2
- Enhancement pass: confirmed 1 - corrected 3 - invalidated 1 - new 2
- Enhanced: Critical 0 - High 2 - Medium 1 - Low 3 (plus 1 invalidated)

## Stage documents

1. [Soil class orientation](stage-1-soil-class-orientation.md)
2. [Class yield ceiling on the crop plan](stage-2-class-ceiling.md)
3. [Wet-ground compaction uplift](stage-3-compaction.md)
4. [Stone damage and bruise dockage](stage-4-stones.md)
5. [Stale lime ceiling drag](stage-5-stale-lime.md)
6. [Profit](stage-6-profit.md)

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
