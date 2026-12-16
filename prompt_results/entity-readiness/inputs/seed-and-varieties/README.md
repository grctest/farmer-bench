# seed-* / variety ids - FarmBench individual-entity readiness audit

Input: seed SKUs and variety ids. Prompt:
`prompts/plan-prompt/input-07-seed-and-varieties.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the seed catalog has 17 `seed-*` SKUs plus 2 `plug-*` trays and
  the variety catalog has 13 ids; population and variety ranking are live, and
  ordering/deposit/delivery/lot creation/planting identity/at-most-once seed
  expense work. Variety coverage gaps, a stub realism seed table and duplicate
  variety ids remain.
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

- `src/farmbench/catalog/data/products/seed.json`: 19 rows
  (`seed-corn` ... `seed-sunflower_flowers`, `plug-cut_flowers`,
  `plug-sunflower_flowers`).
- `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`,
  `#seedRateSeedsPerAcre`; `src/farmbench/engine/varieties.ts#varietiesForCrop`,
  `#rankVarieties`.
- `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`,
  `#mintOrderedSeedLot`, `#isSeedProductId`.
