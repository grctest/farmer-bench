# Stage 9 — Specific duties: grain delivery, premium and default

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Delivery obligation with capacity booking | `src/farmbench/tools/registry/community.ts:491-520,650-653` | source-verified |
| Premium above spot at trusted band | `src/farmbench/tools/registry/community.ts:534-542`; `markets.json:46` | source-verified |
| Missed delivery default penalty | `src/farmbench/tools/registry/community.ts:635-642`; `deliveryWindowStandingDelta` | source-verified |
| Community/reputation observability | `src/farmbench/engine/community.ts:382-458`; `community.ts:289-353` | source-verified |

## Complete trace

- Delivery consumes a same-day booking, applies graded quote + conditional premium, shrinks/dries, posts cash and patronage, and mirrors standing; inventory and cash settle once.
- Premium applies only at `coop_contract` trusted band (CR-01), not purely `neighbour-coop` standing.
- Default path lowers delivery standing and neighbour standing; conforming grain required for premium.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real delivery obligation — yes. Premium above spot — conditional (CR-01). Default penalty published — yes. Premium only on conforming grain — yes.

## Findings raised here

- CR-01 (Medium).
