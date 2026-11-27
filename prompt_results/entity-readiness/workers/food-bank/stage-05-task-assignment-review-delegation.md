# Stage 5 — Task assignment, review and delegation

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `donate` validates neighbour/lot/quantity | `src/farmbench/tools/registry/community.ts:1201-1238` | source-verified |
| `donationPreconditions` | `src/farmbench/tools/registry/community.ts:167-209` | source-verified |
| `commitDonation` atomic receipt+standing | `src/farmbench/tools/registry/community.ts:218-267` | source-verified |

## Complete trace

- Rejection returns unchanged state with a specific code; no inventory/standing mutation on failure.
- Alias keys normalise (`neighbourId|neighbour_id|recipient`, `quantity|qty`, `amountCents|amount_cents|amount`).
- A caller cannot relabel a donation as a sale inside `donate`, but `trade_with_neighbour` accepts the same id (FB-01).

## §3 specific checks

- Rejected donation rolls back without removing the lot or minting standing.
- Owner authority is defaulted rather than explicitly required (FB-03).

## Findings raised here

- FB-01 (High)
- FB-03 (Low)
