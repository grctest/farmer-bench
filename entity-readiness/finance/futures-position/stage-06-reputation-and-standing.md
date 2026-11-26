# Stage 6 — Reputation and standing (futures position)

Verdict: **partial** — reputation machinery exists and feeds sale prices, but margin rates/P&L carry no persisted-standing input. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY`, multipliers, `recordDefaultReputation` present | source-verified | `reputation.ts:18,75,81,93,209` | pass |
| Multipliers feed sale/elevator/consult | source-verified | `market-sale-paths.ts:162`, `elevator.ts:1158`, `consultation.ts:393` | pass |
| Margin rates fixed engine constants | source-verified | `markets.ts:75,82` | pass (no caller label) |
| Standing changes futures terms | source-verified | no `reputation*` import in `markets.ts`/`market-system.ts` | **fail (F-13, low relevance)** |

## Full trace

- **Public tool/action + schema:** `get_futures_positions`, `get_credit_status`/`get_lender_status`.
- **Registration/availability:** read tools phase `*`.
- **Handler:** `reputation.ts#counterpartyReputationMultipliers`; futures math in `markets.ts`.
- **Engine mutation:** reputation records separate from market positions.
- **Scheduler/Night:** none standing-linked in margin enforcement.
- **Persisted state/invariants:** separate seams.
- **Observation/alert:** `observe-views.ts:961` publishes multipliers; futures status does not.
- **Ledger/NAV:** no standing-linked margin effect.
- **Fix refs:** F-13 (cross-cutting; no futures-specific wiring proposed — margin is a published market rate).
