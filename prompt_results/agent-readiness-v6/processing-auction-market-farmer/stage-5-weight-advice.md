# Stage 5 — Weight advice

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `manage_markets action=weight` support cattle/hog aliases and `weightKg`, change a real timing decision or clearly stay advisory, and never invent a price or bypass a gate?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_markets action=weight` (`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`) |
| Engine | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `#WEIGHT_CLASSES` (cattle 450/620/800 kg; hog 90/120/145 kg), `#cashBidCents`, `#advanceMarketRhythmNight` |
| Handler behavior | with `herdId`, uses persisted average live weight and species (never caller weight) and points sell advice to `send_to_processing`; without ids keeps the legacy advisory
| Advisory only | cash bids and `supplyShockReadContext` are not settlement authorities
| Persisted state | none mutated by the advice
| Ledger/NAV | none
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (advice is explicitly advisory and cannot price a sale); Observable pass; Settled n/a; Repeatable pass.
