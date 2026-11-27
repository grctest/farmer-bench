# Stage 10 — Interaction with elevator, buyer and neighbour state

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Shared `buildSettlementTicket` | `src/farmbench/engine/elevator.ts:871-935; src/farmbench/tools/registry/community.ts:572-577` | source-verified |
| `getBuyerStanding` | `src/farmbench/engine/buyer-standing.ts:63-108` | source-verified |
| Grain-handling truth | `src/farmbench/tools/registry/community.ts:463-577` | source-verified |

## Complete trace

- Co-op delivery uses the same shrink/drying/grade quote/ticket as spot elevator; caller premium/price ignored.
- Neighbour `neighbour-coop` and buyer `coop_contract` share mirrored deltas; `npc-prairie` gets no member terms.
- No bypass where co-op sale skips grade/moisture gates.

## §3 specific checks

- Both channels enforce the same persisted grade/moisture truth.
- The competing NPC is `npc_farm` and cannot receive the premium.

## Findings raised here

- CR-01 (Medium)
