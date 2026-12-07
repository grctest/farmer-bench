# Stage: forged and stale reference rejection

A forged `signalRef` must be `UNKNOWN_ID`; a reference past its decision clock
must be `STALE_ADVICE`. Docs: `lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/validity.md#Exploits, metamorphic, and counterfactual`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `signalRef` arg on `sell_spot` (`markets-tool-sell-spot.ts:152`) |
| Reachable | pass | same tool entry |
| Executed | pass | `adviceSaleDecision` (`src/farmbench/engine/market-advice.ts:475`) |
| Effective | pass | unknown → `UNKNOWN_ID`; expired → `STALE_ADVICE` (`:487-496`) |
| Observable/recoverable | pass | the code is returned verbatim before any cash moves (`markets-tool-sell-spot.ts:160-170`) |
| Settled/durable | pass | rejection returns the unchanged `state` |
| Repeatable/economical | pass | reuse within `ADVICE_SIGNAL_FRESHNESS_DAYS` = 3 (`market-advice.ts:60`) is by design |

## Per-stage trace

- Tool/schema: `signalRef` is an extra schema arg.
- Handler: `adviceSaleDecision` looks up `deliveredSignals[signalRef]`, then the
  legacy `lastPriceSignal` only if its ref matches (`market-advice.ts:481-486`).
- Freshness: `adviceSignalFresh` → `infoNotExpired` on `expiresYearIndex/Day`
  (`:217-228`, `:494`).
- Delivery clock: `expires = dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS`
  (`:332`, `:407`).
- Observation: `get_advice` exposes distinct `expiresAt` (read) and
  `signalExpiry` (decision) (`info-advice.ts:272`).
- No mutation on failure: `sell_spot` returns `{ state }` unchanged.

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

"Sell yesterday's signal" is *not* a rejection: the 3-day decision window makes
it fresh. That is the documented behaviour, so it is a successful outcome, not
a finding. Only a reference older than 3 days, or one never delivered, is
rejected.
