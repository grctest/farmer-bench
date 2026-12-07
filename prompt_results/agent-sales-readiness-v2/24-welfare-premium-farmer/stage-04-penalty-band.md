# Stage 4 - Penalty band

Check that a score below 50 applies a real penalty at settlement, not just a label.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Penalty curve | `0.9 + (score / 50) * 0.1` for score < 50 | `src/farmbench/engine/livestock-welfare.ts:79-83` | source-verified |
| Applied at product sale | `welfareMultiplier` in revenue | `src/farmbench/tools/livestock/registry-livestock-sales.ts:953-954`, `:1102-1109` | source-verified |
| Band label | `poor`/`cruel` | `src/farmbench/engine/livestock-welfare.ts:67-74` | source-verified |

## Trace

A score of 0 yields 0.9x and 49 yields just under 1.0x, so the penalty is a real revenue haircut.
It is a discount, not a refusal, on the direct product outlet.

## Verdict

Fully functional.
