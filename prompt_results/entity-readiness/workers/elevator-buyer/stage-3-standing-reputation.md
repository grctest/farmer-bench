# Stage 3 — Standing as the gating credential, and reputation

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Bounded 0..100 score, default 50 | `src/farmbench/engine/reputation.ts:71,83-85,393-400` | source-verified |
| `getBuyerStanding` no caller score | `src/farmbench/engine/buyer-standing.ts:81-126` | source-verified |
| Buyer key read by settlement | `src/farmbench/tools/registry/advanced-systems.ts:612-623` | source-verified |
| Standing priced in NAV | `src/farmbench/engine/scoring.ts:400-428` | source-verified |

## Complete trace

- `getReputationScore`/`counterpartyReputationMultipliers` read persisted score; `adjustReputation` is the only bounded writer.
- `settle_negotiated_sale` checks `buyerStandingBlock` before sale; caller price/grade ignored (`ignoredArgs`).
- NAV prices buyer/neighbour standing (`scoring.ts:400-428`), though `reputation.ts:7` header still claims otherwise (landlord LD-05 analogue).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing reported/bounded/persisted — yes. No caller injection — yes. Shifts price within published band — yes.

## Findings raised here

- None beyond `findings-and-fixes.md` (EL-01 identity).
