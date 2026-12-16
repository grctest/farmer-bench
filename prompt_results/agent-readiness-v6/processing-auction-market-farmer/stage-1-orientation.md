# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Can the agent discover sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing before committing stock?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_observation`, `get_herd_status` (`foundation.ts:282`), `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight` (`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`) |
| Registration | foundation/livestock/markets groups |
| Handler | herd status publishes withdrawal, standstill, welfare; processor queue reads slots; weight advice from `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` |
| Engine reads | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (807), `#processorCapacityForState`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (1378), `src/farmbench/engine/livestock-welfare.ts#transportWelfare` |
| Observation | `SalesCullObservation`, slot calendar, gate clocks (via `buildObservation`/`observe-views.ts`) |
| Ledger/NAV | read-only |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
