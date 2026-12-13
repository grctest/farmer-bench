# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Partially functional**.

The agent can read standing and band and act to repair relations, but a neglected relationship has no decay or silent recovery and consistent dealing raises standing by only one point per trade.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Visible state | `get_community` (registry/community.ts:486-505) and `get_reputation` (417-485) publish standing, band and complaint history.
| Repair actions | `respond_to_complaint`, `donate` (standing gain up to 8, bounded to 100 points per neighbour), fair trade (+1), equipment return (+5).
| No silent recovery | Nothing decays or resets standing; only explicit actions move it (community.ts:570-593).
| Slow gain | Trade mirror is +1 (registry/community.ts:1005-1015); no per-day accrual.

## Findings

None at Medium; the slow/none decay is a design note.
