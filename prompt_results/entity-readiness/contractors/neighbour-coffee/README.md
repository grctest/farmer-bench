# Neighbour coffee (`neighbour_coffee`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-25-neighbour-coffee.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `neighbour_coffee` = accuracy 0.55, bias 0.08, fee 0c, lag 1 day, 0.25 owner-hours, no conflict. Matches the prompt: the cheapest but least accurate source.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | row above, `kind: 'neighbour'` |
| 2 | Zero-fee access | Fully functional | 0c fee, real 0.25 h owner time |
| 3 | Latency | Fully functional | 1-day lag |
| 4 | Noisy advice | Fully functional | 0.55 accuracy / 0.08 bias - seed-driven rumour |
| 5 | Rumour helpers | Fully functional | `rumourTruthRate`, `RUMOUR_RELIABILITY`, `rumourReliability` in the same module |
| 6 | Persistence/observation | Fully functional | advice persists and is read through the info tools |
| 7 | No price authority | Fully functional | suggestion only |
| 8 | Profit/invariants | Not established | free but unreliable; value depends on decisions |

## Findings

No material finding. The free source is genuinely free in cash but not in owner time, exactly as the prompt specifies.
Method: [verification.md](verification.md).
