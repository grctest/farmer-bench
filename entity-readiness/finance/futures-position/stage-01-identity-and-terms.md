# Stage 1 — Identity and terms (futures position) — FAIL

Verdict: **fail** — the engine constants exist, but the cited underscore names are absent and the advertised maintenance rate (4%) contradicts the live constant (6%). Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `FUTURES_INITIAL_MARGIN_RATE = 0.08` | source-verified | `engine/markets.ts:75` | pass |
| Maintenance rate = 0.06 (6%) | source-verified | `markets.ts:82` (`FUTURES_MAINTENANCE_MARGIN_RATE`) | pass |
| Carry 0.6 bps/day, convergence 120 days | source-verified | `markets.ts:85,88` | pass |
| Cited `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` | source-verified | 0 hits each | **fail (F-11)** |
| `buy_futures` description says "4% maintenance" | source-verified | `tools/registry/markets.ts:800` | **fail (F-04)** |
| `enforceFuturesMaintenance` comment says "below 4%" | source-verified | `market-system.ts:957` | **fail (F-04)** |
| `get_futures_positions` single entry, phase `*` | source-verified | `quotes.ts:545` | pass |

## Full trace

- **Public tool/action + schema:** `get_futures_positions` / `get_futures_positions`, readOnly; `buy_futures`/`close_position` for mutation. Schema has `crop`, `qty`, `quantityBu`, `deliveryDay` but not `side`/`positionId` (F-01).
- **Registration/availability:** `marketsToolEntries`/`quotes` entries each once; no availability predicate.
- **Handler:** `quotes.ts#get_futures_positions:550-590` — engine mark, unrealized P&L, initial margin, maintenance floor, `enablingTool: 'close_position'`.
- **Engine mutation:** none on read.
- **Scheduler/Night:** `market-system.ts#enforceFuturesMaintenance:957` and `futuresSettlementEntries:910` consume the rates.
- **Persisted state/invariants:** `state.market.positions`; market state seam invariants.
- **Observation/alert:** disclosure includes maintenance floor and enabling tool.
- **Ledger/NAV:** margin/postings as traced in stage 3.
- **Fix refs:** F-04, F-11, F-01.
