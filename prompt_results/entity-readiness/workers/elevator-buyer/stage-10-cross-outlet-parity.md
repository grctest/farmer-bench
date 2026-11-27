# Stage 10 — Interaction with co-op, neighbour and grading

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Shared `buildSettlementTicket` | `src/farmbench/engine/elevator.ts:871-935` | source-verified |
| Shared `getBuyerStanding` | `src/farmbench/engine/buyer-standing.ts:63-108` | source-verified |
| Co-op grade/moisture gates | `src/farmbench/tools/registry/community.ts:463-577` | source-verified |

## Complete trace

- No outlet accepts a caller premium: co-op premium is catalog-derived and band-gated; elevator price is market/standing-derived.
- NPC deliveries are graded by the same market truth; standing cannot bypass quality gates.
- `counterpartyKind` keeps buyer/coop/npc apart.

## §3 specific checks

- `spot_elevator` and `coop_contract` enforce the same grade/dockage/moisture truth.
- The competing NPC cannot receive member/buyer terms by relabelling.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
