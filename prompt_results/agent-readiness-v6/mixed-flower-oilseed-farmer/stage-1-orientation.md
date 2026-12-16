# Stage 1 — Orientation

**Verdict: fully functional.** The agent can tell a flower block from an oilseed sunflower block and see both price sets.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | catalog rows distinguish `sunflower` (oilseed, lb) from `sunflower_flowers`/`cut_flowers` (flowers, bunch); varieties served by `rankVarieties` | source-verified |
| Effective | pass | both price sets (per bunch and per lb/bu) are published |
| Observable | pass | observation alerts name enabling tools |
| Settled | n/a | read-only |

## Trace

- Tools: `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation`.
- Engine read: `CROP_IDS` (`catalog/schemas.ts`), `varietiesForCrop`/`rankVarieties` (`varieties.ts`), `seedRateSeedsPerAcre`, `floweringHeatYieldFactor` (`timing-curves.ts`).
- Persisted state: field stands, varieties, market prices.
- Observation: `domainObservationAlerts`.
- Ledger/NAV: none.

## Notes

The oilseed `sunflower` and the ornamental `sunflower_flowers` are distinct ids with distinct units, which is the core separation the persona needs.
