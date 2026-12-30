# 07 — Settlement check

## Scope

Compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?

## Delivery and settlement path

- The immediate read is provisional (`decisionUsable: false`) and stored in `adviceReads` (`info-advice.ts:673-685`).
- Market topics stage a `pendingAdviceRequest` (`info-advice.ts:700-715`); `paid_weather_service` stages `weatherSignalRequests` (`:716-730`).
- `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:394-520`) resolves due requests into `PriceSignal` rows in `deliveredSignals` and keeps bounded history.
- `get_advice` with `signalRef` (`info-advice.ts:335-384`) returns only: sourceId, topic, signalRef, value, errorBand, truthObservedAt, observedAt, expiresAt, signalExpiry, capBps, accuracy, standingEffect, advisoryOnly, standingBand.
- Settlement consumption: `adviceSaleDecision` (`market-advice.ts:522-543`), `adviceSalePriceMultiplier` (`:564-580`) and `adviceBasisLockDecision` / `adviceHtaDecision`. Sale gating is bounded to `ADVICE_SALE_PRICE_CAP_BPS = 100`.
- Alerts: `adviceAlerts` (`src/farmbench/engine/info-state.ts:281`) and `observe-alerts.ts:3466-3515` only emit expiry / stale warnings (ids, source, topic, dates). They contain no advice value or truth.

## Fixed-seed evidence (`--seed 1`)

Probe: `bun /tmp/probe-advice-settlement.ts` (dispatcher day 1; `advanceAdviceNight` at day 2).

| Check | Observed |
|---|---|
| Price request `market_analyst` day 1 | `signalRef: "signal:advice:market_analyst:price:0:1:corn"`, `dueAt.day: 2`, value 454.54, band 170.5 |
| Delivered signal internal keys | `id, sourceId, topic, signalRef, observation, truthObservedAt, observedAt, dueAt, expiresYearIndex, expiresDay, costCents, ownerHours, expiresAt, signalExpiry, capBps, accuracy, standingEffect, subjectId` — no truth |
| `truthObservedAt` | `{yearIndex:0, day:1}` — a date, not a value |
| `get_advice signalRef` read-back | same observation `454.54 ± 170.5`, `truthObservedAt` date, `accurate 0.6`, `capBps 100` |
| `adviceAlerts` / observation alerts | no truth value; expiry/stale only |

`advanceAdviceNight` stores `topicData` on the internal `PriceSignal` for weather requests (`market-advice.ts:437`), but the public `signalRef` branch and the observation slice do not expose that internal field.

## The weather settlement path is unreachable

Because `paid_weather_service` fails the post-invoke invariant (F2), no weather pending signal is ever committed and no decision-usable weather signal exists. So the delayed weather settlement seam described in `lat.md/information-programs.md#Advice and rumours` (storm gate / frost gate) cannot be exercised via the public tool surface.

## Verdict for this stage

**Working for market topics; not reachable for weather topics.** No notice or alert disclosed hidden truth on the price path. The only weather signal producer is blocked by F2.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher probe)
- Outcome: **F2 blocks weather settlement**; no separate disclosure finding.

## Fix

- Fix F2 so `paid_weather_service` commits its staged signal; do not expose the internal `topicData` truth fields through any read-only response (an additional guard is warranted).
