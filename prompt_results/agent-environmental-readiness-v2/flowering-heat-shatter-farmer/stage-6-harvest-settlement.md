# Stage 6 — Harvest settlement

**Verdict: Functional, poor attribution.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects heat and shatter to flow into bushels and revenue.

## Traced caller chain

factors → lot quantity/value → cash/NAV at `crop-completion.ts:2250-2256`.

## What works (evidence)

- [source-verified] Harvest quantity and quality are settled and priced.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Harvest report records quantities/quality but not heat/shatter factors (`crop-completion.ts:2250-2256`).

## How to fix

- Publish both factors pre- and post-settlement in observation and the harvest report.
