# Stage 3 - Best time to engage

**Result: Fully functional** for freshness and disclosure, with one Low timing
finding (MA-112): because delivery happens at Night and `sell_spot` is
evening-only, a 1-day source is first usable at the *next* evening sale, i.e. an
effective two-day decision lag even though `decisionUsableAt` equals the due day.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 3.1 | The published freshness window is 3 days: `ADVICE_FRESHNESS_DAYS = 3` on the read clock and `ADVICE_SIGNAL_FRESHNESS_DAYS = 3` from delivery on the decision clock. | source-verified | `src/farmbench/tools/registry/info-advice.ts` line 71; `src/farmbench/engine/market-advice.ts` line 57 | Pass |
| 3.2 | The lag, fee, owner-hours, accuracy, bias and conflict are visible before buying in the free read's `sources` list and in the compact observation's `adviceSources`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 362-378, 389-435; `src/farmbench/engine/observe.ts` lines 4157-4166 | Pass |
| 3.3 | After buying, the result publishes the effective `lagDays`, `publishedLagDays`, `dueAt`/`decisionUsableAt`, `signalExpiry`, `freshnessDays` and the read `expiresAt`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 748-766 | Pass |
| 3.4 | The lag is an integer number of calendar days applied through `addInfoDays`, which wraps the 365-day year; delivery resolves at Night when `dueAt <= clock`. | source-verified | `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` lines 194-208; `src/farmbench/engine/info-state.ts#addInfoDays` lines 319-329; `src/farmbench/engine/market-advice.ts#advanceAdviceNight` lines 355-368 | Pass |
| 3.5 | A stale report cannot be treated as current: `adviceSaleDecision` rejects expired signals, `activeAdviceReads` filters expired reads, `get_advice` returns `STALE_ADVICE` for an expired retained read, and a stale-signal alert is published. | source-verified | `src/farmbench/engine/market-advice.ts#adviceSignalFresh` lines 213-225, `#adviceSaleDecision` lines 484-508; `src/farmbench/engine/info-state.ts` lines 247-305; `src/farmbench/tools/registry/info-advice.ts` lines 213-231, 291-302; `src/farmbench/engine/observe-alerts.ts` lines 3090-3100; committed test `tests/market-advice-settlement.test.ts` lines 160-175 | Pass |
| 3.6 | Read expiry and decision expiry are distinct and both published: read clock = purchase + 3 days, decision clock = delivery + 3 days. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 612-614, 744-761; `src/farmbench/engine/market-advice.ts` lines 326-344, 402-408 | Pass |
| 3.7 | An evening-only `sell_spot` cannot run at the Night instant named by `decisionUsableAt`; the first evening sale after a 1-day delivery is due+1, so the effective decision lag is two days. | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` line 131 (`phase: 'E'`); `src/farmbench/engine/finance-system.ts` line 185 (Night pass); `src/farmbench/engine/clock.ts#advancePhase` | Partial (MA-112, Low) |
| 3.8 | `provisionalLabelDay = current - lagDays` is returned even though the comment says the lag is never carried by a backdated truth label. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 609-614, 754 | Partial (MA-112, Low) |
| 3.9 | Best practice is expressible: request before a planned sale and act while fresh; the alerts name `get_advice` as the enabling tool when a read is within 2 days of expiry. | source-verified | `src/farmbench/engine/info-state.ts` lines 263-305; `src/farmbench/tools/registry/info-advice.ts` line 765 | Pass |

## Full trace

1. **Public surface.** `get_advice {source:'market_analyst', topic:'price', crop_id}`
   returns the terms; `sell_spot {crop, quantity, signalRef}` consumes the
   delivered signal.
2. **Registration/availability.** `get_advice` phase `*`; `sell_spot` phase `E`.
3. **Handler.** `lagDays = advisedLagDays(source.lagDays, subscriptions, current,
   source.id)`; `makePendingAdviceRequest` sets `dueAt = addInfoDays(current,
   lagDays)` and decision expiry `dueAt + 3`.
4. **Engine mutation.** Pending request and read persisted with both clocks.
5. **Scheduler/Night caller.** Night resolves due requests; a request bought on
   day D is delivered on Night D+1 (lag 1) and is readable/usable from then on.
6. **Persisted state and invariants.** `expiresAt` (read) and
   `expiresYearIndex/Day` (decision) are validated as dates; signed expiry before
   due year is rejected by `assertAdviceState`.
7. **Observation/alert.** Both clocks, cap, accuracy, freshness and alerts are
   visible; `pendingAdvice.dueAt` shows the delivery day.
8. **Ledger/NAV settlement.** Fee is sunk at purchase; freshness does not refund.
9. **Repeat.** A later read gets a new snapshot and a new lag window.

## Findings in this stage

- **MA-112 (Low)** - `decisionUsableAt` is a Night instant when no sale can run,
  and `provisionalLabelDay` is a backdated label.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass (delivery on due day) |
| Effective | Pass (signal usable while fresh) |
| Observable and recoverable | Pass (terms, clocks, alerts) |
| Settled and durable | Pass (expiry survives year boundary via `addInfoDays`) |
| Repeatable and economical | Partial (effective 2-day lag for evening sales; see stage 12) |

## Stage verdict

Fully functional. The agent can see cost, lag and freshness before and after
buying, and stale reports are refused rather than silently treated as current.
The one-day lag is integer-day and year-boundary safe; the only wrinkle is that
the decision clock names a Night instant, so plan two days ahead for an evening
sale.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
