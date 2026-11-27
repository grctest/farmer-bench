# Stage 9 — Unsellable but sound produce

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Safety-only gate in donate | `src/farmbench/tools/registry/community.ts:1266-1280` | source-verified |
| Standing gain distinct from price | `src/farmbench/tools/registry/community.ts:1297-1317` | source-verified |

## Complete trace

- A lot refused by a sale outlet for grade can still be donated if the safety gates pass — grade is not a donation gate.
- The standing effect (+8) is independent of any sale price; no ticket is produced.
- No caller can attach a price/premium to `donate`.

## §3 specific checks

- The outlet is for sound but unsellable produce, not a premium backdoor.
- Separation is broken at sibling `trade_with_neighbour` (FB-01).

## Findings raised here

- FB-01 (High)
