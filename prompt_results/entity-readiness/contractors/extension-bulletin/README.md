# Extension bulletin (`extension_bulletin`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-26-extension-bulletin.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `extension_bulletin` = accuracy 0.78, bias 0.02, fee 0c, lag 3 days, 0.25 owner-hours, no conflict. Matches the prompt: the more accurate but slower free source.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | row above, `kind: 'extension'` |
| 2 | Zero-fee access | Fully functional | 0c fee, 0.25 h owner time |
| 3 | Latency | Fully functional | 3-day lag (slowest free source) |
| 4 | Noisy advice | Fully functional | 0.78 accuracy / 0.02 bias |
| 5 | Persistence/observation | Fully functional | advice read through the info tools |
| 6 | No price authority | Fully functional | suggestion only |
| 7 | Profit/invariants | Not established | free and fairly accurate; value depends on decisions |

## Findings

No material finding. The free sources form a deliberate trade-off curve - neighbour coffee (fast, unreliable), extension bulletin (slower, reliable), paid services (cost, accuracy).
Method: [verification.md](verification.md).
