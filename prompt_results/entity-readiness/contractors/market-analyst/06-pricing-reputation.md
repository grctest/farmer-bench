# Stage 6 - Pricing and reputation

**Result: Partially functional.** The fee is fixed, caller-proof and posted
exactly once; the no-conflict flag is honest and advice is standing-neutral; a
failed request never mints cash back. The defects are economic and semantic: the
accuracy/bias pair does not price what its label claims (MA-106), and the
24,000c/year `market_news` subscription strictly dominates the 50,000c per-read
fee (MA-107).

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 6.1 | The 50,000c fee comes from the published source row; no caller argument sets it. `costCents` is not in the declared schema and the handler never reads it. | source-verified | `src/farmbench/engine/info-network.ts` line 117; `src/farmbench/tools/registry/info-advice.ts` lines 247-271, 274-280, 446-451 | Pass |
| 6.2 | The fee posts once per committed successful request to `professional_fees`/`cash`, and cash is recomputed from the same ledger. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 628-647, 686-690; `src/farmbench/engine/ledger.ts` line 117, `#postLedgerEntry` line 150, `#accountBalanceCents` line 418 | Pass |
| 6.3 | Rejection paths (invalid topic, unknown source, unknown crop, duplicate, insufficient cash, no operator) all return before the ledger posting. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 345-360, 436-445, 460-472, 481-498, 499-510 | Pass |
| 6.4 | A failed request never mints cash back: there is no refund path; a rejection leaves the ledger untouched. | source-verified | same branches; no refund symbol under `src/farmbench` | Pass |
| 6.5 | No-conflict is honest: `sellsRecommendation: false`, `adviceConflictDiscount` returns 1, and there is no analyst counterparty that could profit from the recommendation. | source-verified | `src/farmbench/engine/info-network.ts` lines 113-121, 478-482; `src/farmbench/engine/reputation.ts#COUNTERPARTY` lines 16-40 | Pass |
| 6.6 | Accuracy 0.60 and bias 0.10 shape the observation: accuracy scales the noise, bias shifts the value. | source-verified | `src/farmbench/engine/info-network.ts#adviceObservation` lines 429-468 | Pass |
| 6.7 | The published accuracy comment ("probability that the source's read is directionally right") is not a directional hit rate: no direction draw and no hit/miss ledger exist. | source-verified | `src/farmbench/engine/info-network.ts` lines 25-26 versus 442-446 | Fail (MA-106, Medium) |
| 6.8 | Buyer-reputation guidance cannot override a channel price: it is a display band derived from persisted `reputationReport`; no sale path reads a reputation signal. | source-verified | `src/farmbench/engine/market-advice.ts` lines 293-303; `src/farmbench/engine/reputation.ts#reputationReport` lines 460-490; no consumer of `standingBand` | Pass (advisory-only) |
| 6.9 | The 24,000c/year `market_news` subscription covers `market_analyst`, waives the fee, cuts lag by 1 day and multiplies noise by 0.65 - cheaper than one read and strictly better on lag and fidelity. | source-verified | `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` lines 32-45; `#advisedVisitCostCents` lines 176-186; `#advisedLagDays` lines 194-208 | Fail (MA-107, Medium) |
| 6.10 | Buying advice never moves buyer or counterparty standing: every result carries `standingEffect: 'none'` and no reputation writer is called. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 339, 746; `src/farmbench/engine/market-advice.ts` lines 97-98, 411 | Pass (standing-neutral) |
| 6.11 | The +/-1% sale cap is source-blind: a 25,000c vet read or a free neighbour read reaches the same clamp, because the cap is a global constant. | source-verified | `src/farmbench/engine/market-advice.ts` line 65, lines 546-554; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 701-704 | Fail (MA-108, Medium) |

## Full trace

1. **Public surface.** `get_advice {source:'market_analyst', topic, crop_id}`;
   `subscribe {subscriptionId:'market_news'}`.
2. **Registration/availability.** Both phase `*`; `subscribe` is reachable on day
   1 with 10,000,000c opening cash.
3. **Handler.** `visitCostCents = advisedVisitCostCents(...)`; with an active
   covering subscription the visit is free, otherwise 50,000c.
4. **Engine mutation.** Ledger post; cash set from `accountBalanceCents`.
5. **Scheduler/Night caller.** None for the fee; the read is delivered by
   `advanceAdviceNight`.
6. **Persisted state and invariants.** The ledger balances and cash equals
   `finance.cashCents` (`src/farmbench/engine/state/invariants.ts` lines 247-251).
7. **Observation/alert.** `costCents`, `publishedCostCents`,
   `subscriptionWaiver`, `conflictOfInterest`, `accuracy`, `bias`.
8. **Ledger/NAV settlement.** Cash -50,000 (or 0), professional-fee expense
   +50,000; NAV -50,000 in the same tick through `computeNav`'s cash mark
   (`src/farmbench/engine/scoring.ts` line 839).
9. **Repeat.** The fee repeats per day/topic/crop; the subscription waives it
   for a year.

## Findings in this stage

- **MA-106 (Medium)** - accuracy is a noise scale, not a directional hit rate.
- **MA-107 (Medium)** - the subscription dominates the per-read fee.
- **MA-108 (Medium)** - the cap is source-blind, so the analyst's edge over a
  free source is small.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Partial (fee real; advice quality weakly differentiated) |
| Observable and recoverable | Pass (all terms published) |
| Settled and durable | Pass |
| Repeatable and economical | Partial (MA-107, MA-108; stage 12) |

## Stage verdict

Partially functional. Pricing and posting are sound and caller-proof, the
no-conflict and reputation posture is honest, and failures never mint cash. The
economic design is where it fails: the subscription is cheaper than one read,
and the +/-1% cap makes the 0.60/0.10 pair almost interchangeable with cheaper
sources.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
