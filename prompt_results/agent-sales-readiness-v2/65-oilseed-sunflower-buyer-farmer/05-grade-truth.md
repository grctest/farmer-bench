# Stage 5 — Grade truth

Does the oilseed lot's stored grade price the sale, with no ornamental flower
grade leaking into the oil quote?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger deltas: `US No. 1` 2,000 lb +50,800 c; `US No. 2` 1,000 lb
+24,400 c; harvested `high moisture` 50,000 lb +1,120,000 c (gross 1,150,000 −
30,000 labour).

## Observed

| Lot grade | Stored grade read back | Settled price | Expected |
|---|---|---|---|
| `US No. 1` | `US No. 1` | `26 c/lb` | 25 × 1.02 = 25.5 → 26 |
| `US No. 2` | `US No. 2` | `25 c/lb` | 26 × (1 − 0.02) = 25.48 → 25 |
| `high moisture` (harvested) | `high moisture` | `23 c/lb` | 26 × (1 − 0.12) = 22.88 → 23 |

A caller-supplied `grade: "US No. 1"` on the `US No. 2` lot is echoed in
`ignoredArgs: ["grade"]` and the settled `grade` stays `US No. 2` at 25 c/lb.
A `grade`/`gradeId` pair on the `sunflower` lot is rejected at the dispatcher
schema boundary (HTTP-style `VALIDATION_ERROR` "must NOT have additional
properties") and echoed in `ignoredArgs`.

No ornamental grade is applied to the oilseed lot: `isFlowerLot` /
`persistedFlowerSaleGrade` do not match `sunflower`, and the price uses
`GRADE_DISCOUNTS` (`US No. 1` 0, `US No. 2` 0.02, `high moisture` 0.12, sample
0.15). The direct channel calls `directSaleEffectiveGrade` and then
`settledLotPriceCents`, so the stored grade is the one that prices the lot.

## Verdict

**Works.** Grade truth holds and the caller cannot launder an oilseed grade.

## Source symbols inspected

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`
- `src/farmbench/tools/registry/market-channels.ts` (`ignoredInputArgs` at 991)
- `src/farmbench/engine/crop-completion-harvest.ts` (grade selection at 1550)

## Findings

- No grade-truth defect on the live path.
- **LOW (F7, hardening):** `oil_crush` declares no `accepted_grades`, so the
  shared grade table would accept an unexpected ornamental label rather than
  rejecting it; no observed path emits one.
