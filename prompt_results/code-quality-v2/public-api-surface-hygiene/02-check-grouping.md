# Step 2 — Check grouping

Source-verified against `lat.md/api-barrels.md#Engine facets`, `#Domain barrels`, `#Operations facets`.

| Documented grouping | Source | Verdict |
|---|---|---|
| Engine facets (7) | `public/engine-{core,finance,livestock,markets,misc,operations,production}.ts`; aggregate `public/engine.ts`; `public-engine.ts` | Match; `api:barrels` passes |
| Domain barrels (9) | `public/{catalog,config,core,persistence,providers,runner,season,tools,validity}.ts` | Match; four are `ops-*` aliases |
| Ops facets (5) | `public/ops-{config,runner,season,tools,validity}.ts`; aggregate `ops-surface.ts`; `public/ops.ts` | Match |
| Root router | `index.ts` (11 facets) | `public-api.md:15` says 11 (correct); `api-barrels.md:13` says **fourteen** (stale) |
| "Two routers" | `public-api.md:7` | Stale: live entry points are `index.ts`, `public-engine.ts`, `ops-surface.ts`, plus `public/ops.ts` |

## Misplaced re-exports

No misplaced re-export found. Every engine-domain symbol enters through its matching facet; e.g. `advisorAdvice` via `engine-core.ts`, `heatStressIndex`-style livestock helpers via `engine-livestock.ts`, `elevatorSettlementCents` via `engine-markets.ts`. No symbol was moved in this analysis-only pass.

## Proposed fix

Reword `lat.md/api-barrels.md:13` from "fourteen" to "eleven" and `lat.md/public-api.md:7` from "two routers" to "the root, engine-only, and operational routers". No source change needed.
