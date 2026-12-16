# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied signal price rejected in favour of the
engine-derived quote?

## What the source shows

- The signal's value is an engine-produced `AdviceObservation` persisted by
  `advanceAdviceNight`; `sell_spot` passes only the `signalRef`, never a price.
- `adviceSaleDecision` checks freshness (`ADVICE_SIGNAL_FRESHNESS_DAYS` = 3),
  subject crop and topic against persisted state; a forged reference fails with
  `UNKNOWN_ID`/`STALE_ADVICE` before state changes.
- Independently, `src/farmbench/engine/markets.ts#sellSpotLot` ignores caller
  prices unless state-derived, and `IGNORED_SALE_PRICE_ARGS` is echoed.
- `adviceObservation` never publishes the hidden `truth` field.

## Verdict

**Works.** A caller cannot inject a price through the advice channel; the
multiplier is bounded around the engine quote.

## Evidence

Source-verified: `engine/market-advice.ts#adviceSaleDecision`,
`engine/markets.ts#sellSpotLot`, `engine/info-network.ts#adviceObservation`.
