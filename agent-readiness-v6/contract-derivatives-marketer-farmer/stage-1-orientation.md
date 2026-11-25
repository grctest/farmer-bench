# Stage 1: Orientation — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (reads source-verified; runtime not re-probed)

## Scope

Offers, pricing variants, report days, cash bids, buyer standing, contracts, positions and margin state without caller prices becoming truth.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_market_prices`, `get_market_standing`, `get_options`, `get_profit_levers` (`*`) and `manage_markets` (`M/A/E`) — single registered entries | source-verified |
| Provider schema / fallback / aliases | Reads use `productId`/`cropId` aliases mirrored at dispatch; no price argument is accepted as truth on reads | source-verified |
| Dispatcher validation | Dispatcher phase filter, shape validation and `boundToolResultData`; mutation tools are filtered from Night/reflection | source-verified |
| Handler | `registry/market-rhythm.ts#marketRhythmToolEntries` calendar/bid/enable → market quotes and rhythm state; observe group builds standing/positions | source-verified |
| Engine mutation | No mutation on reads; `manage_markets action=enable` writes the opt-in market-rhythm seam | source-verified |
| Scheduler / Night caller | `advanceMarketRhythmNight` runs on report days via `finance-system.ts`; rhythm state persisted in `extendedSystems` | source-verified |
| Persisted state / invariants | `state.market`, `state.options`, `marketRhythm.appliedReports` bounded by `assertStateInvariants`/advanced-system invariants | source-verified |
| Observation / alert | `buildObservation` publishes `sales.marketPositions`, `marketReport`, buyer standing and fee bands | source-verified |
| Ledger / NAV / scoring | Reads do not post cash; quotes derive from `marketPrice`/`cashBidCents` and standing multipliers | source-verified |

## Positive path

An agent reads seasonal quotes, a cash bid, buyer standing, open option positions and margin state before locking a price.

## Negative / guard path

Caller-supplied prices on read tools are not consumed as truth; `get_market_standing` reports recorded standing from `reputation.ts`, not caller assertions.

## Exact source citations

- src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries
- src/farmbench/tools/registry/advanced-systems.ts#open_option
- src/farmbench/engine/market-rhythm.ts#cashBidCents
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
