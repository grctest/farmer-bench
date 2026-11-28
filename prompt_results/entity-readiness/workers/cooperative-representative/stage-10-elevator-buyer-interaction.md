# Stage 10 — Interaction with the elevator, buyer and neighbour co-op state

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Co-op delivery uses `buildSettlementTicket` | `src/farmbench/tools/registry/community.ts:572-577` | source-verified |
| Shared graded quote `spotQuoteForLot` | `src/farmbench/tools/registry/community.ts:526` | source-verified |
| `buyerStandingBlock` shared with other outlets | `src/farmbench/engine/buyer-standing.ts:129-136` | source-verified |
| Co-op neighbour and channel share standing | `src/farmbench/tools/registry/community.ts:680-685` | source-verified |
| `npc-prairie` distinct | `src/farmbench/engine/negotiation.ts:39`; `competitors.json:32` | source-verified |

## Complete trace

- Co-op and spot-elevator outlets both use the graded quote and settlement-ticket math; no caller-supplied premium bypasses grade truth (`ignoredArgs` at `:423-428`).
- Buyer standing and blacklist are shared authorities (`buyer-standing.ts`), so `npc-prairie` does not inherit member terms.
- Co-op neighbour standing is mirrored after delivery; generic `trade_with_neighbour` can still bypass the channel (NB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- No grade/dockage bypass — yes. Shared standing — yes. Competitor separation — yes.

## Findings raised here

- NB-01 (Medium).
