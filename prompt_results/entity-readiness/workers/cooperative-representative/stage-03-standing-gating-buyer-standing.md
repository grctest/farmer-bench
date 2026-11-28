# Stage 3 — Standing as the gating credential, and buyer standing

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.coop` / `coopContract` keys | `src/farmbench/engine/reputation.ts:38-40` | source-verified |
| `get_reputation` reports buyer/co-op standing | `src/farmbench/tools/registry/community.ts:289-353` | source-verified |
| `getBuyerStanding` blends reputation/delivery/compliance | `src/farmbench/engine/buyer-standing.ts:81-126` | source-verified |
| `adjustNeighbourStanding` bounded delta | `src/farmbench/engine/community.ts:461-484` | source-verified |
| `counterpartyKind` classification | `src/farmbench/engine/negotiation.ts:31-38` | source-verified |
| Caller premium/standing ignored | `src/farmbench/tools/registry/community.ts:423-428` | source-verified |

## Complete trace

- `getBuyerStanding` uses `buyerStandingKey` (elevator-staff folding; co-op id unchanged), blends delivery standing and regulator factor; no caller score.
- `deliver_to_coop` reads that standing for premium (CR-01) and blacklist; `mirrorNeighbourStanding` writes the neighbour-side score after settlement.
- Reputation scores bounded/persisted (`reputation.ts:199-242`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Buyer standing reported — yes. Classification correct — yes. No arbitrary standing/premium injection — yes.

## Findings raised here

- CR-01 (Medium).
