# Stage 10 — Interaction with sale channels and false-sale guard

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `donate` never calls buildSettlementTicket | `src/farmbench/tools/registry/community.ts:1195-1368` | source-verified |
| `trade_with_neighbour` unguarded by kind | `src/farmbench/tools/registry/community.ts:726-756` | source-verified |

## Complete trace

- Inside `donate` there is no ticket and no receivable; grade/dockage gates apply to sales, not to the donation record.
- Both sale and donation consume the same lot, but `trade_with_neighbour` permits a cash sale to the food bank id (FB-01).

## §3 specific checks

- The donation record never appears as a settlement ticket receivable.
- The false-sale guard is incomplete at the tool surface.

## Findings raised here

- FB-01 (High)
