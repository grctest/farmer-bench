# Stage 1 — Orientation (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Offers, pricing variants, report days, cash bids, buyer standing, contracts, positions and margin state are visible without caller-supplied prices becoming truth.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_market_prices` (`*`) | `observe.ts:832` | source-verified |
| `manage_markets` (`calendar`/`bid`) | `market-rhythm.ts:24` | source-verified |
| `get_market_standing` (`*`) | `market-channels.ts:311` | source-verified |
| `get_options` (`*`) | `advanced-systems.ts:167` | source-verified |
| `get_profit_levers` (`*`) | `profit-levers.ts` | source-verified |

## Complete trace

- **Public tool/action & schema:** five `phase:'*'` reads/actions, single-registered.
- **Registration & availability:** owners above; no phase lock for reads.
- **Handler:** read-only; engine market marks prices.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** positions/contracts persist.
- **Observation/alert:** `buildObservation` surfaces offers/report days.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `observe.ts#get_market_prices`, `market-channels.ts#get_market_standing`, `advanced-systems.ts#get_options`.

**Finding:** V35-03 (Low) — stale ownership citations in the prompt/doc map; tool behavior is source-supported.
