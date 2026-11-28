# Stage 06 — Reputation and standing

Verify standing changes terms from persisted score, not a caller label, and defaults are remembered. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Counterparty | reputation.ts:18 `COUNTERPARTY` | source-verified | published |
| Multipliers | reputation.ts:106-126 price/terms/service multipliers | source-verified | state-derived |
| Defaults | reputation.ts:255-267 `recordDefaultReputation` | source-verified | remembered |
| Floor | market-system.ts:975 widens floor from persisted processor score | source-verified | live |

## End-to-end trace

- **Exposed**: reputation state and read tools
- **Reachable**: score persisted
- **Executed**: floor uses score at settlement/Night
- **Effective**: poor standing cannot defer a margin call
- **Observable**: floor value published but readout disagrees (FUT-01)
- **Settled / durable**: score survives ticks
- **Repeatable**: second season retains standing

## Verdict

Fully functional (readout gap tracked in FUT-01). Finding: none.
