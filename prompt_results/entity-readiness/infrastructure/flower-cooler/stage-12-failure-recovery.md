# Stage 12 — Failure modes and recovery


**Verdict: Not functional (source-verified).** The prompt's required guards are mostly inapplicable because no cooler exists; where an adjacent guard exists it is partial.

## Evidence matrix

| Guard | Status | Source |
|---|---|---|
| Insufficient cash for cooler build | N/A (no build tool) | stage 2 |
| Duplicate build | N/A | stage 2 |
| Over-capacity entry | absent | stage 3 |
| Failed cooler | absent | stage 7 |
| Warm hold | partial: warm lots decay, no refusal | flower-quality.ts:141-151 |
| Power/weather damage to cooler | absent | stage 7 |
| Out-of-window repair | absent | stage 7 |
| Cull-lot sale refusal | Pass: grade-aware sale | grade-discounts.ts:21 |

## Trace

The only working guard in this list is the market-side grade gate: a cull lot cannot settle at florist_a prices (`GRADE_DISCOUNTS`, stage 6). For a warm hold there is no refusal — the lot silently decays — so an agent can lose grade with no specific rejection or enabling tool. No path mints cash because no cooler money path exists at all. **F-C2/F-C3**.
