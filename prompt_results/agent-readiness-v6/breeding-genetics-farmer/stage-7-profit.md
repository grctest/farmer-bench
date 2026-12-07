# Stage 7 — Profit

Goal: trace protocol/AI/transfer costs, gestation and calf crop, genetic value adjustments,
cull proceeds, inventory/head changes, cash and NAV; test whether genetic gain can settle
inside 365 days and separate one-year economics from multi-year potential.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | breeding, reproduction, sale and genetics tools |
| Reachable | Pass | cash gates on protocols/transfers |
| Executed | Pass (source) | costs post to veterinary/cash; sales settle |
| Effective | Partial | genetic merit reaches milk yield (asymmetric, BG-02) and book value (unit-mixed, BG-03) |
| Observable | Pass | EPDs, calibration, value adjustment |
| Settled/durable | Pass (source) | NAV via `scoreFarmRun` includes livestock value |
| Repeatable | Not verified | no fixed-seed 365-day probe |
| Economical | **Not established** | multi-year gain cannot be assumed inside one season |

## Trace

- **Cost side:** sync protocols (26,000–38,000c), AI/semen, embryo transfer 250,000c,
  pregnancy checks, vet fees, feed.
- **Revenue side:** calf crop, milk yield (`dairyPeakYieldKgForHerd`), cull proceeds
  (`cullValueCents`), genetics premium/discount.
- **Bounded effects:** growth multiplier and milk multiplier are each capped at ±10%
  (`EPD_WEIGHT_EFFECT_CAP_SHARE`, `DAIRY_MILK_EPD_YIELD_CAP_SHARE`).
- **NAV:** `scoreFarmRun` includes livestock head/value and inventory.
- **Source symbols:** `dairyPeakYieldKgForHerd`, `geneticsBookValueAdjustment`,
  `epdGrowthMultiplier`, `scoreFarmRun`.
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

- **Technical support:** partially functional.
- **Economic viability:** not verifiable from source; genetic gain is inherently multi-year,
  so a one-year result must be reported separately from long-run potential.
