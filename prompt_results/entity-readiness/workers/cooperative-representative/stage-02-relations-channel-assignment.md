# Stage 2 — Best and worst relations and channel assignment

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `communityStandingBand` maps 0..100 | `src/farmbench/engine/community.ts:119-126` | source-verified |
| Terms multiplier from standing | `src/farmbench/engine/community.ts:137-140` | source-verified |
| Premium only at buyer `trusted` band | `src/farmbench/tools/registry/community.ts:534-542` | source-verified |
| Delivery standing mirrored to neighbour | `src/farmbench/tools/registry/community.ts:680-685` | source-verified |
| `deliver_to_coop` binding gate | `src/farmbench/tools/registry/community.ts:429-450` | source-verified |

## Complete trace

- On-time conforming delivery raises delivery standing and `neighbour-coop` standing (`community.ts:637-685`); missed delivery carries a late penalty (`deliveryWindowStandingDelta`).
- Premium is resolved from the buyer standing band, not the neighbour band (CR-01), so a high-standing member below the 85 cut gets no premium.
- Low-standing member is not excluded from access unless blacklisted (`buyerStandingBlock`, `:439-450`); terms degrade only in band.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Band visible — yes. Standing changes terms — partially (CR-01). Low standing faces worse terms/exclusion — only blacklist path.

## Findings raised here

- CR-01 (Medium).
