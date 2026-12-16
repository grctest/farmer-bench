# mineral-mix / sheep-mineral - FarmBench individual-entity readiness audit

Input group: `mineral-mix` and `sheep-mineral`. Prompt:
`prompts/plan-prompt/input-11-mineral-mix-species-safety.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: both products are distinct catalog rows; cattle mineral on
  sheep is refused or assessed against the published copper limit; dose-based
  toxicity changes herd health and records a 28-day withdrawal that blocks sale;
  `sheep-mineral` is a clean recovery SKU. A same-day dose can be re-applied and a
  copper death drops herd value without a livestock write-off.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Catalog identity | fully functional |
| 2 | Purchase | fully functional |
| 3 | Species gate | fully functional |
| 4 | Toxicity and withdrawal | fully functional |
| 5 | Recovery | partially functional |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/feed.json#mineral-mix`, `#sheep-mineral`.
- `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL`,
  `#assessCopperPoisoning`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`,
  `#COPPER_DOSING_PER_HEAD_CAP`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
