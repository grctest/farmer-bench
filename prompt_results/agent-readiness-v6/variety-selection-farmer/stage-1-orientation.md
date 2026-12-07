# Stage 1 -- Orientation

Read surface for the variety matcher: field status, variety ranking, market offers.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_variety_ranking` single entry `src/farmbench/tools/registry/observe.ts:1587`; `get_market_offers` `observe.ts:1717` |
| Reachable | pass | both `domain: 'observe'`, `phase: '*'` |
| Executed | pass | invoke handlers `observe.ts:1593` and `observe.ts:1723` |
| Effective | pass | reads persisted `state.clock.day`, `state.fields`, `state.market` |
| Observable/recoverable | pass | returns assumptions block; `UNKNOWN_CROP`/`UNKNOWN_ID`/`VALIDATION_ERROR` codes |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: `get_field_status` (`*`), `get_variety_ranking` (`*`), `get_market_offers` (`*`).
- Registration/availability: `observeToolEntries` in `src/farmbench/tools/registry/observe.ts`.
- Handler: `get_variety_ranking` -> `rankVarietiesCanonical` (`src/farmbench/engine/varieties.ts:279`); `get_market_offers` -> market state + catalog channels.
- Engine mutation: none (read).
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `state.fields`, `state.market`, `state.clock`.
- Observation/alert: assumptions block discloses remaining GDD, frost risk, soil multiplier and whether catalog varieties were included (`observe.ts:1665`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/varieties.ts#rankVarietiesCanonical`.
- Evidence class: **source-verified**.

## Notes

`get_variety_ranking` accepts `crop`/`cropId`/`crop_id`, optional `remainingGdd`, `frostRisk`,
and (current source) an optional `fieldId`/`field_id` whose soil class multiplies the ranked
yield factor (`observe.ts:1600`, `observe.ts:1645`). Market destination is not an input;
`get_market_offers` is a separate tool returning spot/forward prices and buyer slots.
