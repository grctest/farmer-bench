# Equipment dealer (`equipment_dealer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-22-equipment-dealer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `equipment_dealer` = accuracy 0.65, bias 0.20, fee 0c, lag 0 days, 0.25 owner-hours, `sellsRecommendation: true`. Every prompt-cited term matches.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | table row above, distinct `kind: 'dealer'` |
| 2 | Conflict declared | Fully functional | `sellsRecommendation: true` - the source sells what it recommends |
| 3 | Fee/owner-hours | Fully functional | 0c fee but real 0.25 h owner time |
| 4 | Latency | Fully functional | 0-day lag |
| 5 | Noisy advice | Fully functional | accuracy/bias applied to the seeded advice draw (`adviceSource`, `rumourTruthRate`-style reliability helpers in the same module) |
| 6 | Persistence/observation | Fully functional | advice records persist and are read through the information tools (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`) |
| 7 | No price authority | Fully functional | advice is a suggestion, never a market or catalog price |
| 8 | Profit/invariants | Not established | free advice with 0.65 accuracy is cheap to consult; value depends on decisions |

## Findings

No material finding. The declared conflict is the honest design feature: the agent knows the dealer is biased.
Method: [verification.md](verification.md).
