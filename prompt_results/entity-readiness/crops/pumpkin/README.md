# pumpkin - FarmBench individual-entity readiness audit

Entity: `pumpkin` ("Pumpkins"). Prompt: `prompts/plan-prompt/crops-09-pumpkin.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the strongest pollination effect, contract-gated/strict sale
  path, real hand-harvest crew cost (3 crew, 8 h/ac, 12,000c/ac) and a produce
  holding path with chilling injury below 10 C are live. No pumpkin-specific
  water-stress Ky entry exists, and the 0.85 stand is not applied to yield.
- Economic viability: **not established**; the catalog full-yield illustration is
  higher than the contract estimate and neither is a profitability claim.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | partially functional |
| 4 | Weather, pollination | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | fully functional |
| 11 | Storage / cool holding | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/pumpkin.json`: 1.5 lb/ac seed, 0.85 stand,
  ceiling 25,000 lb/ac, 4c/lb, N reference 100, `pollination_effect: "strong"`,
  flag `pollination_dependent`.
- `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin` binds
  crew, hours and cents per acre.
- `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` includes
  `pumpkin`.
- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` prices holding with a
  pumpkin chilling-injury share below 10 C.
