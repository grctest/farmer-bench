# Stage 4 — Biogas

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `build_digester`, `settle_biogas_revenue`, `apply_digestate`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Build handler | `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (line 969) | source-verified | Herd-size gate, capital, structure, NAV. |
| Revenue | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (line 1094) | source-verified | Annual settlement; digestate handling cost. |
| Handling cost | `DIGESTATE_HANDLING_COST_CENTS_PER_KG` (line 294), used at 1113 | source-verified | Priced cost, not free nutrient. |
| Digestate application | `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (line 1219) → `src/farmbench/engine/soil.ts#applyNutrients` | source-verified | Nutrient return through the shared soil ledger. |
| Registration | `diversificationToolEntries` (orders 133-135) | source-verified | One entry each. |
| Night caller | finance/systems | source-verified | Annual settlement is a manual tool keyed per year; no separate live Night caller duplicates it. |

## Trace

- Exposed: one entry per action.
- Reachable: digester requires eligible herd size; application requires stored digestate.
- Executed: build posts capital and a decommission liability; settle posts revenue net of handling cost.
- Effective: digestate raises soil nutrients through `applyNutrients` (same ledger as manure), so no duplicate nutrient credit.
- Observable: herd gate and idempotency codes in `settleBiogasRevenue`.
- Settled: annual key prevents repeat revenue; decommission liability carried in state.

## Verdict

**Fully functional (source-supported).** Build, revenue and digestate application are state-wired with a priced handling cost. Runtime not re-probed.
