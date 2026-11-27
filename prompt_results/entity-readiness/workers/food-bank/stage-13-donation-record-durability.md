# Stage 13 — Donation record durability across ticks

**Verdict: Mostly functional (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Persisted donations/donationStandingPoints | `src/farmbench/engine/state/community-state.ts:86-100` | source-verified |
| Nightly reset preserves receipts | `src/farmbench/engine/community.ts:279-295` | source-verified |
| `get_community` donations | `src/farmbench/engine/community.ts:382-458` | source-verified |

## Complete trace

- Receipts persist through ticks and year boundary; `resetFoodBankIntake` restores only `remainingUnits`.
- Replay id is year/day/neighbour/source derived, so a second standing gain for the same transfer is rejected after a tick.
- The 3.1 km south placement makes the food bank a real nearby neighbour.

## §3 specific checks

- Donation record is durable and non-cash; no ticket receivable is produced.
- Pricing visibility gap remains NB-03.

## Findings raised here

- FB-01 (High)
- FB-02 (Medium)
