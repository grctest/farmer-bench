# grape vineyard block - FarmBench individual-entity readiness audit

Entity: `grape` perennial block. Prompt: `prompts/plan-prompt/perennial-02-vineyard-grape.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: establishment, training, once-yearly prune/thin, a three-year
  bearing gate, bounded yield factor, grade-based harvest and lien-guarded sale are
  implemented; the block cannot sell fruit inside one 365-day run and NAV does not
  match the removal resale basis.
- Economic viability: **not established**; a three-year horizon makes this a
  capital/NAV play.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog exclusion, discovery | fully functional |
| 2 | Establishment and block creation | fully functional |
| 3 | Training system and crop load | fully functional |
| 4 | Dormant pruning and annual work | fully functional |
| 5 | Multi-year maturation and bearing gate | partially functional (horizon) |
| 6 | Yield factor mechanics | fully functional |
| 7 | Harvest and grade | not reachable in 365 days |
| 8 | Sale and outlet gates | not reachable in 365 days |
| 9 | NAV, value and removal | partially functional |
| 10 | Alerts and observation | fully functional |
| 11 | Failure modes and recovery | fully functional |
| 12 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.grape`: 700 chill
  hours, 3-year bearing, 2,200,000c/ac, 8,000 lb/ac, biennial 0.07, target load 70,
  prune 28,000c/ac, thin 26,000c/ac.
- `#harvestBlock` returns `NOT_BEARING` while age < 3; `#perennialBlockView` reports
  `bearsWithinHorizon`.
- `#sellPerennialFruitLot` prices from book value per unit under `lienSaleGuard`.
