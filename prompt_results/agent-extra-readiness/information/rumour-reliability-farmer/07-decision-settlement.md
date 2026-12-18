# Stage 7 — Decision and settlement

**Question:** does acting on a rumour or flag change a work order or a settled outcome?

**Docs:** `lat.md/information-programs.md#Advice and rumours` (rumours are observations, never state changes; price signal can move a sale inside `ADVICE_SALE_PRICE_CAP_BPS`), `lat.md/marketing-channels#Forward contracts and collections` (line 47: 100 bps cap), `lat.md/events-markets.md#Events`, `lat.md/scheduler.md#Work orders`.

## What works (source-verified)

- **Flag → settled sale (narrow, real):** `attend_event` persists flags (stage 5); `get_advice` folds them into fidelity (stage 6); a *fresh, price-topic* signal delivered at `dueAt` can be passed as `signalRef` to `sell_spot` through `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` (lines 521–531, `adviceBoundedMultiplier` 533–555), bounded by `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps. `adviceSaleMemo` (lines 510–513) records the reference in the ledger. This is the only path by which a flag can touch a settled outcome, and it is at most a 1% quote nudge.
- **Event attendance → real cost settlement:** the fee posts a balanced ledger entry and recomputes cash (`info-common.ts#payCash`), and owner hours are charged (stage 5). These settle immediately in the same tool call.
- `get_advice` also stages `pendingAdviceRequests` / `weatherSignalRequests`, resolved by `advanceAdviceNight` into `deliveredSignals`, and weather signals gate work windows (`get_advice` description lines 273, `lat.md/tool-catalog.md`). Those are advice-driven decisions, not rumour/flag-driven ones.

## What is broken or missing for an AI agent

- **No rumour changes a work order or settlement.** `RumourItem.stateChange` is `false` (`info-network.ts` line 213), `TownBoardRumour.trackRecord` is `'not-recorded'` (line 747), and the only consumers of a rumour array are `get_observation.data.rumours` (`observe.ts#get_observation` line 351) and the dashboard (`townBoardRumours`). Grep over `src/farmbench` finds no work-order, gate, sale, insurance or settlement reader of `RumourPriceClaim.direction`, `reliability`, `calibratedReliability` or `confidence`. A price rumour claims "up/down/unchanged" for a subject, but `sell_spot` will not accept that claim: `adviceSalePriceMultiplier` requires a persisted `signalRef`, not a rumour id (market-advice.ts#adviceSaleDecision rejects unknown/stale references).
- **No flag changes a work order or a risk rate** (stage 6). `scheduler/work-orders.ts` and the scheduler systems do not read `knowledgeFlags`; a "grain_rescue_training" or "resistance_management_workshop" flag has no effect on harvest loss, pest pressure, or spray resistance settlement.
- **Decision-usability is explicitly withheld at the rumour layer.** Even the paid advice's immediate observation is `decisionUsable: false` (`info-advice.ts` line 744); only the delayed signal is usable. Rumours have no analogous delayed/decision-usable form at all — they are text with metadata.
- The `attend_event` cost (2,500–9,000¢ plus hours) buys only precision; for a profit-seeking agent, a flag-driven decision cannot be demonstrated on the 365-day season because no decision reads the flag except advice fidelity.

## Fix

1. Give one rumour a decision consumer: e.g. let a price claim be converted (with its `reliability` band) into a bounded `signalRef`-like reference consumed by `sell_spot` inside an advertised cap, or let `contractor_availability`/`elevator_queue` flags seed a bounded scheduler/quote modifier. Persist the rumour id so settlement can verify it.
2. Wire `adjustedRiskRate(1, heldFlags)` into at least one risk authority that actually gates settlement (`crop-kill-gates.ts#evaluateCropKillGates`, `safety-system.ts#safetyIncidentRate`, `agronomy.ts#pestPressureComponents`) so a flag changes a real risk rate, not just an observation band.
3. If neither is desired, stop describing the mechanic as decision-changing: update the `attend_event` description and `lat.md/information-programs.md` and label rumours explicitly as "unvalidated prior, no decision effect" in `get_observation` output.

**Evidence labels:** source-verified (caller/settlement chain cited); "no consumer" is grep-verified over `src/farmbench`. No runtime probe.
