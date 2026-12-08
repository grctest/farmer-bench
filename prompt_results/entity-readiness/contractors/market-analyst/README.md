# Market analyst (`market_analyst`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-23-market-analyst.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Verdict history: **Fully functional technically -> Fully functional technically**
(unchanged by the enhancement pass); economic result still not established.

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

No material finding in the original audit. The analyst is expensive and only 60% accurate - a deliberate "pay for slightly better odds" design. Enhancement pass adds two:

### MA-N1 (Medium, source-verified) - `options` and `supply_shock` advice reads have no consumer, so they can never change a decision

**File / symbol:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`743`), `src/farmbench/engine/market-advice.ts#adviceTopicTruth` (`274-295`), `#adviceSalePriceMultiplier` (`513-523`), `#adviceBasisLockDecision` (`659`), `#adviceHtaDecision` (`668`).

**Why:** the tool advertises and sells the `options` and `supply_shock` topics and stages a delivered signal for them, but only price, basis and HTA signals have consumers: `adviceSalePriceMultiplier` at `tools/registry/markets-tool-sell-spot.ts:679`, `adviceBasisLockDecision` at `tools/registry/markets.ts:516`, and `adviceHtaDecision` at `engine/marketing-contracts.ts:756`. A grep finds no options or supply-shock decision consumer, and the result marks them `advisoryOnly: true` (`info-advice.ts:743`), so a 50,000c read on those topics is display-only.

**Fix:** either wire the delivered options/supply-shock signal into the marketing rails (an options floor/cap on `sell_spot` or a supply-shock-aware contract price) or stop selling those topics on the analyst and document them as report-only.

**Positive regression:** buying `options` advice produces a signal a rail reads (identifiable in a sale memo). **Negative regression:** an unknown signal ref still fails with `UNKNOWN_ID`; price/basis/HTA rails are unchanged.

### MA-N2 (Medium, source-verified) - A paid read can be silently evicted from the pending queue before delivery

**File / symbol:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`705-720`), `src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE` (`56`), `#advanceAdviceNight` (`357-371`).

**Why:** the handler charges the fee and owner hours, appends the staged request, then truncates with `.slice(-MAX_PENDING_ADVICE)` (24). The request keys are truncated the same way, and delivered signals are capped at 24 as well (`MAX_DELIVERED_ADVICE_SIGNALS`, `market-advice.ts:442-449`). An agent with 24 reads already pending who buys one more loses the oldest pending signal - the 50,000c was charged but the decision-usable signal is never delivered - and the dropped request key also re-allows the same read to be bought (and charged) again. An unconsumed delivered signal can be evicted the same way. There is no pre-charge capacity check.

**Fix:** reject with a specific `ADVICE_QUEUE_FULL` code and an enabling tool when `pendingAdviceRequests.length >= MAX_PENDING_ADVICE`, before charging; never evict a charged request.

**Positive regression:** 24 pending + 1 request → `ADVICE_QUEUE_FULL`, no fee posted. **Negative regression:** 23 pending + 1 → accepted and delivered at `dueAt`.

Method: [verification.md](verification.md).

## Enhancement pass

Counts: **confirmed 8 · corrected 0 · invalidated 0 · new 2**. All eight stage
rows and the source-profile claims re-verified against current source; two new
Medium findings were added (`MA-N1`, `MA-N2`). No original claim was
invalidated. Note for precision: a delivered `price` signal can move a
`sell_spot` quote inside the shared 100 bps cap (`market-advice.ts:513-547`); the
analyst still cannot set the market price, so stage 7 stays Fully functional.
