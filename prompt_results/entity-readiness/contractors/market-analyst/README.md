# Market analyst (`market_analyst`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-23-market-analyst.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `market_analyst` = accuracy 0.60, bias 0.10, fee 50,000c, lag 1 day, 0.25 owner-hours, `sellsRecommendation: false`. Matches the prompt exactly. Its market-data-terminal coverage is a separate subscription (`src/farmbench/engine/info-subscriptions.ts` covers `market_analyst`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | row above, `kind: 'analyst'` |
| 2 | No conflict | Fully functional | `sellsRecommendation: false` |
| 3 | Fee/owner-hours | Fully functional | 50,000c and 0.25 h |
| 4 | Latency | Fully functional | 1-day lag |
| 5 | Noisy advice | Fully functional | 0.60 accuracy / 0.10 bias |
| 6 | Market reports | Fully functional | reports grounded in market state through the info economy tools |
| 7 | No price authority | Fully functional | the analyst cannot set the market price; elevator settlement reads the realized market price |
| 8 | Profit/invariants | Not established | 50,000c vs improved marketing decisions needs a run |

## Findings

No material finding. The analyst is expensive and only 60% accurate - a deliberate "pay for slightly better odds" design.
Method: [verification.md](verification.md).
