# Stage 6 — Pricing and reputation

## Question

Is the 50,000 ¢ fee fixed and not caller-adjustable? Do accuracy 0.60 / bias
0.10 shape the report? Is the no-conflict flag honest (the analyst does not
sell the commodity it recommends)? Can buyer-reputation guidance override a
real channel price? Does a failed request ever mint cash back?

## Result

Gate **Executed: pass**. Gate **Effective: partial** (F2 accuracy scaling of
basis). Evidence class: `source-verified`.

### Fixed, non-caller fee

- The fee is `source.costCents` (50,000) from
  `PUBLISHED_ADVICE_SOURCES`; the only zero-cost path is
  `advisedVisitCostCents(source.id, source.costCents, subscriptionRecords,
  current)` when an active subscription whose `coveredSourceIds` includes
  `market_analyst` exists (`market_news`, 24,000 ¢/year, `lagReductionDays: 1`).
- The closed `get_advice` schema lists no `costCents`, `feeCents`, `price` or
  `capBps`; a caller cannot reduce the fee. The committed test passes
  `costCents: 1` directly to the handler and confirms the charged amount is
  still 50,000 (`subscriptionWaiver: false`, `publishedCostCents: 50_000`).
- `paid_weather_service` / `crop_consultant` subscriptions do not cover the
  analyst (`coveredSourceIds` is source-specific), so no unrelated waiver.

### Accuracy and bias

- `adviceObservation` folds `bias` into the reported value multiplicatively
  and `accuracy` into the noise spread (`1 - accuracy`), both before and
  after delivery.
- `adviceQualityMultiplier('market_analyst')` = `0.60 - 0.10 = 0.50`, which
  scales the published `errorBand` (tighter for a cleaner source). The raw
  `accuracy` and `bias` are also echoed to the agent in the purchase response
  and in `observe.ts` `adviceSources`.
- `adviceConflictDiscount` returns 1 for the analyst (no conflict).
- Basis/HTA consumers additionally multiply the applied value by `accuracy`
  (`adviceContractDecision`). The basis side of that is F2.

### Honest no-conflict posture

- `market_analyst.sellsRecommendation` is `false`, and the handler publishes
  `conflictOfInterest: source.sellsRecommendation` (`false`).
- The analyst source does not sell a commodity it recommends: its only
  outputs are numeric observations, and `adviceScene` has no inventory link.
  Nothing in the analyst path credits a sale to the analyst or ranks its
  advice by commodity ownership.

### Buyer-reputation guidance cannot override a channel price

- The `buyer_reputation` topic returns an observation of
  `reputationReport(state)` (elevator record or first record), plus
  `standingBand: reputationBand(score)`. No settlement tool reads a
  `buyer_reputation` signal (stage 2), so it cannot displace the engine quote
  or `reputationPriceMultiplier`.
- `sell_spot` / contract settlement compute the buyer multiplier from
  persisted standing (`getBuyerStanding`) independently of any advice signal.

### Failed requests never mint cash back

- All guards (`UNKNOWN_ID`, `UNKNOWN_CROP`, `INVALID_TOPIC`,
  `DUPLICATE_ADVICE_REQUEST`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`,
  `STALE_ADVICE`) return before `postLedgerEntry` and return the original
  state.
- The only cash posting is one debit `professional_fees` / credit `cash` of
  `visitCostCents`; there is no refund branch.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Fee fixed at 50,000 ¢ | `info-advice.ts` + `advisedVisitCostCents` | source-verified | pass |
| Caller cannot set fee/cap/accuracy | closed `inputSchema` | source-verified | pass |
| Accuracy/bias shape report | `info-network.ts#adviceObservation` | source-verified | pass |
| No-conflict flag honest | `sellsRecommendation: false` | source-verified | pass |
| Reputation guidance cannot override price | no consumer; standing read from state | source-verified | pass |
| Failed request leaves cash intact | guards precede ledger | source-verified | pass |
| Basis accuracy scaling is sound | `value * accuracy` on a positive truth | source-verified | **partial (F2)** |

## Trace record

- Public tool: `get_advice`.
- Handler: `infoAdviceToolEntries`.
- Engine mutation: ledger + `finance.cashCents`; `adviceReads`;
  `pendingAdviceRequests`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Ledger: `postLedgerEntry(ledger, clock, 'Advice visit: market_analyst', [professional_fees debit, cash credit])`.
- Evidence: `source-verified`; no runtime probe.

## Status

Pricing and no-conflict posture pass. The accuracy scaling applied to the
basis settlement is a distortion (F2).

