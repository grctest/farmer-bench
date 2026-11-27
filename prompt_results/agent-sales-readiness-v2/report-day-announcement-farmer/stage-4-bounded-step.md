# Stage 4 — Bounded step

The report step must be seeded, bounded by the published band and isolated from other RNG domains.

## What works

- `[src/farmbench/engine/market-rhythm.ts#reportStepBps]` (`market-rhythm.ts:59-68`) draws `uniform(seed,'markets.report',day,'report:<id>',0)` and returns `round((draw-0.5)*2*bandBps)`, i.e. a symmetric step inside the report's band. `[[lat.md/simulation#Determinism]]`
- Bands come from the report table (90/120/140/180 bps; `:17-32`) and are applied once per report/year through the `appliedReports` marker (`:90-95,113-119`).
- `tests/unit/engine/market-rhythm.test.ts` covers the four-report calendar and bounded behaviour (`tests/unit/engine/market-rhythm.test.ts:29-111`).

## What is broken or missing for an AI agent

- The step is drawn *inside* the nightly application (`market-rhythm.ts:98`) and is never exposed before it lands, so an agent cannot plan around direction (Stage 1).
- The step is additive to `pricesCents` (`:103-109`) with no persistence as a decaying basis; the next evening close overwrites it (Stage 5), so the realized capture window is at most the following day's evening tool phase.

## How to fix

- Persist the applied step as a slowly decaying basis term on market state (separate from `basePricesCents`) and echo `appliedReportId`, `stepBps`, `spotBefore/After` in the `sell_spot` result.

## Evidence

- `market-rhythm.ts:59-68,90-109`; `tests/unit/engine/market-rhythm.test.ts:29-111`; `[[lat.md/events-markets#Market report rhythm]]`.
- Probe unrun (EIO); bounded draw verified by code and committed test.
