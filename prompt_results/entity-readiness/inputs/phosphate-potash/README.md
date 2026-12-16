# fertilizer-p2o5 / fertilizer-k2o - FarmBench individual-entity readiness audit

Input: `fertilizer-p2o5` / `fertilizer-k2o`. Prompt:
`prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: both products are catalog-backed and `applyNutrients` moves
  P/K with the published runoff thresholds (P 12 kg/ha, K 90 kg/ha) and Liebig
  sufficiency. Runoff is charged only on managed fields, and a rate-above-max
  rejection is unregistered.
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
| 7 | Failure modes and recovery | partially functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/fertilizer.json` rows
  `fertilizer-p2o5`, `fertilizer-k2o`; `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`.
- `src/farmbench/engine/soil.ts#applyNutrients`, `#phosphorusPotassiumRunoffKgHa`.
