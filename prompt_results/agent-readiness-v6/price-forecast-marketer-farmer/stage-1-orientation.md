# Stage 1 — Orientation

Goal: read current prices, report context, cash bids, weight-class advice, inventory and
delivery windows before deciding.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_markets` registered once in `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts:46`) and spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:136`) |
| Reachable | Pass | phase `M/A/E`; `get_market_prices` and `get_observation` are separate observe entries |
| Executed | Pass (source) | handler switches on `action` and returns `OK` for `calendar`/`bid`/`weight` (`market-rhythm.ts:65-276`) |
| Effective | Pass (source) | `bid` reads `cashBidCents`; `weight` reads persisted `herd.avgWeightKg` when `herdId` is given (`market-rhythm.ts:238-241`) |
| Observable | Pass | `calendar` returns reports plus alert ids (`market-rhythm.ts:76-79`) |
| Settled/durable | N/A | read-only; no mutation |
| Repeatable | Pass | pure reads, same seed/state give same result |

## Trace

- **Tool/schema:** `manage_markets` (`action`, `crop`/`cropId`, `lotId`, `species`,
  `herdId`, `weightKg`). Aliases are read through `stringArgAny`.
- **Registration/availability:** one entry, order 114.0, domain `markets`, phase `M/A/E`.
- **Handler:** `marketRhythmToolEntries[0].tool.invoke` (`src/farmbench/tools/registry/market-rhythm.ts:56`).
- **Engine mutation:** none for reads; `enable` only stamps `extendedSystems.marketRhythm`.
- **Scheduler/Night caller:** `advanceMarketRhythmNight` is called from
  `src/farmbench/engine/finance-system.ts:199`.
- **Persisted state/invariants:** `appliedReports` array; no invariants beyond shape.
- **Observation/alert:** `marketRhythmAlerts` (`src/farmbench/engine/market-rhythm.ts:185`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`,
  `src/farmbench/engine/market-rhythm.ts#cashBidCents`,
  `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`.
- **Evidence class:** source-verified.

## Notes

`bid` with a `lotId` anchors to `spotQuoteForLot` and returns the settleable quote plus
`enablingTool: sell_spot` (`market-rhythm.ts:157-178`); non-bushel lots are refused via
`bushelOnlyLotBlock`. Weight advice is read-only and points to `send_to_processing` when
the recommendation is sell (`market-rhythm.ts:271-273`).

Verdict for this stage: **fully functional (source)**. Runtime: not re-probed.
