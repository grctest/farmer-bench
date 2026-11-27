# Stage 6 — Reputation and standing (option position)

Verdict: **partial** — reputation machinery exists and feeds sale prices, but option premium/exercise contains no persisted-standing input. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY` + multipliers + `recordDefaultReputation` exist | source-verified | `reputation.ts:18,75,81,93,209` | pass |
| Multipliers feed sale/elevator/consult | source-verified | `market-sale-paths.ts:162`, `elevator.ts:1158`, `consultation.ts:393` | pass |
| Premium derived from volatility/strike/underlying, not standing | source-verified | `options.ts#quoteOptionPremiumCents:64-106` | pass (no caller label) |
| Standing changes option terms | source-verified | grep: no `reputation*` import in `options.ts` | **fail (F-13, low relevance)** |

## Full trace

- **Public tool/action + schema:** `get_options`, `get_credit_status`/`get_lender_status` for standing reads.
- **Registration/availability:** read tools phase `*`.
- **Handler:** `reputation.ts#counterpartyReputationMultipliers`; option math in `options.ts`.
- **Engine mutation:** reputation records separate from option positions.
- **Scheduler/Night:** none standing-linked in option lifecycle.
- **Persisted state/invariants:** reputation state vs option state.
- **Observation/alert:** `observe-views.ts:961` publishes multipliers; `get_options` does not.
- **Ledger/NAV:** no standing-linked option price effect.
- **Fix refs:** F-13 (cross-cutting; no option-specific wiring proposed because premium is a market-derived quote).
