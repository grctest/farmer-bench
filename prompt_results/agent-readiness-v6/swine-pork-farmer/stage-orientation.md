# Stage 1: Orientation

Discover herd, processor and market status before acting.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_herd_status`, `get_processor_queue`, `manage_markets action=enable/calendar/bid/weight`. |
| Schema | tool-specific; `manage_markets` action enum is the discriminator. |
| Registration/availability | `manage_markets` is registered by `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts:46-50`); `marketsToolEntries` (`markets.ts:256`) owns the market read/sale entries; `get_herd_status` is a `PLACEHOLDER_TOOLS` read in `foundation.ts:136`; `get_processor_queue` is in `markets.ts:1938`. (Corrected in the enhancement pass: the original cited `w3-read-tools.ts` for the herd/processor reads.) |
| Handler | read-only status views plus market-option setters. |
| Engine mutation | market options persist on `state.market`; read tools do not mutate. |
| Scheduler/Night caller | Market system consumes options during the tick. |
| Persisted state/invariants | market option fields; `assertStateInvariants`. |
| Observation/alert | care-due and processing-slot notices in `observe-alerts.ts`. |
| Ledger/NAV | none for reads. |
| Source symbol | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: actual `manage_markets` actions are `enable`, `calendar`, `bid`, `weight` (not a generic command).
2. Registration: one entry per tool name.
3. Availability: market tools available by phase; herd reads are `get_*`.
4. Handler: routes to market-state setters.
5. Engine mutation: options only.
6. Night: market system.
7. Invariants: validated.
8. Observation: care-due/slot notices exist.
9. Ledger: none.
10. Evidence: source-verified.

## Verdict

Fully functional in source for discovery. Runtime not re-probed.
