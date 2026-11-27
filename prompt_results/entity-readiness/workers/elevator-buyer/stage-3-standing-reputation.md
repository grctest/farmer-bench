# Stage 3 — Standing as gating credential and reputation

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_reputation` elevator score/band | `src/farmbench/tools/registry/community.ts:289-352` | source-verified |
| Price/terms multipliers | `src/farmbench/engine/reputation.ts:106-114` | source-verified |
| `recordBuyerSale` canonical writer | `src/farmbench/engine/buyer-standing.ts:121-123` | source-verified |
| Observation reputation rows | `src/farmbench/engine/observe.ts:1820-1824` | source-verified |

## Complete trace

- Sale handler reads `getBuyerStanding(state, dest)` and ignores caller price/premium/basis (`logistics.ts:1461-1469`).
- Standing is bounded 0..100, persisted, and blended with delivery standing and regulator factor.
- `open_negotiation` ignores caller `relationshipScore` (`advanced-systems.ts:393-395`).

## §3 specific checks

- Standing is observable, bounded, persisted and consequential to price/terms.
- No caller override path found.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
