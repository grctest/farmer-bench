# Booked versus realized

Checks that booked `valueCents` cannot be realized above the graded quote and that the haircut is self-describing.

## Documented intent
- `lat.md/marketing-channels.md#Unit-aware crop sale routing`, `lat.md/scoring.md#NAV and outcomes`: grade downgrade removes value from cash and NAV.

## Current source
- `settledLotPriceCents` (`engine/market-sale-paths.ts:205–290`) returns `max(1, min(booked per-unit, gradeAdjustedMarketPriceCents))`, so a `sample` grade reduces cash. `[source-verified]`.
- The result always reports `source: 'lot-value'` when a booked value exists, even when the grade-adjusted quote is the binding cap. `[source-verified]` (`:280`).

## Finding
- **SR-4 (still open, Low):** a capped price is labelled `source:'lot-value'`, hiding the applied grade haircut from the agent. `[source-verified]`.
  - Earlier "booked-value mint path" claim: **not reproduced** — the price is capped. `[source-verified]`

## Verdict
Cash/NAV haircut: **pass**. Price disclosure: **minor gap**.
