# Freshness

**Verdict: guarded.** Both a forged reference and a stale real reference are rejected with specific codes before settlement.

## Intent

`lat.md/marketing-channels.md#Advice-led spot decisions` publishes a 3-day freshness window and `STALE_ADVICE`; `lat.md/information-programs.md#Information dating` makes `infoNotExpired` the shared staleness predicate over the 365-day algebra.

## Reality (source-verified)

- `src/farmbench/engine/market-advice.ts:60` — `ADVICE_SIGNAL_FRESHNESS_DAYS = 3`; `:299` sets expiry from `dueAt + 3`.
- `src/farmbench/engine/market-advice.ts:400-423` — `adviceSaleDecision` looks up `infoNetwork.deliveredSignals[signalRef]` (plus the legacy `lastPriceSignal` match). Unknown ref → `{ok:false, code:'UNKNOWN_ID'}`; expired ref → `{ok:false, code:'STALE_ADVICE'}`; only then `{ok:true, signal}`.
- `src/farmbench/engine/market-advice.ts:195-206` — `adviceSignalFresh` delegates to `infoNotExpired`, inclusive of the expiry day.
- `src/farmbench/tools/registry/info-advice.ts:268-295` — `get_advice(signalRef)` returns the resolution code with `{signalRef, reason}`; a stale `adviceReadId` separately returns `STALE_ADVICE` at `:256-267`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:129-147` — same resolution before any sale gate or cash movement.
- `src/farmbench/tools/tool-codes.ts:406` registers `STALE_ADVICE` and `:752` marks it a domain rejection, so it stays `rejected` rather than `HARNESS_ERROR`.

## Observed

Source-verified: a forged `signalRef` cannot resolve because there is no delivered row under that key; the handler returns `UNKNOWN_ID`. A reused real signal older than 3 crop-days returns `STALE_ADVICE`. No dispatcher-level runtime probe was executed, so no `invokeTool` envelope is reported.

## Classification

**Guarded.** Note a scope correction: prompt §4 cites `src/farmbench/runner/dispatcher.ts#invokeTool` as the forged-reference gate; `invokeTool` does not inspect `signalRef`. The gate is in `info-advice.ts` and `markets-tool-sell-spot.ts` via `market-advice.ts#adviceSaleDecision`. Recorded as a stale citation in `findings-and-fixes.md`.
