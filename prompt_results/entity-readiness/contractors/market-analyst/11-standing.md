# Stage 11 - Standing and reputation

**Result: Fully functional, standing-neutral by design.** Buying analyst advice
moves no buyer or counterparty standing: there is no analyst counterparty key,
no `counterpartyKind` classification and no reputation writer in the advice path.
Buyer-reputation guidance reads the real persisted standing graph and its bands;
its only effect is display. This neutrality is explicitly flagged here as the
prompt requires.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 11.1 | `COUNTERPARTY` has 15 ids and none is the analyst; the analyst is not a reputation counterparty. | source-verified | `src/farmbench/engine/reputation.ts#COUNTERPARTY` lines 16-40 | Pass (flagged neutral) |
| 11.2 | `counterpartyKind` classifies co-op, NPC, buyer, supplier, landlord, labour or unknown; no analyst id is classified. | source-verified | `src/farmbench/engine/negotiation.ts#counterpartyKind` lines 32-67 | Pass (flagged neutral) |
| 11.3 | Buying advice calls no `adjustReputation`/standing writer and returns `standingEffect: 'none'` on every path. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 339, 746; `src/farmbench/engine/market-advice.ts` lines 97-98, 411, 564, 581, 608, 614, 641, 650, 707, 737 | Pass |
| 11.4 | `buyer_reputation` guidance reads real persisted standing (`reputationReport`) and maps it through the published band table, including `REPUTATION_TRUSTED_MIN_SCORE = 85`. | source-verified | `src/farmbench/engine/market-advice.ts` lines 293-303; `src/farmbench/engine/reputation.ts` lines 89-100, 460-490 | Pass |
| 11.5 | The claimed effect has a live caller only for display: no sale, negotiation or settlement path reads `standingBand` from an advice signal. | source-verified | grep for `standingBand` consumers; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` does not read it | Pass (advisory-only) |
| 11.6 | The `market_news` subscription and the analyst read do not alter the standing of any counterparty, including the elevator the agent later sells to. | source-verified | `src/farmbench/engine/info-subscriptions.ts`; `src/farmbench/engine/reputation.ts` has no advice writer | Pass |
| 11.7 | `REPUTATION_TRUSTED_MIN_SCORE` is exported and drives `reputationBand`, so the trusted band shown to the agent is the same band contractor/other counterparties use. | source-verified | `src/farmbench/engine/reputation.ts` lines 89-100 | Pass |

## Full trace

1. **Public surface.** `get_advice {source:'market_analyst', topic:'buyer_reputation'}`.
2. **Registration/availability.** Phase `*`, no gate.
3. **Handler.** `adviceTopicTruth` selects the elevator reputation record and its band.
4. **Engine mutation.** None to reputation; only the fee/read/info counters.
5. **Scheduler/Night caller.** None for standing.
6. **Persisted state and invariants.** Reputation records are unchanged (committed test MA-05 compares the full report before and after).
7. **Observation/alert.** `standingBand` and `standingEffect: 'none'` are returned.
8. **Ledger/NAV settlement.** Reputation is not valued into NAV (`reputation.ts` header).
9. **Repeat.** Reads are idempotent with respect to standing.

## Findings in this stage

None. The absence of an analyst counterparty is recorded as an explicit
standing-neutral posture, not a defect.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Pass (advisory display only, as documented) |
| Observable and recoverable | Pass |
| Settled and durable | Pass |
| Repeatable and economical | Pass for standing |

## Stage verdict

Fully functional. The no-conflict and standing-neutral claims are honest and
source-verified; the buyer-reputation read is grounded in persisted standing and
cannot move a channel price.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
