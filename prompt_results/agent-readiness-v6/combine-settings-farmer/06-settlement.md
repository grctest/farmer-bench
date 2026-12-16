# Stage 6 - Settlement

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - harvest completion + sale tools |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - loss-adjusted yield, grade, cracked-grain dockage reach lot value |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) - fuel/wear/repair ledger once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Lot mint applies header mismatch, dockage and grade | `src/farmbench/engine/harvest.ts#harvestToInventory` | SV |
| Completion posts fuel and wear | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | SV |
| Sale is engine-priced | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | SV |
| NAV includes inventory and machinery | `src/farmbench/engine/scoring.ts#computeNav` | SV |

## Trace

- Tool: harvest completion, `sell_spot`/`settle_elevator`.
- Availability: mature lot, outlet.
- Handler mutation: lot, cash.
- Night: scheduler/market.
- Persisted state: lot grade/quantity.
- Observation: harvest summary.
- Ledger/NAV: fuel/wear then sale.
- Rejection/recovery: grade/moisture refusals.

## Notes

Cracked grain and header consequences reach cash through lot quantity/value and grade, not only notices.
