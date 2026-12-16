# fertilizer-n (nitrogen) - FarmBench individual-entity readiness audit

Input: `fertilizer-n` (Nitrogen, catalog price). Prompt:
`prompts/plan-prompt/input-01-nitrogen-fertilizer.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the product is catalog-backed, purchase posts once into
  inventory, application moves N into the soil pool with beta-shaped uptake, and
  split/incorporation retention is state-derived. Fallback schemas still
  over-advertise some keys and economics are not evidenced.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and catalog | fully functional |
| 2 | Purchase and inventory | fully functional |
| 3 | Application mechanics | fully functional |
| 4 | Best and worst use | fully functional |
| 5 | Enterprise interaction | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | fully functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/fertilizer.json#fertilizer-n`;
  `src/farmbench/engine/fertilizer.ts#isFertilizerProductId`,
  `#fertilizerNutrientApplication`, `#nitrogenRetentionForApplication`.
- `src/farmbench/engine/soil.ts#applyNutrients`;
  `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.
