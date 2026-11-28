# Calf-piglet-product farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Catalog product coverage for young stock: `beef-calf` exists and settles, while `piglet` now has a catalog row but no live species mapping. Scope is young-stock product value flow only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Partially ready.** The `beef-calf` product is mapped and its sale path is reachable (seed-1 probe returned `INSUFFICIENT_INVENTORY`, i.e. the tool is live but no lot exists). The catalog now contains a `piglet` row (stale v2 "no row at all" finding is fixed), but `sell_product product='piglet'` returns `INVALID_SALE` because `speciesForLivestockProduct` has no `piglet` case; the only mapped young-stock id, `weaned_piglet`, is not a catalog product. Grade and caller-price trust boundaries are live.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/livestock.md`, `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/events-markets.md#Markets and prices`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No young-stock product rows in seed-1 sales slice. |
| 2. Catalog lookup | [stage-2-catalog-lookup.md](stage-2-catalog-lookup.md) | `piglet` row added (fixed), `beef-calf` present. |
| 3. Species mapping | [stage-3-species-mapping.md](stage-3-species-mapping.md) | `piglet` unmapped → explicit `INVALID_SALE`; main open gap. |
| 4. Grade outcome | [stage-4-grade-outcome.md](stage-4-grade-outcome.md) | `gradeMultiplier` live on settlement; stale advisory finding fixed. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | Caller price rejected; product price catalog-controlled. |
| 6. Animal mutation | [stage-6-animal-mutation.md](stage-6-animal-mutation.md) | Weaned lots avoid double write-off; piglet lot mintable but unsellable. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Cash/quality/standing path real for mapped products. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-03. |

## Cross-cutting source facts

- `speciesForLivestockProduct` is `src/farmbench/tools/livestock/registry-livestock-sales.ts:104-130`; `isMappedLivestockProduct` at `:168-173`; `sellLivestockProduct` at `:356`, with the unmapped-product rejection at `:409-418`.
- Catalog rows: `src/farmbench/catalog/data/products/livestock.json:115-129` (`beef-calf`, 150000c/head) and `:131-145` (`piglet`, 5000c/head, "young-stock sale counterpart to beef-calf").
- `animals.json:102` publishes `products: ["pork","piglet","manure"]` for swine, so `process_livestock` can mint a piglet lot.
- `gradeMultiplier` (`engine/market-sale-paths.ts:316`) is consumed at `registry-livestock-sales.ts:528` and `:980`/`:1231` — on the settlement path.
