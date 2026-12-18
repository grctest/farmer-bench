# Stage 4 - Lag and decision value

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe; the collision and the multiplier arithmetic are source-derived.

## Question

Is advice read on day D only usable from D+3, and does an agent acting on stale advice get a different, observable outcome from one who waits for the lag?

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| A market-topic read stages a pending request due at D+3 | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 648-665; `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` lines 326-329 | Pass |
| The Night pass delivers due requests and only those | source-verified | `src/farmbench/engine/market-advice.ts#advanceAdviceNight` lines 355-368; called by `src/farmbench/engine/finance-system.ts` line 185 in the Night composer | Pass |
| The immediate observation is not decision-usable | source-verified | `info-advice.ts` line 744: `decisionUsable: false`; the sale gate only accepts persisted signals (`market-advice.ts#adviceSaleDecision`) | Pass |
| An undelivered signal reference is refused | source-verified | `adviceSaleDecision` returns `UNKNOWN_ID` when no stored/legacy signal exists | Pass, but the code does not distinguish "not yet due" |
| An expired signal is refused | source-verified | `adviceSaleDecision` returns `STALE_ADVICE`; `adviceSignalFresh` uses the decision expiry | Pass |
| A fresh price signal changes a sale outcome | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 155-170, 700-720 apply `adviceSalePriceMultiplier` inside `ADVICE_SALE_PRICE_CAP_BPS` (100) | Pass, bounded |
| The signal is consumed once | source-verified | no code deletes or marks `deliveredSignals[ref]`; `adviceSaleDecision` is a pure read | **No** (EXT-03) |
| Using a signal has no downside | source-verified | the multiplier is applied only when the agent passes `signalRef`; the agent can inspect `value` first (`get_advice {signalRef}` returns it) and omit a negative one | **Yes** (EXT-03) |
| Two crop-scoped reads on one day keep distinct request identities | source-verified | `adviceRequestKey` includes `subjectId` (info-advice.ts 473-480), but `adviceRequestId` does not (`market-advice.ts` lines 144-150) | **Fail** (EXT-01) |
| Pending requests have unique ids | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` lines 1491-1496 throws when `new Set(pending.map(r => r.id)).size !== pending.length`; the hub calls it at Night close (`invariants.ts` line 199) | **Crash path** (EXT-01) |

## Full trace

- **Public tool/action and exact schema**: `get_advice`; sale side `sell_spot` accepts `signalRef`.
- **Registration and availability predicate**: one `get_advice` entry, phase `*`.
- **Handler**: `infoAdviceToolEntries` invoke; `makePendingAdviceRequest`; `advanceAdviceNight`; `sellSpotToolEntries`.
- **Engine mutation**: `pendingAdviceRequests` at read; `deliveredSignals` and `lastPriceSignal` at Night; sale price multiplier at sale.
- **Scheduler/Night caller**: `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `advanceAdviceNight(next, ctx.clock)` in the Night pass.
- **Persisted state and invariants**: `infoNetwork.pendingAdviceRequests` (cap 24), `deliveredSignals` (cap 24), `lastPriceSignal`; `assertAdviceState`.
- **Observation/alert**: `pendingAdvice` rows with `dueAt`; stale-signal alerts in `observe-alerts.ts` lines 3089-3097.
- **Ledger/NAV settlement**: no advice fee for extension; a referenced price signal can lift the settled sale price by at most 100 bps.
- **Exact source symbols**: `adviceRequestId`, `adviceRequestKey`, `makePendingAdviceRequest`, `advanceAdviceNight`, `adviceSaleDecision`, `adviceSalePriceMultiplier`, `adviceBoundedMultiplier`, `ADVICE_SALE_PRICE_CAP_BPS`, `MAX_PENDING_ADVICE`, `MAX_DELIVERED_ADVICE_SIGNALS`.

## Source-derived findings

- **EXT-01 (Critical)**: a corn price read and a soybean price read on the same day produce two pending requests with the *same* id (`advice:extension_bulletin:price:<year>:<day>`), because `adviceRequestId` omits the subject. The second read is admitted (the dedupe key includes the subject), the Night invariant then throws `TypeError('advice collections exceed their caps or repeat ids')`, and the delivered-signal map keyed by `signalRef` can only keep one. `adviceReadId` also omits the subject, so the second read overwrites the first in `adviceReads`. This is advertised behavior: `lat.md/marketing-channels.md` line 49 says "same-day deduplication distinguishes crops".
- **EXT-03 (High)**: the price multiplier is an optional, reusable free option. `adviceSalePriceMultiplier` is applied only when the agent supplies the reference, and the agent can read `value` first; when `value > enginePrice` the multiplier is in `(1, 1.01]` with no offsetting loss, and the signal is not consumed, so one 0.25 h read can uplift every eligible sale for three days.

## Verdict

**Partially functional**: the lag is real for market topics and the stale paths are refused, but the identity collision makes a documented same-day use crash at Night, and the decision value is an unrestricted option rather than a priced signal.
