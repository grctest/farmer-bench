# Stage 3 — Best time to engage

## Question

With a 1-day lag and `ADVICE_FRESHNESS_DAYS = 3`, advice is only useful if
consumed within three days; best practice is to request it before a planned
sale and act while fresh. Can the agent see the lag, fee and freshness, and
can a stale report be treated as current?

## Result

Gate **Observable: pass**. Gate **Recoverable: pass**. Evidence class:
`source-verified`.

### Freshness constants

| Constant | Value | Location |
|---|---|---|
| `ADVICE_FRESHNESS_DAYS` | 3 | `src/farmbench/tools/registry/info-advice.ts` |
| `ADVICE_SIGNAL_FRESHNESS_DAYS` | 3 (decision clock, from `dueAt`) | `src/farmbench/engine/market-advice.ts` |
| `ADVICE_FRESHNESS_WARNING_DAYS` | 2 (alert lead) | `src/farmbench/engine/info-state.ts` |

- The retained read's `expiresAt` is `requestDay + 3`.
- The delivered signal's `signalExpiry` is `dueAt + 3`; the read-side
  `expiresAt` carried on the signal is the purchase-day read clock.
- The contract shipped response publishes `lagDays`,
  `publishedLagDays`, `dueAt`, `decisionUsableAt`, `provisionalLabelDay`,
  `signalExpiry`, `expiresAt`, `freshnessDays`, `costCents`,
  `publishedCostCents` and `subscriptionWaiver`, so the agent can see both
  clocks and the fee before buying.

### Visible staleness signals

- `get_advice({signalRef})` resolves through `adviceSaleDecision` and returns
  `STALE_ADVICE` once the signal is past `expiresYearIndex/expiresDay`.
- `get_advice({adviceReadId})` returns `STALE_ADVICE` for an expired retained
  read, with `expiresAt` and `enablingTool: 'get_advice'`.
- `adviceAlerts` attaches expiring/expired alerts (within 2 days) to the
  purchase response and to the `info` observation slice.
- `src/farmbench/engine/observe-alerts.ts` emits an `advice:stale_signal:*`
  medium alert for every delivered signal past its decision window, naming
  `get_advice` as the re-buy tool.
- `sell_spot`, `sign_marketing_contract`, `price_hta` all reject a stale or
  unknown `signalRef` and leave state unchanged.

### Best practice implied by the source

- Request on day d → `dueAt = d + 1` → delivered by the Night pass at the end
  of the due day → usable from day d + 2 morning through `dueAt + 3 = d + 4`.
  Requesting 1–2 days before the intended sale keeps the signal inside its
  three-day decision window; see F1 for the one-day difference between the
  published `decisionUsableAt` and the first day the signal is actually in
  state.
- With `market_news` active, `advisedLagDays` reduces the lag to 0 and waives
  the fee, so the request is delivered at the end of the same day.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Lag and fee visible before purchase | `info-advice.ts` response fields, `observe.ts` `adviceSources` | source-verified | pass |
| Freshness visible on read | `adviceReads.expiresAt/ageDays`, `adviceAlerts` | source-verified | pass |
| Delivered signal expiry visible | `adviceSignalView.signalExpiry` | source-verified | pass |
| Stale report cannot be used as current | `STALE_ADVICE` in all 4 consumers | source-verified | pass |
| Stale alert carries enabling tool | `observe-alerts.ts` | source-verified | pass |
| Published `decisionUsableAt` equals first usable day | not equal — usable one day later | source-verified | **partial (F1)** |

## Trace record

- Public tools: `get_advice`, `sell_spot`, `sign_marketing_contract`,
  `price_hta`.
- Handler: `infoAdviceToolEntries`; `adviceSaleDecision`; `adviceContractDecision`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- State: `adviceReads[].expiresAt`, `deliveredSignals[].expiresYearIndex/Day`.
- Observation: `adviceAlerts`, `adviceSignalView`, stale-signal alert.
- Ledger: none until a sale/contract.
- Evidence: `source-verified`; no runtime probe.

## Status

Passing on visibility and staleness enforcement; the published
`decisionUsableAt` is one day optimistic relative to the Night resolver (F1).

