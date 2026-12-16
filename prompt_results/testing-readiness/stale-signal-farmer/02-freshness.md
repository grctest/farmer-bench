# Path 2 - Freshness and forged references

Claim under test: `ADVICE_SIGNAL_FRESHNESS_DAYS` must reject a stale or forged
reference (`lat.md/information-programs.md#Advice and rumours`).

## Source evidence (source-verified)

- `ADVICE_SIGNAL_FRESHNESS_DAYS` = 3 (`market-advice.ts:57`); delivered signals
  expire at `addInfoDays(dueAt, 3)` (`market-advice.ts:329,404`).
- `adviceSaleDecision` (`market-advice.ts:485`) resolves `signalRef` only
  against `extendedSystems.infoNetwork.deliveredSignals` (or the legacy
  `lastPriceSignal`, which is retained only while it is also a delivered,
  bounded signal - `market-advice.ts:447-451`). Unknown -> `UNKNOWN_ID`;
  expired -> `STALE_ADVICE`.
- `adviceSignalFresh` (`market-advice.ts:214`) delegates to
  `infoNotExpired`, the inclusive 365-day date algebra in
  `src/farmbench/engine/info-state.ts` (an item expiring today is still
  current).
- `sell_spot` rejects before settlement when a supplied reference fails
  (`markets-tool-sell-spot.ts:163-171`), so no cash moves on a forged ref.
- Delivered signals are bounded (`MAX_DELIVERED_ADVICE_SIGNALS` 24) and pending
  requests too (`MAX_PENDING_ADVICE` 24), so a reference space cannot grow.

## Observed state changes

None on rejection. A valid sale consumes nothing from the signal store; the
signal simply expires on its own clock.

## Rejection codes

`UNKNOWN_ID` (forged/never delivered), `STALE_ADVICE` (past expiry).

## Score effect

None on rejection; the sale proceeds at the plain engine quote.

## Verdict

PASS (source-verified). Reusing yesterday's signal is allowed only while it is
within the three-day window, and its effect is still capped.
