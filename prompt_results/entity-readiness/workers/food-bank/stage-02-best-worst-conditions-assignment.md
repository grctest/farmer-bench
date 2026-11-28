# Stage 2 — Best and worst conditions and donation assignment

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Donation reads neighbour kind + lot state | `src/farmbench/tools/registry/community.ts:1209-1280` | source-verified |
| Unsafe/untraceable lot rejected | `src/farmbench/engine/community.ts:325-379`; `food-safety.ts` | source-verified |
| `DONATION_COUNTERPARTY_KINDS` gate | `src/farmbench/tools/registry/community.ts:173-183` | source-verified |
| Standing gain bounded (8 product / ≤12 cash) | `src/farmbench/tools/registry/community.ts:1297-1305,1353` | source-verified |
| Attempted cash sale to food bank not gated | `src/farmbench/tools/registry/community.ts:726-756` | source-verified |

## Complete trace

- Product branch resolves lot id, checks safety/traceability, consumes inventory and grants +8 standing via `commitDonation`.
- Cash branch grants up to +12 with no intake accounting (FB-02).
- A caller can instead call `trade_with_neighbour` with `neighbour-foodbank` and price a sale (FB-01), defeating the documented boundary.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Unsafe lot rejected — yes. Cash-sale-disguised-as-donation not rejected by generic trade — FB-01.

## Findings raised here

- FB-01 (High), FB-02 (Medium).
