# Neighbour coffee (`neighbour_coffee`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-25-neighbour-coffee.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Verdict history: **Fully functional technically -> Fully functional technically**
(unchanged by the enhancement pass); economic result still not established.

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
| 7 | No price authority | Fully functional (evidence corrected) | cannot set the market price; a delivered price signal can move a `sell_spot` quote only inside the shared 100 bps cap (`market-advice.ts:513-547`, `markets-tool-sell-spot.ts:679`) - not "suggestion only" |
| 8 | Profit/invariants | Not established | free but unreliable; value depends on decisions |

## Findings

No material finding in the original audit. The free source is genuinely free in cash but not in owner time, exactly as the prompt specifies. Enhancement pass adds one Low finding:

### NB-N1 (Low, source-verified) - A staged read can be silently evicted from the pending queue, losing the 0.25 owner-hours already charged

**File / symbol:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`705-720`), `src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE` (`56`).

**Why:** the handler charges owner hours and then truncates the staged request list with `.slice(-MAX_PENDING_ADVICE)` (24). With 24 reads pending, buying one more silently drops the oldest staged signal even though its hours were charged. No cash is lost for this source, but the owner time is. The fix is shared with the market-analyst report (`MA-N2`): add a pre-charge `ADVICE_QUEUE_FULL` guard instead of evicting.

**Positive regression:** 24 pending + 1 read → `ADVICE_QUEUE_FULL`, no hours charged. **Negative regression:** 23 pending + 1 → accepted and delivered at `dueAt`.

Method: [verification.md](verification.md).

## Enhancement pass

Counts: **confirmed 7 · corrected 1 · invalidated 0 · new 1**. The stage-7
evidence was corrected (a price signal from this source can move a sale quote
inside the shared 100 bps cap); one new Low finding (`NB-N1`) was added. No
original claim was invalidated.
