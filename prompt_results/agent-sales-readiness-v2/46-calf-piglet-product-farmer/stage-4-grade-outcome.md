# Stage 4 — Grade outcome

`gradeMultiplier`: does young-stock grade change the quote, and does it reach settlement?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Grade multiplier | `market-sale-paths.ts#gradeMultiplier` | source-verified | Works |
| Lot quality fold | `registry-livestock-sales.ts` `lotQualityMultiplier` (559-583) | source-verified | Works |
| Product quality clamp | 575-583 (0.25..1.5) | source-verified | Works |
| Applied to revenue | 1102-1109 (`productQualityMultiplier`) | source-verified | Works |
| Caller grade ignored | 410-433 (`grade`, `netPriceMultiplier` ignored) | source-verified | Works |

## Trace

Each lot's settled grade (or processing-quality grade for meat-chicken) is folded to the minimum `gradeMultiplier`, clamped with honey/egg multipliers, and multiplied into base revenue. A caller-supplied `grade` is reported as ignored, never used.

## Agent view

- **Works:** grade moves cash, not just the response.
- **Broken:** for `piglet` and `beef-calf` there is no processing-quality path analogous to meat-chicken, so the grade authority is the lot label; a label written by a non-authoritative source is not cross-checked.
- **Fix:** stamp product grade at lot creation from herd/processing state, as meat-chicken does.
