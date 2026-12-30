# Stage 3 — Grade preservation

## Objective

Does the finished bouquet inherit the source flower grade, and do
`qualityAdjustedPriceCents` / `gradeMultiplier` keep a cull-input bouquet below
a sound-input bouquet?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe commands (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe4.ts
```

Observed grade ladder on live `sell_product` settlement:

| Source grade | Finished lot grade | Paid c/kg | Revenue (66.768 kg) |
|---|---|---|---|
| `florist_a` | `florist_a` | 4,200 | 280,426 |
| `florist_c` | `florist_c` | 3,276 | 218,732 |

`3,276 = 4,200 × (1 − 0.22)`, matching `GRADE_DISCOUNTS.florist_c = 0.22` via
`qualityAdjustedPriceCents`. The `processValueAddedBatch` output lot carries
`grade: "florist_a"` inherited from the raw lot (`finishedGrade` branch at
line ~1148), and the consumed value is haircut by `gradeMultiplier(source.grade)`.

Cull-input behaviour is stronger than a lower price: a `cull` bunch lot is
refused at processing with `QUALITY_REFUSED` and disposed (200 bunches, 5,000 c
disposal) because `cull` is in `UNSOUND_LOT_GRADES` (`food-safety.ts`). An
`unsound` raw lot returns clean `UNSOUND_LOT`. So a cull-input bouquet never
reaches pricing; grade ordering for marketable grades (`florist_a > florist_b >
florist_c`) is live and correct.

Source symbols inspected:

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (grade inheritance + `gradeMultiplier`, lines 1133–1155)
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` (line 438)
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (line 930)
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (flower grade branch, line 215)
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (line 561)
- `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (line 38)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 (seed 2 identical on the sound route)
- Outcome: **works** — grade is inherited and priced through the canonical
  discount table; a cull input is refused and disposed rather than priced.

