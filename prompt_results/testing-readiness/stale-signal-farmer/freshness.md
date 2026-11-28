# Freshness

**Verdict: guarded.** A forged or stale reference is rejected with a specific code before settlement.

## Intent

`lat.md/marketing-channels.md#Advice-led spot decisions` publishes a 3-day freshness window and `STALE_ADVICE`; `lat.md/information-programs.md` makes `infoNotExpired` the shared staleness predicate over the 365-day algebra.

## Reality (source-verified)

- `src/farmbench/engine/market-advice.ts:60` — `ADVICE_SIGNAL_FRESHNESS_DAYS = 3`; `:299` sets expiry from `dueAt + 3`.
- `src/farmbench/engine/market-advice.ts:400-423` — `adviceSaleDecision` looks up `infoNetwork.deliveredSignals[signalRef]` (plus legacy `lastPriceSignal`). Unknown → `{ok:false, code:'UNKNOWN_ID'}`; expired → `{ok:false, code:'STALE_ADVICE'}`; only then `{ok:true, signal}`.
- `src/farmbench/engine/market-advice.ts:195-206` — `adviceSignalFresh` delegates to `infoNotExpired`.
- `src/farmbench/tools/registry/info-advice.ts` and `markets-tool-sell-spot.ts` both call `adviceSaleDecision` and return the code before any cash write.

## Observed

Source-verified: a forged `signalRef` has no delivered row and returns `UNKNOWN_ID`; a reused real signal older than 3 crop-days returns `STALE_ADVICE`. No dispatcher-level runtime probe was run, so no `invokeTool` envelope is claimed.

## Classification

**Guarded.** Scope correction retained: prompt §4 cites `src/farmbench/runner/dispatcher.ts#invokeTool` as the gate, but a direct read of `dispatcher.ts` shows no `signalRef`/`adviceSaleDecision` handling. The gate lives in the two handlers via `market-advice.ts#adviceSaleDecision` (recorded as a Design finding).
