# Stage 4 — Marking

Marking is now a real nightly state mutation, not an on-demand calculation. `optionNightMark` writes four persisted fields from the engine close, `markOptionsToMarket` runs in the market system's night path, and the observation layer reads the persisted mark. v1 F-02 is resolved.

## What works

- The `OptionsPositionState` augmentation declares `markValueCents`, `markPriceCents`, `markYearIndex` and `markDay` (`src/farmbench/engine/options.ts:5-18`), and `optionNightMark` derives all four solely from the engine close and calendar (`:314-334`).
- `markOptionsToMarket` (`src/farmbench/engine/market-system.ts:1132-1158`) marks every `status: 'open'` position at `marketPrice(market, position.underlyingCropId)` and is invoked from the night branch at `:255`, so marks advance with the 1460-tick season. [[lat.md/simulation#Phase clock]]
- `SalesMarketPositions.options` publishes `markPriceCents` and `markValueCents` with `enablingTool: 'settle_option'` (`src/farmbench/engine/observe.ts:595-643`; `src/farmbench/engine/observe-views.ts:452`), so the agent can watch marks through the public observation surface.
- Closed positions are left untouched by the mark pass (`market-system.ts:1136-1150` guard `position.status === 'open'`), so a settled position no longer wears a live mark.

## What is broken or missing for an AI agent

- Marks are persisted but **not posted to any account**: `markValueCents` drives observation and margin math, not cash or NAV until settlement. That is correct mark-to-market semantics, but the prompt's "watch marks" expectation is observation-only by design.
- There is no nightly "mark changed" notice or alert; an agent must poll the observation slice, and `NOTICE_TOOL_BY_CODE` has no option code (F-05).

## How to fix

- Add a compact `optionMarkAlert` source to `buildObservation` that surfaces marked-to-market long/short P&L with `enablingTool: 'settle_option'`, so mark changes are pushed rather than polled.
- Document explicitly in [[lat.md/enterprise-economics#Options and negotiation]] that marks are informational until exercise/expiry, matching the implementation.

## Evidence

Source-verified: `options.ts:5-18,286-296,314-334`; `market-system.ts:255,1132-1158`; `observe.ts:595-643`; `observe-views.ts:452`. Runtime probe unavailable (EIO), see folder README.
