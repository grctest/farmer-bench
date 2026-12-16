# Stage 4 - Biogas

Verdict: **Fully functional** (manual annual settlement, no Night caller).

Goal: `build_digester` gates on herd size, carries structure/NAV; `settle_biogas_revenue` pays idempotently; `apply_digestate` returns nutrients to soil.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Build | `build_digester` (`src/farmbench/tools/registry/diversification.ts:325`) -> `buildDigester` (`src/farmbench/engine/diversified-enterprises.ts:1066`) - herd-size gate, structure with NAV | source-verified |
| Revenue | `settle_biogas_revenue` (`diversification.ts:350`) -> `settleBiogasRevenue` (`diversified-enterprises.ts:1202`): flat cash and coproduct inventory value published separately; once key `biogas-settlement:` | source-verified |
| Digestate | `apply_digestate` (`diversification.ts:384`) -> `applyDigestate` (`diversified-enterprises.ts:1494`) through `src/farmbench/engine/soil.ts#applyNutrients`; handling cost `DIGESTATE_HANDLING_COST_CENTS_PER_KG`; `NO_DIGESTATE_INPUT` refusal | source-verified |
| Night caller | none - both settlements are tool actions (`diversification.ts:280,357`) | source-verified |
| Idempotency | annual ledger once keys; `ALREADY_APPLIED` on repeat digestate | source-verified |
| Refusals | digestate/seed lots refused at owned sale paths with a registered code | source-verified |

## Gate results

All applicable gates pass: herd prerequisite is state-derived, revenue settles once, nutrient return is a real soil mutation, and lot disposal is gated.

No findings at this stage.
