# Stage 6 — Sale (mite-seasonality farmer)

**Purpose.** Does a condemned lot actually block sale, and does clean honey settle to cash?

## What works

`honeyTradeBlocked` (`registry-apiary-harvest.ts:36-59`) blocks every trade outlet for honey with a residue violation or active withdrawal, returning `HONEY_RESIDUE_VIOLATION`/`HONEY_WITHDRAWAL_ACTIVE` with enabling tools. `apiarySaleBlocked` is checked at harvest and sale (`registry-apiary-harvest.ts:40,83-104`; `registry-livestock-sales.ts`). Clean honey grades via `honeyGrade`/`buyerChannelGate` and settles with band multipliers (`apiary-quality.ts:123-175,867-897`). `lotHoldActive`/`lotHoldUntilTick` are validated by `state/invariants.ts:346-352`. `source-verified`; `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

No open finding. Sale blocking is a real gate across outlets.

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Condemned/held lots blocked; clean honey settles. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the mite alert still fires all summer at any load and the quality tool omits seasonality.
