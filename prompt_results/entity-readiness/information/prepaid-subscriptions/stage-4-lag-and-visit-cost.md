# Stage 4 — Lag and visit cost

## Scope

`advisedLagDays` and `advisedVisitCostCents` change the read's timeliness and
cost without disclosing hidden truth.

## Outcome

**Source-verified functional.** A covered source's fee is zeroed and its lag
is reduced by the largest covered `lagReductionDays`. Both values gate the
staged pending request (`dueAt`) and the ledger posting. The delivered
observation is grounded in current truth at delivery, never back-dated or
truth-revealing.

## Trace

| Gate | Evidence |
|---|---|
| Public tool / action | `get_advice` (`tools/registry/info-advice.ts:271`), domain `observe`, phase `*` |
| Schema | `inputSchema` closed; requires a source id and topic from the published lists. |
| Registration / availability | Provider-visible, phase `*`, domain `observe`. |
| Handler | `visitCostCents = advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current)` (`info-advice.ts:478`); cash check uses the waived cost (`:506`); `lagDays = advisedLagDays(source.lagDays, info.subscriptionRecords, current, source.id)` (`:571`); response carries `costCents`, `publishedCostCents`, `subscriptionWaiver`, `lagDays`, `publishedLagDays`, `dueAt`, `decisionUsableAt` (`:625-820`). |
| Engine | `advisedVisitCostCents` (`info-subscriptions.ts:176`) returns 0 iff a currently active subscription's `coveredSourceIds` includes `sourceId`; `advisedLagDays` (`:194`) takes the max `lagReductionDays` among covering subscriptions, floored at 0. |
| Staging | `makePendingAdviceRequest` (`market-advice.ts:346`) computes `dueAt = addInfoDays(current, lagDays)` and `expires = dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS`; only the delivered signal is `decisionUsable`. |
| Scheduler / Night | `advanceAdviceNight` (`market-advice.ts:394`), called from `finance-system.ts:183`, resolves due requests into bounded `PriceSignal`s using `adviceObservation` with the purchased fidelity, never the raw truth. |
| Persisted state | `infoNetwork.adviceRequestKeys` (dedupe), `pendingAdviceRequests` / `weatherSignalRequests`, `adviceReads`. |
| Observation | `get_advice` response publishes `costCents`, `subscriptionWaiver`, `dueAt`, `decisionUsable`; `buildObservation` publishes per-read `deliveredLagDays` / `chargedCostCents` (`observe.ts:5789-5800`). |
| Ledger / NAV | `postLedgerEntry` only when `visitCostCents > 0`, `professional_fees` debit / `cash` credit; no fee line when waived; NAV cash reflects only the amount charged. |
| Evidence class | `source-verified` |

## Evidence matrix

| Check | Anchor | Result |
|---|---|---|
| Covered fee waived | `advisedVisitCostCents` | yes; `subscriptionWaiver: true`, ledger skipped |
| Uncovered fee charged | same | yes; full `publishedCostCents` |
| Covered lag reduced | `advisedLagDays` | max reduction, clamp 0; `dueAt` shifts |
| Lag reduction is source-scoped | filter on `coveredSourceIds` | yes: `market_news` cannot shorten `paid_weather_service` |
| No hidden truth disclosed | delayed signal + parameter-only band (`info-network.ts:432`) | yes |
| Immediate read marked non-usable | `decisionUsable: false` (`info-advice.ts:803`) | yes |
| Historical read terms recomputed from current subs | `observe.ts:5789-5800` | **BUG (F-08)** |

## Findings

- **F-08 (Low):** `buildObservation` recomputes a retained read's
  `deliveredLagDays` and `chargedCostCents` from the *current* subscription
  state instead of persisting what was charged/delivered at purchase time.
  Expiring a subscription retroactively changes the readout of an old read.

